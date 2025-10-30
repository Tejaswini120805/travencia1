// Travencia_Project/server/models/User.js

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // IMPORTANT: Hash this in real projects!
    email: { type: String, required: true, unique: true },
    role: { type: String, enum: ['Local', 'Tourist'], required: true }, // Differentiate users
    savedPlaces: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Place' }],
    priceContributions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'PriceContribution' }],
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);