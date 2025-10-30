const http = require('http');

// Test the health endpoint
http.get('http://localhost:3000/api/health', (resp) => {
    let data = '';
    resp.on('data', (chunk) => { data += chunk; });
    resp.on('end', () => {
        console.log('Health check response:', data);
    });
}).on("error", (err) => {
    console.log("Health check error:", err.message);
});

// Test the chat endpoint
const chatData = JSON.stringify({
    prompt: "What's interesting about this place?",
    context: "This is a test context"
});

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/chat',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': chatData.length
    }
};

const req = http.request(options, (resp) => {
    let data = '';
    resp.on('data', (chunk) => { data += chunk; });
    resp.on('end', () => {
        console.log('Chat response:', data);
    });
});

req.on('error', (error) => {
    console.error('Chat request error:', error.message);
});

req.write(chatData);
req.end();