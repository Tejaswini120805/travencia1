// Travencia_Project/server/models/TouristQuote.js
const mongoose = require('mongoose');

const touristQuoteSchema = new mongoose.Schema({
    tourist_id: { type: String, required: true }, // Should eventually ref User model
    place_id: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketPlace', required: true },
    itemName: { type: String, required: true }, // Store itemName directly for easy lookup
    offeredPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    verdict: String, // Store the calculated verdict
    differencePercent: Number, // Store the calculated percentage
    timestamp: { type: Date, default: Date.now }
}, { collection: 'tourist_quotes' });

module.exports = mongoose.model('TouristQuote', touristQuoteSchema);