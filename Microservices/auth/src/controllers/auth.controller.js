const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken")
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const redis = require("../db/redis");
const { publishToQueue } = require("../broker/broker");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function registerUser (req, res) {
    try {
        const { username, email, password, fullName: { firstName, lastName } } = req.body;
    
        const isUserAlreadyExist = await userModel.findOne({
            $or: [
                {username},
                {email}
            ]
        })
        
        if (isUserAlreadyExist) {
            return res.status(409).json({ message: "Username or email already exists"})
        }
    
        const hash = await bcrypt.hash(password, 10)
    
        const user = await userModel.create({
            username,
            email,
            password: hash,
            fullName: { firstName, lastName },
            role: 'user'
        })

        const safeUser = user.toObject();
        delete safeUser.password;

        //publiah user created event to rabbitmq
        await Promise.all([publishToQueue('AUTH_NOTIFICATION.USER_CREATED', {
            id: user._id,
            username: user.username,
            email: user.email,
            fullName: user.fullName
        }),
        publishToQueue("AUTH_SELLER_DASHBOARD.USER_CREATED", safeUser)
    ])
    
        const token = jwt.sign({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '1d' })
    
        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            maxAge: 24 * 60 * 60 * 1000  // 1 day
        })
    
        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses
            }
        })
    } catch (err) {
        console.log("Error in registerUser",err);
        res.status(500).json({ message: "Internal server error" })
    }
}

async function loginUser(req, res) {
    
    try {
        const { username, email, password } = req.body;

        const user = await userModel.findOne({ $or: [ { email }, { username } ] }).select('+password');

        if(!user) {
            return res.status(401).json({ message: "Invalid credentials" })
        }

        const isMatch = await bcrypt.compare( password, user.password || "");
        if(!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials'})
        }

        const token = jwt.sign({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '1d'});

        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            maxAge: 24 * 60 * 60 * 1000
        })

        return res.status(200).json({
            message: "Logged in successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses
            }
        })

    } catch (err) {
        console.log("Error in loginUser", err);
        res.status(500).json({ message: "Internal server error"})
    }
}

async function  getCurrentUser(req, res) {
    return res.status(200).json({
        message: "Current user fetched successfully",
        user: req.user
    })
}

async function logoutUser(req, res) {

    const token = req.cookies.token;

    if(token) {
        await redis.set(`blacklist:${token}`, "true", 'EX', 24 * 60 * 60);
    }

    res.clearCookie('token', {
        httpOnly: true,
        secure: false
    });

    return res.status(200).json({ message: "Logged out successfully" });
}

async function getUserAddresses(req, res) {
    
    const id = req.user.id;

    const user = await userModel.findById(id).select('addresses');

    if(!user) {
        return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
        message: "User addresses fetched successfully",
        addresses: user.addresses
    })
}

async function addUserAddress(req, res) {

    const id = req.user.id;

    const { fullName, phone, street, city, state, zip, country, isDefault } = req.body;

    const user = await userModel.findOneAndUpdate({ _id: id}, {
        $push: {
            addresses: {
                fullName, phone, street, city, state, zip, country, isDefault 
            }
        }
    }, { new: true });

    if(!user) {
        return res.status(404).json({ message: "User not found" })
    }

    return res.status(201).json({
        message: "Address added successfully",
        address: user.addresses[ user.addresses.length - 1 ]
    })

}

