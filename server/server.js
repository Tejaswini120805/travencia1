const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const createApiRouter = require('./routes/api');
const placeRoutes = require('./routes/placeRoutes');

// Load environment variables
dotenv.config();

// --- Configuration ---
const app = express();
const port = process.env.PORT || 3000;
const DB_NAME = process.env.DB_NAME || 'localIntelligenceDB';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';

// --- Middleware ---

app.use(cors());
app.use(express.json());

// Set static content directory: Go up one level from 'server' and into 'client'
// This is critical for serving CSS, JS, and image assets correctly.
app.use(express.static(path.join(__dirname, '..', 'client')));


// --- Database Connection Function ---
async function connectDB() {
    try {
        // Attempt to connect to the MongoDB instance
        console.log('Connecting to MongoDB at:', MONGO_URI);
        const client = await MongoClient.connect(MONGO_URI);
        const db = client.db(DB_NAME);
        console.log(`✅ Successfully connected to MongoDB: ${DB_NAME}`);

        // Initialize and Mount Routes after successful DB connection
        const apiRouter = createApiRouter(db);
        app.use('/api', apiRouter); // Mounts the API to endpoints starting with /api/
        
    // Mount place routes (including chat functionality)
    app.use('/api/places', placeRoutes);

        // Debug route to test API is mounted
        app.get('/api/health', (req, res) => {
            res.json({
                status: 'ok',
                mongodb: 'connected',
                timestamp: new Date().toISOString()
            });
        });

        // ----------------------------------------------------
        // --- FRONT-END ROUTING ---
        // ----------------------------------------------------

        // Route for the Main Dashboard (Serves client/dashboard.html at http://localhost:3000/)
        app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, '..', 'client', 'dashboard.html'));
        });

        // Route for the Compare Feature (Serves client/compare.html at http://localhost:3000/compare)
        app.get('/compare', (req, res) => {
            res.sendFile(path.join(__dirname, '..', 'client', 'compare.html'));
        });

        app.get('/explore', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'explore.html'));
});

        // --- Start Server ---
        app.listen(port, () => {
            console.log(`Server is running at http://localhost:${port}`);
            console.log('--- Access Points ---');
            console.log(`Dashboard: http://localhost:${port}/`);
            console.log(`Compare Feature: http://localhost:${port}/compare`);
            console.log(`Explore Places: http://localhost:${port}/explore`);
        });

    } catch (error) {
        console.error('ERROR: Failed to initialize application. Check if MongoDB is running.', error);
        // Exit the process if the database connection fails
        process.exit(1);
    }
}

connectDB();
