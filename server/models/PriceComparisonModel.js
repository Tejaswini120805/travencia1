const mongoose = require('mongoose');

// --- 1. Schema for the 'places' collection ---
const famousItemSchema = new mongoose.Schema({
    item_name: { type: String, required: true },
    avg_price: { type: Number, required: true },
    unit: { type: String, required: true }
}, { _id: false });

const placeSchema = new mongoose.Schema({
    _id: { type: mongoose.Schema.Types.ObjectId, required: true },
    placeName: { type: String, required: true, unique: true }, // Added unique for robustness
    state: { type: String, required: true },
    description: { type: String },
    famousItems: [famousItemSchema]
}, { collection: 'places' }); // Explicitly link to the 'places' collection

const Place = mongoose.model('Place', placeSchema);

// --- 2. Schema for the 'user_comparisons' collection ---
const comparisonSchema = new mongoose.Schema({
    user_id: { type: String, required: true },
    // Use ObjectId and 'ref' to link it to the Place model
    place_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true }, 
    item_name: { type: String, required: true },
    quoted_price: { type: Number, required: true },
    difference_percent: { type: Number, required: true },
    status_flag: { type: String, required: true }
}, { collection: 'user_comparisons' }); // Explicitly link to the 'user_comparisons' collection

const Comparison = mongoose.model('Comparison', comparisonSchema);

module.exports = {
    Place,
    Comparison
};
