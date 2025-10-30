const mongoose = require('mongoose');

// Sub-schema for items within a place document
const famousItemSchema = new mongoose.Schema({
    item_name: { type: String, required: true },
    avg_price: { type: Number, required: true },
    unit: { type: String, required: true }
}, { _id: false });

// Main Place Schema
const placeSchema = new mongoose.Schema({
    placeName: { type: String, required: true, unique: true },
    state: { type: String, required: true },
    description: { type: String },
    famousItems: [famousItemSchema] // Array of items with average prices
}, { collection: 'places', timestamps: true }); // Links to the 'places' collection

// CRITICAL: The model name MUST be 'Place' to match the ref in UserComparison.js
module.exports = mongoose.model('Place', placeSchema);
