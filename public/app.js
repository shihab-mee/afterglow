// --- Panel Management ---
const panels = {
    prompt: document.getElementById('auth-prompt-panel'),
    login: document.getElementById('login-panel'),
    signup: document.getElementById('signup-panel'),
    dashboard: document.getElementById('dashboard-panel')
};

function showPanel(panelName) {
    Object.values(panels).forEach(p => p.classList.add('hidden'));
    panels[panelName].classList.remove('hidden');
}

// Right Corner Navigation
document.getElementById('show-signup').addEventListener('click', () => showPanel('signup'));
document.getElementById('show-login').addEventListener('click', () => showPanel('login'));
document.getElementById('back-to-prompt-1').addEventListener('click', () => showPanel('prompt'));
document.getElementById('back-to-prompt-2').addEventListener('click', () => showPanel('prompt'));

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('future_token');
    // Clear auto-filled email if they log out
    document.getElementById('capsule-email').value = '';
    showPanel('prompt');
});

// --- Date & File Constraints ---
function initConstraints() {
    const now = new Date();
    // Min time is 1 minute from now
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset() + 1);
    
    // Max time is 2 years from now
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 2);
    maxDate.setMinutes(maxDate.getMinutes() - maxDate.getTimezoneOffset());

    const dateInput = document.getElementById('capsule-time');
    dateInput.min = now.toISOString().slice(0,16);
    dateInput.max = maxDate.toISOString().slice(0,16);
    dateInput.value = now.toISOString().slice(0,16);
}
initConstraints();

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
document.getElementById('capsule-file').addEventListener('change', function() {
    const file = this.files[0];
    const display = document.getElementById('file-name-display');
    if (file) {
        if (file.size > MAX_FILE_SIZE) {
            alert("File is too large. Maximum size is 25MB.");
            this.value = '';
            display.innerText = "No file chosen";
        } else {
            display.innerText = file.name;
        }
    } else {
        display.innerText = "No file chosen";
    }
});


// --- API Logic ---
const API_URL = '/api';

function getToken() { return localStorage.getItem('future_token'); }
function setToken(token) { localStorage.setItem('future_token', token); }

function handleAuthResponse(res, data, errorElementId) {
    if (!res.ok) {
        document.getElementById(errorElementId).innerText = data.error || 'Authentication failed';
    } else {
        setToken(data.token);
        document.getElementById(errorElementId).innerText = '';
        initApp();
    }
}

// Auth Handlers
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: document.getElementById('login-email').value,
            password: document.getElementById('login-password').value
        })
    });
    handleAuthResponse(res, await res.json(), 'login-error');
});

document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: document.getElementById('signup-name').value,
            email: document.getElementById('signup-email').value,
            password: document.getElementById('signup-password').value
        })
    });
    handleAuthResponse(res, await res.json(), 'signup-error');
});

// Seal & Send Message
document.getElementById('send-btn').addEventListener('click', async () => {
    const token = getToken();
    const statusDiv = document.getElementById('status-msg');
    
    // Quick validation before making request
    const message = document.getElementById('capsule-message').value;
    const sendAtLocal = document.getElementById('capsule-time').value;
    const email = document.getElementById('capsule-email').value;
    const file = document.getElementById('capsule-file').files[0];

    if (!message || !sendAtLocal || !email) {
        statusDiv.innerText = "⚠️ Please fill out the message, time, and email.";
        statusDiv.className = "error-text";
        return;
    }

    if (!token) {
        // Highlight the right panel to show them they need an account
        const sidebar = document.getElementById('auth-prompt-panel');
        sidebar.style.transform = 'scale(1.02)';
        sidebar.style.boxShadow = '0 0 20px rgba(196,107,118,0.4)';
        setTimeout(() => {
            sidebar.style.transform = 'scale(1)';
            sidebar.style.boxShadow = 'none';
        }, 300);
        
        statusDiv.innerText = "Please create an account to send.";
        statusDiv.className = "error-text";
        return;
    }

    const btn = document.getElementById('send-btn');
    btn.disabled = true;
    btn.innerText = "Sealing...";
    statusDiv.innerText = "";

    try {
        const formData = new FormData();
        formData.append('message', message);
        formData.append('sendAt', new Date(sendAtLocal).toISOString());
        formData.append('targetEmail', email);
        if (file) formData.append('attachment', file);

        const res = await fetch(`${API_URL}/messages`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        
        const data = await res.json();
        
        if (res.ok) {
            statusDiv.innerText = "✨ Time capsule sealed successfully!";
            statusDiv.className = "success-text";
            
            // Reset fields
            document.getElementById('capsule-message').value = '';
            document.getElementById('capsule-file').value = '';
            document.getElementById('file-name-display').innerText = "No file chosen";
            initConstraints();
            
            // Refresh Dashboard
            await loadDashboard();
            
            setTimeout(() => { statusDiv.innerText = ""; }, 3000);
        } else {
            throw new Error(data.error);
        }
    } catch(err) {
        statusDiv.innerText = "❌ " + err.message;
        statusDiv.className = "error-text";
    } finally {
        btn.disabled = false;
        btn.innerText = "Seal & Send";
    }
});

// Load Dashboard
async function loadDashboard() {
    try {
        let res = await fetch(`${API_URL}/auth/me`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
        if (!res.ok) throw new Error('Not logged in');
        const userData = await res.json();
        
        document.getElementById('dash-name').innerText = userData.user.name.split(' ')[0];
        
        // Auto-fill delivery email if it's currently empty
        const emailInput = document.getElementById('capsule-email');
        if (!emailInput.value) {
            emailInput.value = userData.user.email;
        }

        res = await fetch(`${API_URL}/messages`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
        const messages = await res.json();

        const total = messages.length;
        const sent = messages.filter(m => m.sent === 1).length;
        const waiting = total - sent;

        document.getElementById('dash-total').innerText = total;
        document.getElementById('dash-waiting').innerText = waiting;

        const listEl = document.getElementById('timeline-list');
        listEl.innerHTML = '';
        
        if (messages.length === 0) {
            listEl.innerHTML = '<p style="color: rgba(0,0,0,0.5); font-size: 13px;">No capsules yet. Write your first one!</p>';
        } else {
            messages.forEach(msg => {
                const dateObj = new Date(msg.send_at);
                const dateStr = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
                const timeStr = dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute:'2-digit' });
                
                const item = document.createElement('div');
                item.className = 'timeline-item';
                
                item.innerHTML = `
                    <div class="date">${dateStr} at ${timeStr}</div>
                    <div class="msg" title="${msg.message}">${msg.message}</div>
                    ${msg.file_path ? `<div style="font-size: 11px; margin-bottom:8px; color:#4396b0;">📎 ${msg.file_name}</div>` : ''}
                    <div class="badge ${msg.sent === 1 ? 'sent' : 'waiting'}">
                        ${msg.sent === 1 ? 'Sent' : 'Waiting'}
                    </div>
                `;
                listEl.appendChild(item);
            });
        }
        
        showPanel('dashboard');
    } catch(err) {
        console.error(err);
        localStorage.removeItem('future_token');
        showPanel('prompt');
    }
}

// Init
function initApp() {
    if (getToken()) {
        loadDashboard();
    } else {
        showPanel('prompt');
    }
}

initApp();