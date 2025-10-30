// Travencia_Project/client/js/script.js

const BACKEND_URL = 'http://localhost:3000/api/places'; // Place API endpoint
const CHATBOT_URL = 'http://localhost:3000/api/chatbot'; // Chatbot API endpoint

// ==================== Chatbot Functions ====================

/**
 * Displays a message in the chat window.
 * @param {string} message - The message content.
 * @param {string} sender - 'user' or 'bot'.
 */
function displayChatMessage(message, sender) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('chat-message', `${sender}-message`);
    messageDiv.innerHTML = message; // allows bold or HTML formatting
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight; // auto-scroll
}

/**
 * Sends the user's message to the backend and displays the response.
 */
async function sendChatMessage() {
    const chatInput = document.getElementById('chat-input');
    const userQuery = chatInput.value.trim();
    if (!userQuery) return;

    displayChatMessage(userQuery, 'user'); // show user message
    chatInput.value = ''; // clear input

    try {
        const response = await fetch(CHATBOT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: userQuery }),
        });

        const data = await response.json();

        // small delay to simulate bot thinking
        setTimeout(() => displayChatMessage(data.answer, 'bot'), 500);

    } catch (error) {
        console.error('Chatbot API failed:', error);
        displayChatMessage('Error: Could not connect to the chat service.', 'bot');
    }
}

/**
 * Sets up the chatbot toggle button and input listeners.
 */
function setupChatbot() {
    const toggleButton = document.getElementById('chatbot-toggle-btn');
    const chatWindow = document.getElementById('chatbot-window');
    const chatInput = document.getElementById('chat-input');
    const chatSendBtn = document.getElementById('chat-send-btn');

    if (toggleButton && chatWindow) {
        toggleButton.addEventListener('click', () => {
            chatWindow.style.display = chatWindow.style.display === 'none' ? 'flex' : 'none';
        });
        chatWindow.style.display = 'none'; // initial state
    }

    if (chatSendBtn) chatSendBtn.addEventListener('click', sendChatMessage);
    if (chatInput) chatInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') sendChatMessage();
    });

    // Initial greeting
    displayChatMessage(
        'Hello! I can tell you about prices and travel tips. Ask about the <b>Taj Mahal fee</b> or <b>Goa</b>!',
        'bot'
    );
}

// ==================== Place Cards Functions ====================

/**
 * Creates HTML for a place card.
 * @param {Object} place - Place object.
 * @param {boolean} isFeatured - For featured section.
 * @returns {string} HTML string.
 */
function createPlaceCardHTML(place, isFeatured = false) {
    const mainPrice = place.prices && place.prices.length > 0 ? place.prices[0] : null;
    const localPrice = mainPrice ? `₹${mainPrice.localPrice}` : 'N/A';
    const touristPrice = mainPrice ? `₹${mainPrice.touristPrice}` : 'N/A';
    const cardClass = isFeatured ? 'featured-card' : 'popular-card';

    return `
        <div class="place-card ${cardClass}" data-place-id="${place._id}" 
             onclick="window.location.href='place.html?id=${place._id}'">
            <img src="${place.imageURL || 'placeholder.jpg'}" alt="${place.name}" >
            <div style="padding: 15px;">
                <h3>${place.name} (${place.city})</h3>
                <div class="price-labels">
                    <span class="local-price">Local: ${localPrice}</span>
                    <span class="tourist-price">Tourist: ${touristPrice}</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * Fetches places from the backend and populates the Home Page.
 */
function loadHomePageData() {
    const featuredContainer = document.getElementById('featured-container');
    const popularContainer = document.getElementById('popular-destinations-container');

    featuredContainer.innerHTML = '';
    popularContainer.innerHTML = '';

    fetch(BACKEND_URL)
        .then(res => {
            if (!res.ok) throw new Error(`HTTP error! Status: ${res.status}. Check server connection.`);
            return res.json();
        })
        .then(places => {
            const featuredPlaces = places.filter(p => p.featured === true);
            const popularPlaces = places.filter(p => p.featured === false);

            if (featuredPlaces.length > 0)
                featuredPlaces.slice(0, 4).forEach(p => featuredContainer.innerHTML += createPlaceCardHTML(p, true));
            else
                featuredContainer.innerHTML = '<p>No featured attractions found. Add sample data with "featured: true".</p>';

            if (popularPlaces.length > 0)
                popularPlaces.forEach(p => popularContainer.innerHTML += createPlaceCardHTML(p));
            else
                popularContainer.innerHTML = '<p>No popular destinations found.</p>';
        })
        .catch(error => {
            console.error('Data loading failed:', error);
            featuredContainer.innerHTML = `<p style="color:red;">Error: ${error.message}</p>`;
        });
}

// ==================== Initialize on Page Load ====================

document.addEventListener('DOMContentLoaded', () => {
    loadHomePageData();
    setupChatbot();
});
