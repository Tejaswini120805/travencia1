// Travencia_Project/server/models/MarketPlace.js
const mongoose = require('mongoose');

const marketPlaceSchema = new mongoose.Schema({
    placeName: { type: String, required: true, unique: true },
    state: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    description: String,
}, { collection: 'marketplaces' }); // Use 'marketplaces' collection name

module.exports = mongoose.model('MarketPlace', marketPlaceSchema);