// Travencia_Project/server/routes/placeRoutes.js

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const express = require('express');
const router = express.Router();
const Place = require('../models/Place'); // Use the Place model defined in the previous step

// GET /api/places/:id - Fetches the overall place details
router.get('/:id', async (req, res) => {
    try {
        const placeId = req.params.id;
        
        // Fetch the entire Place document by ID
        // Note: The Place model now contains general place data and famousItems.
        const place = await Place.findById(placeId);

        if (!place) {
            // This is the source of the "ID validity" error if the ID is wrong
            return res.status(404).json({ message: "Place not found in the database." });
        }

        // Return the document. The frontend expects placeName, state, and description.
        // We'll add a dummy 'description' field since it's not in the Mongoose model provided earlier.
        res.json({
            placeName: place.placeName,
            state: place.state,
            description: `Welcome to the ${place.placeName}! This area is famous for its cultural heritage and special regional items like ${place.famousItems.map(i => i.item_name).join(', ')}.`,
            latitude: 12.3052, // Placeholder
            longitude: 76.6582  // Placeholder
        });

    } catch (error) {
        console.error("Error fetching place details:", error);
        // This handles cases where the ID format is invalid (e.g., non-ObjectId)
        res.status(500).json({ message: "Server error or invalid ID format provided." });
    }
});

// Initialize the Gemini AI client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        aiConfigured: !!process.env.GEMINI_API_KEY,
        timestamp: new Date().toISOString()
    });
});

