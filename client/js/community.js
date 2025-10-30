// Travencia_Project/client/js/community.js

const COMMUNITY_URL = 'http://localhost:3000/api/community/tips';
const postFeed = document.getElementById('post-feed');
const tipForm = document.getElementById('tip-submission-form');
const tipMessage = document.getElementById('tip-form-message');

/**
 * Renders a single post card HTML.
 */
function createPostCardHTML(post) {
    // Check for "Local" or "Tourist" role to apply proper color tags
    const roleTagClass = post.role === 'Local' ? 'local-tag' : 'tourist-tag';
    const postDate = new Date(post.date).toLocaleDateString();

    return `
        <div class="post-card">
            <h3>${post.title}</h3>
            <div class="post-meta">
                <span>Posted by: <strong>${post.user}</strong> (<span class="${roleTagClass}">${post.role}</span>)</span>
                <span>${postDate}</span>
            </div>
            <p>${post.content}</p>
        </div>
    `;
}

/**
 * Fetches community tips and populates the feed.
 */
async function loadCommunityFeed() {
    postFeed.innerHTML = '<p>Loading community posts...</p>';
    
    try {
        const response = await fetch(COMMUNITY_URL);
        const posts = await response.json();

        postFeed.innerHTML = ''; 

        if (posts.length === 0) {
            postFeed.innerHTML = '<p>No tips found yet. Be the first to share!</p>';
            return;
        }

        posts.forEach(post => {
            postFeed.innerHTML += createPostCardHTML(post);
        });

    } catch (error) {
        console.error('Failed to load community feed:', error);
        postFeed.innerHTML = '<p style="color: red;">Error loading community feed. Check server connection.</p>';
    }
}

/**
 * Handles the submission of a new tip (Simulates submission for demo).
 */
tipForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const token = localStorage.getItem('userToken');
    if (!token) {
        tipMessage.textContent = 'You must be logged in to submit a tip.';
        return;
    }
    
    // Parse token to get user role/name for display
    let userRole = 'Guest';
    let username = 'User';
    try {
        const user = JSON.parse(token);
        userRole = user.role;
        username = user.role === 'Local' ? 'LocalExpert' : 'TouristPro';
    } catch (e) {
        // Fallback for bad tokens
    }

    const title = document.getElementById('tip-title').value;
    const content = document.getElementById('tip-content').value;
    
    // Simulate adding the new post to the top of the feed (client-side only)
    const newPost = {
        id: Date.now(),
        user: username,
        role: userRole,
        title: title,
        content: content,
        date: new Date().toISOString().slice(0, 10)
    };
    
    postFeed.insertAdjacentHTML('afterbegin', createPostCardHTML(newPost)); 
    
    tipMessage.textContent = 'Tip posted successfully! (Simulated)';
    tipMessage.style.color = 'green';
    tipForm.reset();
    
    setTimeout(() => tipMessage.textContent = '', 5000);
});


// Execute on load
document.addEventListener('DOMContentLoaded', loadCommunityFeed);