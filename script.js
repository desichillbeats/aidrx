document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
});

// DOM Elements
const messagesContainer = document.getElementById('messagesContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const modelOptions = document.querySelectorAll('.model-option');
const currentModelName = document.getElementById('currentModelName');
const baseUrlInput = document.getElementById('baseUrl');
const endpointPathInput = document.getElementById('endpointPath');
const clearChatBtn = document.getElementById('clearChat');
const statusText = document.getElementById('statusText');

let activeModel = 'model1';
let chatHistory = [];

// Auto-resize textarea
userInput.addEventListener('input', () => {
    userInput.style.height = 'auto';
    userInput.style.height = userInput.scrollHeight + 'px';
});

// Model Selection
modelOptions.forEach(option => {
    option.addEventListener('click', () => {
        modelOptions.forEach(opt => opt.classList.remove('active'));
        option.classList.add('active');
        activeModel = option.dataset.model;
        currentModelName.innerText = option.querySelector('span').innerText;
        
        // Visual feedback
        statusText.innerText = `Switched to ${currentModelName.innerText}`;
        setTimeout(() => statusText.innerText = 'System Ready', 2000);
    });
});

// Add Message to UI
function addMessage(content, role) {
    // Remove welcome screen if it exists
    const welcome = document.querySelector('.welcome-screen');
    if (welcome) welcome.remove();

    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}`;
    
    // Simple text handling (could add markdown parser here)
    msgDiv.innerText = content;
    
    messagesContainer.appendChild(msgDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    chatHistory.push({ role, content });
}

// Send Message Logic
async function handleSend() {
    const prompt = userInput.value.trim();
    const baseUrl = baseUrlInput.value.trim();
    const endpointPath = endpointPathInput.value.trim();

    if (!prompt) return;

    // Clear input
    userInput.value = '';
    userInput.style.height = 'auto';

    // Update UI
    addMessage(prompt, 'user');
    
    // Add Thinking/Loading state
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message ai loading';
    loadingDiv.innerText = '...';
    messagesContainer.appendChild(loadingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
        statusText.innerText = 'Generating response...';
        
        // This is a generic fetch. We use the configurable endpoint path.
        const response = await fetch(`${baseUrl}${endpointPath.startsWith('/') ? '' : '/'}${endpointPath}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // ngrok-skip-browser-warning is needed for ngrok free tier
                'ngrok-skip-browser-warning': 'true' 
            },
            body: JSON.stringify({
                model: activeModel === 'model1' ? 'neural-7b' : 'vortex-3b',
                prompt: prompt,
                history: chatHistory
            })
        });

        if (response.status === 502) {
            throw new Error('502 Bad Gateway: Your Colab server is not responding to the ngrok tunnel. Please check if your script is running on the correct port.');
        }

        if (!response.ok) throw new Error(`API Error: ${response.status} ${response.statusText}`);

        const data = await response.json();
        
        // Remove loading
        loadingDiv.remove();
        
        const aiResponse = data.response || data.generated_text || data.text || "No response field found in API JSON.";
        addMessage(aiResponse, 'ai');
        
        statusText.innerText = 'System Ready';
        
    } catch (error) {
        console.error(error);
        loadingDiv.remove();
        
        let errorMsg = error.message;
        if (error.message === 'Failed to fetch') {
            errorMsg = 'Failed to fetch: This could be a CORS issue or the server is offline. Ensure your Colab script allows cross-origin requests and the ngrok tunnel is pointing to the correct local port.';
        }
        
        addMessage(`Error: ${errorMsg}`, 'ai');
        statusText.innerText = 'Request Failed';
    }
}

// Event Listeners
sendBtn.addEventListener('click', handleSend);

userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
});

clearChatBtn.addEventListener('click', () => {
    messagesContainer.innerHTML = `
        <div class="welcome-screen">
            <div class="welcome-icon">✦</div>
            <h2>How can I assist you today?</h2>
            <p>Select a model and start a conversation with your Google Colab instance.</p>
        </div>
    `;
    chatHistory = [];
    statusText.innerText = 'Chat Cleared';
    setTimeout(() => statusText.innerText = 'System Ready', 2000);
});

// Initial Status Check (Silently check if API is alive)
async function checkStatus() {
    const baseUrl = baseUrlInput.value.trim();
    try {
        const res = await fetch(baseUrl, { 
            headers: { 'ngrok-skip-browser-warning': 'true' } 
        });
        if (res.ok) {
            statusText.innerText = 'Nexus Link: Active';
        }
    } catch (e) {
        statusText.innerText = 'Nexus Link: Offline';
    }
}

checkStatus();
setInterval(checkStatus, 30000); // Check every 30s
