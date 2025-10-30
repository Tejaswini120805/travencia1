const express = require('express');
const router = express.Router();
// Assuming your models are correctly exported/named in separate files:
const Place = require('../models/Place'); 
const UserComparison = require('../models/UserComparison');

// --- Helper Function: Classification Logic ---
function classifyPrice(differencePercent) {
    const diff = parseFloat(differencePercent);
    if (diff <= 10) return "Fair Price";
    if (diff <= 25) return "Bargain Possible";
    return "Overpriced!"; // > 25%
}

// ====================================================
// 1. GET /api/places - Fetches all places for the initial dropdown.
// ====================================================
router.get('/places', async (req, res) => {
    try {
        // Fetch only the _id and placeName fields
        const places = await Place.find({}, { _id: 1, placeName: 1 });
        res.json(places);
    } catch (error) {
        console.error("Error fetching places for dropdown:", error.stack);
        // Ensure server-side errors return JSON
        res.status(500).json({ message: "Failed to load places data.", details: error.message });
    }
});

// 2. GET /api/items/byPlace/:placeId - Get famous items for a place
router.get('/items/byPlace/:placeId', async (req, res) => {
    try {
        const place = await Place.findById(req.params.placeId, 'famousItems');
        if (!place) return res.status(404).json({ message: "Market place not found." });
        
        res.json(place.famousItems);
    } catch (err) {
        console.error("Error fetching special items:", err.stack);
        res.status(500).json({ message: "Server error fetching local prices.", details: err.message });
    }
});

// 3. POST /api/compare - Submit tourist quote and return comparison verdict
router.post('/compare', async (req, res) => {
    const { placeId, itemName, quotedPrice, userId } = req.body; 

    if (!placeId || !itemName || quotedPrice === undefined) {
        return res.status(400).json({ message: "Missing item details or quoted price." });
    }

    try {
        const place = await Place.findById(placeId);
        if (!place) return res.status(404).json({ message: "Place not found." });
        
        const itemData = place.famousItems.find(item => item.item_name === itemName);

        if (!itemData) {
            return res.status(404).json({ message: `No verified average price found for ${itemName}.` });
        }

        const localAveragePrice = itemData.avg_price;

        const diff = Math.abs(quotedPrice - localAveragePrice);
        const differencePercent = ((diff / localAveragePrice) * 100).toFixed(1);

        const verdict = classifyPrice(differencePercent);
        let suggestion = "Excellent! The price is very fair. Happy shopping!";
        
        if (verdict === "Bargain Possible") {
            suggestion = "The quote is slightly high (10-25%). Try to negotiate politely to reach the average.";
        } else if (verdict === "Overpriced!") {
            suggestion = "🔴 Warning: You are being significantly overcharged! Politely decline or walk away.";
        }

        // Store the comparison history
        await UserComparison.create({
            user_id: userId || 'GUEST_' + Date.now(),
            place_id: placeId,
            item_name: itemName,
            quoted_price: quotedPrice,
            difference_percent: parseFloat(differencePercent),
            status_flag: verdict,
        });

        // Return the detailed comparison verdict
        res.status(201).json({
            itemName: itemName,
            localAveragePrice: localAveragePrice,
            quotedPrice: quotedPrice,
            differencePercent: parseFloat(differencePercent),
            verdict: verdict,
            suggestion: suggestion,
            unit: itemData.unit
        });

    } catch (err) {
        console.error("Comparison submission error:", err.stack);
        res.status(500).json({ message: "Server error during price comparison.", details: err.message });
    }
});

// ====================================================
// 4. GET /api/comparisons - Fetches the comparison data for the main table.
// ====================================================
router.get('/comparisons', async (req, res) => {
    const { placeId, category } = req.query; 
    let filter = {};

    try {
        // 1. Filter by Place ID (if selected)
        if (placeId && placeId !== 'All Places' && placeId !== '') {
            // Mongoose handles casting the string ID to an ObjectId
            filter.place_id = placeId; 
        }

        // 2. Filter by Item/Category (if selected)
        if (category && category !== 'All Categories' && category !== '') {
            filter.item_name = category; 
        }

        // Fetch comparison entries, populate placeName from the referenced Place model
        const comparisonData = await UserComparison.find(filter)
            .populate('place_id', 'placeName') 
            .sort({ timestamp: -1 }) // Use 'timestamp' from the UserComparison model
            .lean(); 

        res.json(comparisonData); 

    } catch (error) {
        // CRITICAL: Ensure the error handler sends JSON with details for debugging
        console.error("CRITICAL ERROR fetching comparison data:", error.stack);
        res.status(500).json({ message: "Server error fetching comparison data.", details: error.message });
    }
});

module.exports = router;
