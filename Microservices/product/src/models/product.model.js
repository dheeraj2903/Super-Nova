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
    }
}, { timestamps: true })

productSchema.index({ title: "text", description: 'text'});

module.exports = mongoose.model('product', productSchema);