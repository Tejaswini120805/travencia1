// Travencia_Project/server/routes/reviewRoutes.js

const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Place = require('../models/Place'); // Needed to update avgRating

// 1. GET /api/reviews/:placeId - Get all reviews for a specific place
router.get('/:placeId', async (req, res) => {
    try {
        // Find reviews for the place ID, and populate the user data (only username)
        const reviews = await Review.find({ place: req.params.placeId })
                                    .populate('user', 'username role') // Fetch username and role from User model
                                    .sort({ submittedDate: -1 }); // Newest first
        res.json(reviews);
    } catch (err) {
        console.error("Error fetching reviews:", err);
        res.status(500).json({ message: "Failed to retrieve reviews." });
    }
});

// 2. POST /api/reviews - Submit a new review
router.post('/', async (req, res) => {
    // In a real app, you'd verify the user via the token (req.user.userId)
    const { placeId, userId, rating, comment } = req.body;

    if (!placeId || !userId || !rating || !comment) {
        return res.status(400).json({ message: "Missing required review fields." });
    }

    try {
        const newReview = new Review({
            place: placeId,
            user: userId,
            rating: rating,
            comment: comment
        });

        await newReview.save();

        // --- Update Average Rating on Place Model ---
        const placeReviews = await Review.find({ place: placeId });
        const totalRating = placeReviews.reduce((sum, review) => sum + review.rating, 0);
        const avgRating = totalRating / placeReviews.length;

        await Place.findByIdAndUpdate(placeId, { avgRating: avgRating.toFixed(1) });
        // ---------------------------------------------
        
        res.status(201).json({ message: "Review submitted successfully!", review: newReview });

    } catch (err) {
        console.error("Review submission error:", err);
        res.status(500).json({ message: "Failed to submit review." });
    }
});

// (Add DELETE /api/reviews/:id route for community features later)

module.exports = router;