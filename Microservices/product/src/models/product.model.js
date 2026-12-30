const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    title : {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    price: {
        amount: {
            type: Number,
            required: true
        },
        currency: {
            type: String,
            enum: [ 'USD', "INR"],
            default: 'INR'
        }
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    images: [
        {
            url: String,
            thumbnail: String,
            id: String
        }
    ],
    stock: {
        type: Number,
        default: 0
    },
    category: {
        type: String,
        trim: true,
        lowercase: true,
        default: 'general'
    },
    brand: {
        type: String,
        trim: true,
        default: ''
    },
    discountPrice: {
        type: Number
    },
    tags: {
        type: [String],
        default: []
    },
    ratings: {
        average: { type: Number, default: 0 },
        count: { type: Number, default: 0 }
    },
    reviews: {
        type: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true },
                name: { type: String, required: true, trim: true },
                rating: { type: Number, required: true, min: 1, max: 5 },
                comment: { type: String, required: true, trim: true },
                city: { type: String, default: '', trim: true },
                verifiedPurchase: { type: Boolean, default: false },
                createdAt: { type: Date, default: Date.now }
            }
        ],
        default: []
    },
    specs: {
        type: [
            {
                label: { type: String, required: true, trim: true },
                value: { type: String, required: true, trim: true }
            }
        ],
        default: []
    }
}, { timestamps: true })

productSchema.index({ title: "text", description: 'text'});

module.exports = mongoose.model('product', productSchema);