// Travencia_Project/server/models/UserComparison.js

const mongoose = require('mongoose');

const userComparisonSchema = new mongoose.Schema({
    user_id: { type: String, required: true }, // Can be Guest_ID or actual user_id
    place_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    item_name: { type: String, required: true }, // Name of the item checked
    quoted_price: { type: Number, required: true, min: 0 },
    difference_percent: { type: Number, required: true },
    status_flag: { type: String, enum: ['Fair Price', 'Bargain Possible', 'Overpriced!'], required: true },
    timestamp: { type: Date, default: Date.now }
}, { collection: 'user_comparisons' });

module.exports = mongoose.model('UserComparison', userComparisonSchema);