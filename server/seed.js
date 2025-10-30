const mongoose = require('mongoose');
const dotenv = require('dotenv');
// Ensure this path is correct based on where you put Place.js
const Place = require('./models/Place'); 

dotenv.config();

// --- Mock Data to Insert (Same as before) ---
const seedPlaces = [
    {
        placeName: "Jaipur Amber Fort Market",
        state: "Rajasthan",
        description: "Known for jewelry and handicrafts near Amber Fort.",
        famousItems: [
            { item_name: "Silver Bangle", avg_price: 1500, unit: "piece" },
            { item_name: "Bandhani Saree", avg_price: 3500, unit: "piece" },
            { item_name: "Marble Elephant", avg_price: 800, unit: "piece" }
        ]
    },
    {
        placeName: "Goa Anjuna Flea Market",
        state: "Goa",
        description: "A popular coastal market for clothes and accessories.",
        famousItems: [
            { item_name: "Bohemian Dress", avg_price: 1200, unit: "piece" },
            { item_name: "Cashew Nuts", avg_price: 750, unit: "kg" },
            { item_name: "Leather Sandal", avg_price: 900, unit: "pair" }
        ]
    },
    {
        placeName: "Delhi Chandni Chowk",
        state: "Delhi",
        description: "Historic market for spices and electronics.",
        famousItems: [
            { item_name: "Spice Box Set", avg_price: 450, unit: "set" },
            { item_name: "T-shirt (Souvenir)", avg_price: 300, unit: "piece" },
        ]
    }
];

// --- Database Connection and Seeding Logic ---
async function seedDatabase() {
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/travencia';

    try {
        await mongoose.connect(mongoURI);
        console.log('✅ MongoDB connection successful for seeding.');

        // 1. Drop the entire collection, which clears ALL documents and ALL indexes (including the stale 'name_1')
        await mongoose.connection.db.dropCollection('places').catch(e => {
            // Error code 26 means the collection was not found, which is fine, we can proceed.
            if (e.code === 26) {
                console.log('Collection "places" not found, proceeding to seed.');
            } else {
                throw e;
            }
        });
        console.log('🧹 Existing place collection (and its indexes) cleared.');

        // 2. Insert new seed data, which will now create the collection with the current, correct indexes (e.g., placeName_1)
        await Place.insertMany(seedPlaces);
        console.log(`✨ Successfully seeded ${seedPlaces.length} places.`);

    } catch (error) {
        console.error('❌ Database seeding failed:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('🔗 MongoDB connection closed.');
    }
}

seedDatabase();
