// Travencia_Project/client/js/place-details.js (COMPLETE UPDATED CODE)

const BACKEND_BASE_URL = 'http://localhost:3000/api/'; 
const REVIEWS_URL = 'http://localhost:3000/api/reviews/'; 

// Elements for the NEW Price Comparison Feature
const PRICE_QUOTE_FORM = document.getElementById('price-quote-form');
const ITEM_SELECT = document.getElementById('comparison-item-select');
const VERDICT_AREA = document.getElementById('comparison-verdict-area');
let currentMarketPlaceId = null; 

// ------------------------------------------------------------------
// UTILITY FUNCTIONS
// ------------------------------------------------------------------

/**
 * Utility function to get the place ID from the URL query parameters.
 */
function getPlaceIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

/**
 * Renders the comparison verdict in the dedicated area.
 */
function displayVerdict(data) {
    let flagIcon = '';
    let verdictColor = '#007bff';
    
    if (data.verdict === 'Overpriced!') {
        flagIcon = '❌';
        verdictColor = '#dc3545'; 
    } else if (data.verdict === 'Bargain Possible') {
        flagIcon = '🟡';
        verdictColor = '#ffc107'; 
    } else { 
        flagIcon = '✅';
        verdictColor = '#28a745'; 
    }
    
    VERDICT_AREA.style.backgroundColor = verdictColor + '15'; 
    VERDICT_AREA.style.border = `2px solid ${verdictColor}`;

    VERDICT_AREA.innerHTML = `
        <h3 style="color: ${verdictColor};">${flagIcon} Price Verdict: ${data.verdict}</h3>
        <p><strong>Item:</strong> ${data.itemName}</p>
        <p>💰 Fair Local Average: <strong style="color: green;">₹${data.localAveragePrice}</strong></p>
        <p>👤 Your Quoted Price: <strong style="color: ${verdictColor};">₹${data.quotedPrice}</strong></p>
        
        <hr style="margin: 10px 0;">
        
        <p style="font-size: 1.2em; font-weight: bold;">
            Price Difference: ${data.differencePercent}%
        </p>
        <p style="margin-top: 5px; color: ${verdictColor};">${data.suggestion}</p>
        
        <button onclick="alert('TODO: Implement Price History View')" 
                style="margin-top: 15px; padding: 8px 15px; background: #007bff; color: white; border: none; border-radius: 4px;">
            View Price History
        </button>
    `;
}

// ------------------------------------------------------------------
// TAB SWITCHING & MAP PLACEHOLDERS (REQUIRED FOR HTML CALLS)
// ------------------------------------------------------------------

/**
 * Handles tab switching (called via onclick in place.html).
 */
window.showTab = function(tabName) {
    // Get all tab content elements
    const contents = document.querySelectorAll('.tab-content');
    contents.forEach(content => {
        content.classList.remove('active');
    });

    // Get all tab button elements
    const buttons = document.querySelectorAll('.tab-button');
    buttons.forEach(button => {
        button.classList.remove('active');
    });

    // Show the selected tab content and activate the button
    document.getElementById(tabName).classList.add('active');
    document.querySelector(`.tab-button[onclick="showTab('${tabName}')"]`).classList.add('active');
};

/**
 * Placeholder for map initialization.
 */
function initMap(lat, lng, placeName) {
    console.log(`Map: Initializing map centered at ${placeName} (${lat}, ${lng}). Requires Leaflet/Google Maps API setup.`);
    // TODO: Implement actual map logic (e.g., Leaflet or Google Maps)
}


// ------------------------------------------------------------------
// ASYNCHRONOUS DATA LOADING FUNCTIONS
// ------------------------------------------------------------------

/**
 * Fetches special items for the MarketPlace and populates the dropdown.
 */
async function loadSpecialItems(placeId) {
    currentMarketPlaceId = placeId;
    ITEM_SELECT.innerHTML = '<option value="">Loading items...</option>';

    try {
        // API ENDPOINT: GET /api/items/byPlace/:placeId
        const response = await fetch(BACKEND_BASE_URL + `items/byPlace/${placeId}`); 
        const items = await response.json();

        ITEM_SELECT.innerHTML = '<option value="">-- Select Item --</option>';

        if (items.length === 0) {
            ITEM_SELECT.innerHTML = '<option value="">No special items listed here.</option>';
            return;
        }

        // Populate dropdown
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item.item_name; 
            option.textContent = `${item.item_name} (Avg: ₹${item.avg_price})`;
            ITEM_SELECT.appendChild(option);
        });

    } catch (error) {
        console.error('Failed to load special items:', error);
        ITEM_SELECT.innerHTML = '<option value="">Error loading items.</option>';
    }
}


