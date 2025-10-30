// Travencia_Project/client/js/profile.js

const AUTH_URL = 'http://localhost:3000/api/auth/';
const LOGIN_FORM = document.getElementById('login-form');
const SIGNUP_FORM = document.getElementById('signup-form');
const AUTH_SECTION = document.getElementById('auth-section');
const PROFILE_DETAILS = document.getElementById('profile-details');

/**
 * Toggles between Login and Signup forms.
 */
function toggleAuthForm(showForm) {
    document.getElementById('show-login-btn').classList.remove('active');
    document.getElementById('show-signup-btn').classList.remove('active');
    
    if (showForm === 'login') {
        LOGIN_FORM.style.display = 'block';
        SIGNUP_FORM.style.display = 'none';
        document.getElementById('show-login-btn').classList.add('active');
    } else {
        LOGIN_FORM.style.display = 'none';
        SIGNUP_FORM.style.display = 'block';
        document.getElementById('show-signup-btn').classList.add('active');
    }
}


/**
 * Stores user token (simulated) in local storage and updates UI.
 */
function handleAuthSuccess(token, message) {
    localStorage.setItem('userToken', token);
    alert(message);
    checkAuthStatus(); // Refresh the page UI
}

/**
 * Handles user login form submission.
 */
LOGIN_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const loginMessage = document.getElementById('login-message');
    loginMessage.textContent = 'Logging in...';

    try {
        const response = await fetch(AUTH_URL + 'login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            handleAuthSuccess(data.token, data.message);
        } else {
            loginMessage.textContent = data.message || 'Login failed.';
            loginMessage.style.color = 'red';
        }
    } catch (error) {
        console.error('Login error:', error);
        loginMessage.textContent = 'Network error. Check server.';
        loginMessage.style.color = 'red';
    }
});


/**
 * Handles user signup form submission.
 */
SIGNUP_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const role = document.querySelector('input[name="role"]:checked').value;
    const signupMessage = document.getElementById('signup-message');
    signupMessage.textContent = 'Signing up...';

    try {
        const response = await fetch(AUTH_URL + 'signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, role })
        });

        const data = await response.json();

        if (response.ok) {
            handleAuthSuccess(data.token, data.message + " Redirecting to profile...");
        } else {
            signupMessage.textContent = data.message || 'Signup failed.';
            signupMessage.style.color = 'red';
        }
    } catch (error) {
        console.error('Signup error:', error);
        signupMessage.textContent = 'Network error. Check server.';
        signupMessage.style.color = 'red';
    }
});


/**
 * Checks localStorage for token and updates UI to show profile or auth forms.
 */
function checkAuthStatus() {
    const token = localStorage.getItem('userToken');

    if (token) {
        // User is logged in
        AUTH_SECTION.style.display = 'none';
        PROFILE_DETAILS.style.display = 'block';

        try {
            // Parse the simulated token (which is a JSON string of {userId, role})
            const user = JSON.parse(token); 
            
            document.getElementById('profile-welcome').textContent = `Welcome back, ${user.role}!`;
            document.getElementById('profile-role').textContent = user.role;
            document.getElementById('profile-id').textContent = user.userId;
            
            // Show/hide Contributions section based on role
            const contributionsTitle = document.getElementById('contributions-title');
            if (user.role === 'Local') {
                contributionsTitle.style.display = 'block';
            } else {
                contributionsTitle.style.display = 'none';
            }
            
            // NOTE: Fetching saved places/contributions would require more API routes
            // (e.g., /api/users/:id/saved, /api/users/:id/contributions)
            
        } catch (e) {
            console.error("Invalid token format:", e);
            logoutUser(); // Clear bad token
        }

    } else {
        // User is logged out
        AUTH_SECTION.style.display = 'block';
        PROFILE_DETAILS.style.display = 'none';
        toggleAuthForm('login'); // Default to login view
    }
}

/**
 * Logs the user out by clearing local storage and refreshing UI.
 */
function logoutUser() {
    localStorage.removeItem('userToken');
    alert("Logged out successfully.");
    checkAuthStatus(); // Refresh the page
}


// --- Event Listeners and Execution ---
document.getElementById('show-login-btn').addEventListener('click', () => toggleAuthForm('login'));
document.getElementById('show-signup-btn').addEventListener('click', () => toggleAuthForm('signup'));
document.getElementById('logout-btn').addEventListener('click', logoutUser);


// Initial check when the page loads
document.addEventListener('DOMContentLoaded', checkAuthStatus);