// Chat endpoint for place-related information
router.post('/chat', async (req, res) => {
    console.log('📝 Chat request received:', req.body);
    
    try {
    const { prompt, context } = req.body;

        if (!prompt) {
            return res.status(400).json({ 
                success: false, 
                message: "Prompt is required" 
            });
        }

    // First: check if the user asks for "famous/popular places in <city>" and return a specific list
    // NOTE: City extraction currently uses a simple regex for straightforward prompts.
    // Planned NLP enhancement: use a lightweight JS library such as `compromise` (https://github.com/spencermountain/compromise)
    // to perform entity extraction (place/city names). For heavier production usage consider spaCy (Python) or
    // a managed entity-extraction API (Google Cloud Natural Language / OpenAI NER) for better accuracy.
    const famousPattern = /(famous|popular|top|best)\s+(places|attractions|sites|spots)\s+(in|of)\s+([a-zA-Z\s]+)/i;
        const famousMatch = prompt.match(famousPattern);
        if (famousMatch) {
            const city = famousMatch[4].trim();

            try {
                // Search the Place collection for matches by placeName or state
                const cityRegex = new RegExp(city, 'i');
                const dbResults = await Place.find({ $or: [{ placeName: cityRegex }, { state: cityRegex }, { placeName: { $regex: cityRegex } }] }).limit(10).lean();

                if (dbResults && dbResults.length > 0) {
                    // Map to concise entries
                    const entries = dbResults.map(p => ({
                        name: p.placeName,
                        short: p.description || (p.famousItems && p.famousItems.length ? `Known for ${p.famousItems.map(i=>i.item_name).slice(0,3).join(', ')}` : ''),
                        location: p.state || '',
                        id: p._id
                    }));

                    return res.json({ success: true, city: city, places: entries });
                }
            } catch (dbErr) {
                console.error('DB search error for famous places:', dbErr);
                // continue to fallback
            }

            // Fallback: try Google Places (preferred) or OpenTripMap to fetch live POIs
            const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY || '';
            const OTM_KEY = process.env.OPEN_TRIP_MAP_API_KEY || '';
            const otmBase = 'https://api.opentripmap.com/0.1/en/places';

            // Helper: call Google Places Text Search
            async function fetchFromGooglePlaces(cityName) {
                try {
                    if (!GOOGLE_KEY) return null;
                    // Use a text search for top attractions in the city
                    const query = `top attractions in ${cityName}`;
                    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${GOOGLE_KEY}`;
                    const res = await fetch(url);
                    if (!res.ok) throw new Error(`Google Places failed: ${res.status}`);
                    const json = await res.json();
                    if (!json.results || !json.results.length) return null;

                    // Map top 6 results
                    const items = json.results.slice(0, 6).map(r => ({
                        name: r.name,
                        address: r.formatted_address || r.vicinity || '',
                        rating: r.rating || null,
                        types: r.types || [],
                        place_id: r.place_id || '',
                        source: 'google'
                    }));
                    return items;
                } catch (err) {
                    console.error('Google Places error:', err.message);
                    return null;
                }
            }

            // If request explicitly asked for source=google, try Google first
            const requestedSource = (req.body && req.body.source) ? req.body.source.toLowerCase() : '';
            if (requestedSource === 'google') {
                const googleRes = await fetchFromGooglePlaces(city);
                if (googleRes && googleRes.length) return res.json({ success: true, city: city, places: googleRes, source: 'google' });
            }

            // Try DB already done; try Google by default next
            const googleResDefault = await fetchFromGooglePlaces(city);
            if (googleResDefault && googleResDefault.length) return res.json({ success: true, city: city, places: googleResDefault, source: 'google' });

            // If Google fails, fallback to OpenTripMap
            async function fetchFromOpenTripMap(cityName) {
                try {
                    // 1) Get geoname (lat/lon) for the city
                    const geoUrl = `${otmBase}/geoname?name=${encodeURIComponent(cityName)}${OTM_KEY ? `&apikey=${OTM_KEY}` : ''}`;
                    const geoRes = await fetch(geoUrl);
                    if (!geoRes.ok) throw new Error(`Geoname lookup failed: ${geoRes.status}`);
                    const geo = await geoRes.json();
                    if (!geo || !geo.lat || !geo.lon) throw new Error('City geolocation not found');

                    const lat = geo.lat;
                    const lon = geo.lon;

                    // 2) Radius search for POIs around city center (10km radius)
                    const radius = 10000; // meters
                    const limit = 12;
                    const radiusUrl = `${otmBase}/radius?radius=${radius}&limit=${limit}&lon=${lon}&lat=${lat}${OTM_KEY ? `&apikey=${OTM_KEY}` : ''}`;
                    const radRes = await fetch(radiusUrl);
                    if (!radRes.ok) throw new Error(`Radius search failed: ${radRes.status}`);
                    const radJson = await radRes.json();
                    if (!radJson || !radJson.features) throw new Error('No POIs found');

                    // 3) For top N results fetch details by xid
                    const features = radJson.features.slice(0, 6);
                    const details = [];
                    for (const f of features) {
                        const xid = f.properties.xid;
                        if (!xid) continue;
                        try {
                            const detailUrl = `${otmBase}/xid/${xid}${OTM_KEY ? `?apikey=${OTM_KEY}` : ''}`;
                            const dRes = await fetch(detailUrl);
                            if (!dRes.ok) continue;
                            const d = await dRes.json();
                            details.push({
                                name: d.name || f.properties.name || 'Unknown',
                                kind: d.kinds || f.properties.kinds || '',
                                address: (d.address && (d.address.road || d.address.house_number || d.address.suburb || d.address.city)) || '',
                                wikipedia_extracts: d.wikipedia_extracts?.text || d.preview?.source || '',
                                xid: xid,
                                dist: f.properties.dist || null,
                                source: 'opentripmap'
                            });
                        } catch (inner) {
                            console.warn('OTM detail fetch failed for xid', xid, inner.message);
                        }
                    }

                    return details;
                } catch (err) {
                    console.error('OpenTripMap fetch error:', err.message);
                    return null;
                }
            }

            const liveResults = await fetchFromOpenTripMap(city);
            if (liveResults && liveResults.length) {
                return res.json({ success: true, city: city, places: liveResults, source: 'opentripmap' });
            }

            // If no DB or live matches, fallback to curated lists for a few major cities
            const curated = {
                "mysore": [
                    { name: 'Mysore Palace', short: 'Historic royal palace with ornate architecture.', note: 'Must-see landmark.' },
                    { name: 'Chamundi Hill', short: 'Hilltop temple and panoramic city views.' },
                    { name: 'Brindavan Gardens', short: 'Famous terraced gardens with evening light show.' },
                    { name: "Sri Chamarajendra Zoological Gardens (Mysore Zoo)", short: 'Large zoo with many species, family-friendly.' },
                    { name: "St. Philomena's Church", short: 'Neo-Gothic church with tall spires.' },
                    { name: 'Jaganmohan Palace & Art Gallery', short: 'Art gallery with regional paintings and artifacts.' }
                ]
            };

            const cityKey = city.toLowerCase();
            if (curated[cityKey]) {
                return res.json({ success: true, city: city, places: curated[cityKey] });
            }

            // If nothing worked, ask a clarifying question
            return res.json({ success: false, message: `I couldn't find live POIs for "${city}". Would you like general suggestions or to specify another nearby city/district?` });
        }

        // Lightweight heuristic: if user asks about transport/directions, return a concise, non-echoing template
        const lower = prompt.toLowerCase();
        const transportKeywords = ['transport', 'how to get', 'getting there', 'directions', 'route', 'bus', 'train', 'metro', 'subway', 'tram', 'parking', 'drive', 'rideshare'];
        const asksTransport = transportKeywords.some(k => lower.includes(k));

        if (asksTransport) {
            // Build a short summary from the provided context without repeating it verbatim
            const ctx = (context || '').toLowerCase();
            const summaryParts = [];
            const yearMatch = context && context.match(/\b(18|19|20)\d{2}\b/);
            if (yearMatch) summaryParts.push(`Established in ${yearMatch[0]}.`);
            if (ctx.includes('train station')) summaryParts.push("Housed in the city's original train station (historic building).");
            if (ctx.includes('steel')) summaryParts.push('Features exhibits on the steel industry and local pioneers.');

            const summary = summaryParts.length ? summaryParts.join(' ') : (context ? 'This site has notable historical exhibits.' : '');

            const transportAdvice = [];
            transportAdvice.push('Public transit: Check local bus and metro lines that stop in the Downtown District; aim for the central station or Downtown stop and walk a short distance to the museum.');
            transportAdvice.push('Driving: There may be nearby paid parking lots and limited on-street parking — follow posted signs and allow extra time for parking.');
            transportAdvice.push('Rideshare/Taxi: Use a drop-off at the museum entrance (look for the main street name) to avoid parking.');
            transportAdvice.push('Walking/Biking: If you are nearby, the museum is centrally located and often easiest to reach on foot or by bike.');
            transportAdvice.push("Before you go: check live transit schedules, parking availability, and the museum's opening hours — I don't have live schedules.");

            return res.json({
                success: true,
                placeSummary: summary,
                transport: transportAdvice
            });
        }

        // Otherwise, use the generative model but instruct it not to echo the provided context verbatim
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const systemInstruction = `You are a helpful assistant for visitors. Do NOT repeat the user's context verbatim. Synthesize the context and answer the user's question directly. If the user asks about visiting or transport, provide practical steps (public transit, driving/parking, rideshare, accessibility) and explicitly state when live data (schedules/opening hours) is required.`;

        const fullPrompt = `${systemInstruction}\n\nContext: ${context || 'No specific place details provided.'}\n\nQuestion: ${prompt}`;

        // Generate content
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;

        const aiText = response.text();

        // Post-process: if the model simply echoed the context (long overlap), return a fallback message instead
        const overlap = (context || '') && aiText.toLowerCase().includes((context || '').toLowerCase().slice(0, 40));
        if (overlap) {
            return res.json({
                success: true,
                text: "I see the description you provided — here's a direct answer to your question instead:\n" + aiText
            });
        }

        console.log('✅ Generated response for prompt:', prompt);

        res.json({ 
            success: true, 
            text: aiText
        });
    } catch (error) {
        console.error('❌ Chat error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;