/**
 * Fetches and displays reviews for the given place ID.
 */
async function loadReviews(placeId) {
    const reviewsList = document.getElementById('reviews-list');
    if (!reviewsList) return; 

    reviewsList.innerHTML = '<p>Loading reviews...</p>';
    
    try {
        // API ENDPOINT: GET /api/reviews/:placeId
        const response = await fetch(REVIEWS_URL + placeId);
        const reviews = await response.json();

        if (!response.ok) {
             throw new Error(reviews.message || 'Failed to fetch reviews.');
        }

        if (reviews.length === 0) {
            reviewsList.innerHTML = '<p>No reviews yet. Be the first to share your experience!</p>';
            return;
        }

        reviewsList.innerHTML = '';
        reviews.forEach(review => {
            // Basic display structure
            reviewsList.innerHTML += `
                <div class="review-item">
                    <strong>${review.user || 'Anonymous'}</strong> 
                    <span class="rating">(${'⭐'.repeat(review.rating)})</span>
                    <p>${review.comment}</p>
                    <small>Posted on: ${new Date(review.date).toLocaleDateString()}</small>
                </div>
                <hr>
            `;
        });

    } catch (error) {
        console.error('Error loading reviews:', error);
        reviewsList.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
}


// ------------------------------------------------------------------
// MAIN INITIALIZATION FUNCTION
// ------------------------------------------------------------------

async function loadPlaceDetails() {
    const placeId = getPlaceIdFromUrl();
    if (!placeId) {
        document.querySelector('.container').innerHTML = '<h1>Error: No Place ID provided in URL.</h1>';
        return;
    }

    try {
        // API ENDPOINT: GET /api/places/:id
        const response = await fetch(BACKEND_BASE_URL + `places/${placeId}`); 
        
        if (!response.ok) {
            throw new Error('Could not fetch place details. Check server and ID validity.');
        }

        const place = await response.json();
        
        // --- Populate General Details ---
        document.getElementById('page-title').textContent = place.placeName;
        document.getElementById('place-title').textContent = place.placeName;
        document.getElementById('place-location').textContent = `${place.state}`;
        document.getElementById('place-description').textContent = place.description || 'No detailed description available.';

        // --- Load Comparison Tab Data ---
        await loadSpecialItems(placeId); 

        // --- Load Reviews ---
        loadReviews(placeId); 

        // --- Map initialization logic ---
        initMap(place.latitude || 12.3052, place.longitude || 76.6582, place.placeName);

    } catch (error) {
        console.error('Failed to load place details:', error);
        document.querySelector('.container').innerHTML = `<h1>Failed to Load Place Details</h1><p>${error.message}</p>`;
    }
}


// ------------------------------------------------------------------
// EVENT LISTENERS
// ------------------------------------------------------------------

/**
 * Handles the price quote submission form.
 */
PRICE_QUOTE_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();

    const selectedItemName = ITEM_SELECT.value;
    const offeredPrice = parseInt(document.getElementById('quoted-price-input').value, 10);
    const token = localStorage.getItem('userToken'); 

    if (!selectedItemName || selectedItemName === "") {
        VERDICT_AREA.innerHTML = '<p style="color: red;">Please select an item.</p>';
        return;
    }
    
    let userId = null;
    if (token) {
        // Simple attempt to extract user ID from a hypothetical token structure
        try { userId = JSON.parse(token).userId; } catch (e) { /* ignore */ }
    }

    VERDICT_AREA.innerHTML = '<p>Submitting quote and calculating verdict...</p>';

    try {
        // API ENDPOINT: POST /api/compare
        const response = await fetch(BACKEND_BASE_URL + 'compare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                placeId: currentMarketPlaceId,
                itemName: selectedItemName,
                quotedPrice: offeredPrice,
                userId: userId 
            })
        });

        const data = await response.json();
        
        if (response.ok) {
            displayVerdict(data);
            document.getElementById('quoted-price-input').value = ''; 
        } else {
            VERDICT_AREA.innerHTML = `<p style="color: red;">Error: ${data.message || 'Submission failed.'}</p>`;
        }

    } catch (error) {
        console.error('Price quote submission failed:', error);
        VERDICT_AREA.innerHTML = '<p style="color: red;">Network error. Could not connect to comparison service.</p>';
    }
});


// Load the place details when the page content is ready
document.addEventListener('DOMContentLoaded', loadPlaceDetails);