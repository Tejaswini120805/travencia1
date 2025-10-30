// Travencia_Project/server/models/LocalPrice.js
const mongoose = require('mongoose');

const localPriceSchema = new mongoose.Schema({
    place_id: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketPlace', required: true },
    itemName: { type: String, required: true },
    category: { type: String, required: true, enum: ['Handicrafts', 'Clothing', 'Sweets', 'Spices', 'Tea', 'General'] },
    localAveragePrice: { type: Number, required: true, min: 0 },
    minPrice: Number,
    maxPrice: Number,
    unit: String,
    specialItem: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now }
}, { collection: 'local_prices' });

module.exports = mongoose.model('LocalPrice', localPriceSchema);