// Travencia_Project/server/routes/authRoutes.js

const express = require('express');
const router = express.Router();
const User = require('../models/User'); // Import the User model

// --- Helper function for basic token simulation ---
// In a real project, this would be a JWT (JSON Web Token)
function createToken(user) {
    // Simulating a token by returning the user ID and role
    return JSON.stringify({ userId: user._id, role: user.role });
}

// 1. POST /api/auth/signup - User Registration
router.post('/signup', async (req, res) => {
    const { username, email, password, role } = req.body;

    // Basic validation
    if (!username || !email || !password || !role) {
        return res.status(400).json({ message: "All fields are required." });
    }

    try {
        // Check if user already exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(409).json({ message: "User with this email already exists." });
        }

        // Create new user (PASSWORD IS NOT HASHED IN THIS DEMO)
        user = new User({ username, email, password, role });
        await user.save();
        
        // Return success and a "token"
        res.status(201).json({ 
            message: "User registered successfully!",
            token: createToken(user)
        });

    } catch (err) {
        console.error("Signup error:", err);
        res.status(500).json({ message: "Server error during registration." });
    }
});

// 2. POST /api/auth/login - User Login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        // Check password (NO HASHING - simple comparison for demo)
        if (user.password !== password) {
            return res.status(401).json({ message: "Invalid credentials." });
        }
        
        // Successful login
        res.json({ 
            message: "Login successful!",
            token: createToken(user) 
        });

    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ message: "Server error during login." });
    }
});

module.exports = router;