async function updateUserAddress(req, res) {
    try {
        const id = req.user.id;
        const { addressId } = req.params;
        const { fullName, phone, street, city, state, zip, country, isDefault } = req.body;

        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const address = user.addresses.id(addressId);
        if (!address) {
            return res.status(404).json({ message: "Address not found" });
        }

        if (isDefault === true) {
            user.addresses.forEach(addr => {
                addr.isDefault = false;
            });
        }

        const updates = { fullName, phone, street, city, state, zip, country, isDefault };
        for (const [key, value] of Object.entries(updates)) {
            if (value !== undefined) {
                address[key] = value;
            }
        }

        await user.save();

        return res.status(200).json({
            message: "Address updated successfully",
            address,
            addresses: user.addresses
        });
    } catch (err) {
        console.log("Error in updateUserAddress", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

async function deleteUserAddress(req, res) {

    const id = req.user.id;
    const { addressId } = req.params;

    const isAddressExists = await userModel.findOne({ _id: id, 'addresses._id': addressId});

    if (!isAddressExists) {
        return res.status(404).json({ message: 'Address not found'})
    }
    const user = await userModel.findOneAndUpdate({ _id: id }, {
        $pull: {
            addresses: { _id: addressId }
        }
    }, { new: true });

    if (!user) {
        return res.status(404).json({ message: "User not found" })
    }

    const addressExists = user.addresses.some(addr => addr._id.toString() === addressId);
    if(addressExists) {
        return res.status(500).json({ message: "Failed to delete address" });
    }

    return res.status(200).json({
        message: 'Address deleted successfully',
        addresses: user.addresses
    })
}

async function googleAuth(req, res) {
    try {
        const { credential } = req.body;

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub: googleId, email, given_name, family_name, name } = payload;

        let user = await userModel.findOne({ $or: [{ googleId }, { email }] });

        if (user) {
            if (!user.googleId) {
                user.googleId = googleId;
                await user.save();
            }
        } else {
            const baseUsername = (email.split('@')[0] || 'user').replace(/[^a-zA-Z0-9_]/g, '');
            const existingUsername = await userModel.findOne({ username: baseUsername });
            const username = existingUsername
                ? `${baseUsername}_${crypto.randomBytes(3).toString('hex')}`
                : baseUsername;

            user = await userModel.create({
                username,
                email,
                googleId,
                fullName: {
                    firstName: given_name || name || 'User',
                    lastName: family_name || given_name || 'User'
                },
                role: 'user'
            });

            const safeUser = user.toObject();
            delete safeUser.password;

            await Promise.all([
                publishToQueue('AUTH_NOTIFICATION.USER_CREATED', {
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    fullName: user.fullName
                }),
                publishToQueue("AUTH_SELLER_DASHBOARD.USER_CREATED", safeUser)
            ]);
        }

        const token = jwt.sign({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            message: "Logged in with Google successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses,
                wishlist: user.wishlist
            }
        });
    } catch (err) {
        console.log("Error in googleAuth", err);
        return res.status(401).json({ message: "Invalid Google credential" });
    }
}

async function forgotPassword(req, res) {
    try {
        const { email } = req.body;
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

        user.resetOtp = hashedOtp;
        user.resetOtpExpire = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        await publishToQueue('AUTH_NOTIFICATION.PASSWORD_RESET', {
            email: user.email,
            username: user.username,
            fullName: user.fullName,
            otp
        });

        return res.status(200).json({ message: "Password reset OTP sent to your email" });
    } catch (err) {
        console.log("Error in forgotPassword", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

async function resetPassword(req, res) {
    try {
        const { email, otp, newPassword, password } = req.body;
        const passwordToSet = newPassword || password;
        const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

        const user = await userModel.findOne({
            email,
            resetOtp: hashedOtp,
            resetOtpExpire: { $gt: Date.now() }
        }).select('+resetOtp +resetOtpExpire');

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }

        user.password = await bcrypt.hash(passwordToSet, 10);
        user.resetOtp = undefined;
        user.resetOtpExpire = undefined;
        await user.save();

        return res.status(200).json({ message: "Password reset successfully" });
    } catch (err) {
        console.log("Error in resetPassword", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

async function updateProfile(req, res) {
    try {
        const id = req.user.id;
        const { fullName } = req.body;

        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (fullName.firstName !== undefined) {
            user.fullName.firstName = fullName.firstName;
        }
        if (fullName.lastName !== undefined) {
            user.fullName.lastName = fullName.lastName;
        }

        await user.save();

        return res.status(200).json({
            message: "Profile updated successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses,
                wishlist: user.wishlist
            }
        });
    } catch (err) {
        console.log("Error in updateProfile", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

async function toggleWishlist(req, res) {
    try {
        const id = req.user.id;
        const { productId } = req.body;

        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const exists = user.wishlist.some(item => item.toString() === productId);
        if (exists) {
            user.wishlist = user.wishlist.filter(item => item.toString() !== productId);
        } else {
            user.wishlist.push(productId);
        }

        await user.save();

        return res.status(200).json({
            message: exists ? "Removed from wishlist" : "Added to wishlist",
            wishlist: user.wishlist
        });
    } catch (err) {
        console.log("Error in toggleWishlist", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    getUserAddresses,
    addUserAddress,
    updateUserAddress,
    deleteUserAddress,
    googleAuth,
    forgotPassword,
    resetPassword,
    updateProfile,
    toggleWishlist
} 