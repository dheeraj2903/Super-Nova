const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
    fullName: { type: String, default: '' },
    phone: { type: String, default: '' },
    street: String,
    city: String,
    state: String,
    zip: String,
    country: String,
    isDefault: { type: Boolean, default: false }
});

const userSchema =  new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: false,
        select: false
    },
    fullName: {
        firstName: { type: String, required: true},
        lastName: { type: String, required: true}
    },
    role: {
        type: String,
        enum: [ 'user', 'seller', 'admin' ],
        default: 'user'
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    wishlist: [{
        type: mongoose.Schema.Types.ObjectId
    }],
    resetOtp: {
        type: String,
        select: false
    },
    resetOtpExpire: {
        type: Date,
        select: false
    },
    addresses: [
        addressSchema
    ]
})

const userModel = mongoose.model("user", userSchema);

module.exports = userModel;