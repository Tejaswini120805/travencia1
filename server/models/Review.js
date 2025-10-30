// Travencia_Project/server/models/Review.js

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    place: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, required: true },
    submittedDate: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Review', reviewSchema);