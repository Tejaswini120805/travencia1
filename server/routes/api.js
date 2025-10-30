const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb'); 

/**
 * Creates the API endpoints and passes the database connection object.
 * @param {object} db - The MongoDB database connection object.
 * @returns {object} The configured Express router.
 */
function createApiRouter(db) {
    if (!db) {
        throw new Error("Database connection object is required for API router.");
    }

    // Define main collections
    const placesCollection = db.collection('places'); 
    const reviewsCollection = db.collection('reviews'); 
    
    // Existing collections for Compare Feature
    const benchmarksCollection = db.collection('benchmarks');
    const vendorsCollection = db.collection('vendors');
    const ratingsCollection = db.collection('ratings');

    // --- EXPLORE PLACES API Endpoints ---
    const { GoogleGenerativeAI } = require('@google/generative-ai');

    // Initialize the Gemini Client once with error handling
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    if (!process.env.GEMINI_API_KEY) {
        console.error('⚠️ GEMINI_API_KEY is not set in .env file');
    }
    const chatModel = 'gemini-pro'; // Using the stable model

    // Health check endpoint
    router.get('/health', (req, res) => {
        res.json({
            status: 'ok',
            endpoints: {
                chat: '/api/chat',
                places: '/api/places'
            }
        });
    });

    // Chat endpoint for place-related queries
    router.post('/chat', async (req, res) => {
        console.log('Received chat request:', req.body);
        try {
            const { prompt, context } = req.body;
            
            if (!prompt) {
                return res.status(400).json({ message: "Prompt is required." });
            }

            if (!process.env.GEMINI_API_KEY) {
                return res.status(500).json({ message: "AI service is not properly configured." });
            }
            
            // Construct the prompt with place context
            const fullPrompt = `You are a knowledgeable assistant for local places and attractions.
            
Context about this place:
${context || 'No specific place details available.'}

User's Question: ${prompt}

Please provide a helpful, informative response based on the context (if available) and your knowledge.`;

            try {
                // Get the generative model
                const model = genAI.getGenerativeModel({ model: chatModel });
                
                // Generate the response
                const result = await model.generateContent(fullPrompt);
                const response = await result.response;
                
                // Send the response
                res.json({ 
                    success: true,
                    text: response.text(),
                    metadata: {
                        model: chatModel,
                        promptLength: fullPrompt.length
                    }
                });
                
            } catch (aiError) {
                console.error('AI Generation Error:', aiError);
                res.status(500).json({ 
                    success: false,
                    message: 'Failed to generate AI response',
                    error: aiError.message
                });
            }
            
        } catch (error) {
            console.error('Chat Endpoint Error:', error);
            res.status(500).json({ 
                success: false,
                message: 'Internal server error in chat endpoint',
                error: error.message
            });
        }
    });
    router.get('/places', async (req, res) => {
        try {
            // Aggregate places with their reviews to calculate average rating and total count
            const places = await placesCollection.aggregate([
                {
                    $lookup: {
                        from: 'reviews', // Collection where the reviews are stored
                        localField: '_id',
                        foreignField: 'placeId',
                        as: 'reviewsData'
                    }
                },
                {
                    $addFields: {
                        // Calculate average rating based on the 'rating' field in reviewsData
                        avg_rating: { $avg: '$reviewsData.rating' },
                        total_reviews: { $size: '$reviewsData' }
                    }
                },
                {
                    $project: {
                        reviewsData: 0 // Exclude the raw reviews array from the final output
                    }
                }
            ]).toArray();
            res.json(places);
        } catch (error) {
            console.error('Error fetching places list:', error);
            res.status(500).json({ message: 'Failed to fetch places list from the database.' });
        }
    });

    /**
     * GET /api/places/:id
     * Fetches a single place by ID, including its calculated stats.
     */
    router.get('/places/:id', async (req, res) => {
        try {
            const placeId = new ObjectId(req.params.id);
            
            // 1. Fetch Place Detail
            const place = await placesCollection.findOne({ _id: placeId });
            if (!place) {
                return res.status(404).json({ message: 'Place not found' });
            }

            // 2. Calculate Review Stats
            const reviewStats = await reviewsCollection.aggregate([
                { $match: { placeId: placeId } }, // Filter reviews for this specific place
                {
                    $group: {
                        _id: null,
                        avg_rating: { $avg: '$rating' },
                        total_reviews: { $sum: 1 }
                    }
                }
            ]).toArray();

            // 3. Merge and return
            const finalPlace = {
                ...place,
                avg_rating: reviewStats[0]?.avg_rating || 0,
                total_reviews: reviewStats[0]?.total_reviews || 0
            };

            res.json(finalPlace);
        } catch (error) {
            if (error.kind === 'ObjectId' || error.name === 'BSONTypeError') {
                 return res.status(400).json({ message: 'Invalid Place ID format.' });
            }
            console.error('Error fetching place detail:', error);
            res.status(500).json({ message: 'Failed to fetch place details.' });
        }
    });

    /**
     * GET /api/places/comments/:id
     * Fetches all comments and ratings for a single place, sorted by newest first.
     */
    router.get('/places/comments/:id', async (req, res) => {
        try {
            const placeId = new ObjectId(req.params.id);
            const comments = await reviewsCollection
                .find({ placeId: placeId })
                .sort({ timestamp: -1 })
                .toArray();

            res.json(comments);
        } catch (error) {
             if (error.kind === 'ObjectId' || error.name === 'BSONTypeError') {
                 return res.status(400).json({ message: 'Invalid Place ID format.' });
            }
            console.error('Error fetching comments:', error);
            res.status(500).json({ message: 'Failed to fetch comments.' });
        }
    });

    /**
     * POST /api/places/comment
     * Submits a new comment/rating for a place.
     */
    router.post('/places/comment', async (req, res) => {
        const { placeId, user, comment, rating } = req.body;
        
        if (!placeId || (!comment && !rating)) {
            return res.status(400).json({ message: 'Missing required fields (placeId, comment, or rating).' });
        }
        
        try {
            const objectPlaceId = new ObjectId(placeId); // Convert string ID to ObjectId

            const reviewDocument = {
                placeId: objectPlaceId,
                user: user || 'Anonymous', // Store the username 
                comment: comment || null,
                rating: rating || null,
                timestamp: new Date()
            };

            await reviewsCollection.insertOne(reviewDocument);
            res.json({ message: 'Review saved successfully', success: true });

        } catch (error) {
            console.error('Error saving review:', error);
            res.status(500).json({ message: 'Failed to save review.' });
        }
    });

    // --- COMPARE FEATURE API Endpoints (Original Logic) ---

    /**
     * GET /api/data
     * Fetches all necessary data (benchmarks, vendors, ratings) for the client.
     */
    router.get('/data', async (req, res) => {
        try {
            const [benchmarksArray, vendors, ratings] = await Promise.all([
                benchmarksCollection.find({}).toArray(),
                vendorsCollection.find({}).toArray(),
                ratingsCollection.find({}).toArray()
            ]);

            const benchmarksMap = benchmarksArray.reduce((map, item) => {
                map[item.product_name] = item;
                return map;
            }, {});

            res.json({
                benchmarks: benchmarksMap,
                vendors: vendors,
                ratings: ratings
            });

        } catch (error) {
            console.error('Error fetching initial data:', error);
            res.status(500).json({ message: 'Failed to fetch data from the database.' });
        }
    });

    /**
     * POST /api/submit-rating
     * Handles user submissions for new ratings, updating both vendors and ratings collections.
     */
    router.post('/submit-rating', async (req, res) => {
        try {
            const { vendorName, productName, region, taste, quality } = req.body;

            if (!vendorName || !productName || !region || !taste || !quality) {
                return res.status(400).json({ message: 'Missing required rating fields.' });
            }

            // 1. Vendor Logic: Find or insert the vendor (upsert: true)
            const vendorFilter = { name: vendorName, region: region };
            const vendorUpdate = {
                $addToSet: { products: productName },
                $setOnInsert: { location: 'User Contributed - Needs Verification' }
            };
            await vendorsCollection.updateOne(vendorFilter, vendorUpdate, { upsert: true });


            // 2. Rating Logic: Increment the scores and review count 
            const ratingFilter = {
                vendor_name: vendorName,
                product_name: productName,
                region: region
            };

            const ratingUpdate = {
                $inc: {
                    total_taste_score: taste,
                    total_quality_score: quality,
                    total_reviews: 1
                }
            }
            await ratingsCollection.updateOne(ratingFilter, ratingUpdate, { upsert: true });

            res.json({ success: true, message: 'Rating and vendor data updated successfully.' });

        } catch (error) {
            console.error('Error submitting rating:', error);
            res.status(500).json({ message: 'Failed to process rating on the server.' });
        }
    });

    return router;
}

module.exports = createApiRouter;