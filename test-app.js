const fetch = require('node-fetch');

async function testApp() {
    console.log("1. Starting test...");
    
    // Register User
    console.log("2. Registering new user...");
    const regRes = await fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test User', email: 'test@example.com', password: 'password123' })
    });
    const regData = await regRes.json();
    console.log("Registration response:", regData);
    
    if(!regData.token) {
       console.log("Already registered, trying login...");
       const loginRes = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'test@example.com', password: 'password123' })
        });
        const loginData = await loginRes.json();
        regData.token = loginData.token;
    }

    const token = regData.token;
    
    // Create Message
    console.log("\n3. Scheduling a future message...");
    const futureDate = new Date();
    futureDate.setMinutes(futureDate.getMinutes() + 1); // 1 minute from now
    
    const msgRes = await fetch('http://localhost:3000/api/messages', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: 'Hello from the past!', sendAt: futureDate.toISOString() })
    });
    const msgData = await msgRes.json();
    console.log("Message created:", msgData);
    
    console.log("\n4. Fetching user dashboard data...");
    const dashRes = await fetch('http://localhost:3000/api/messages', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const dashData = await dashRes.json();
    console.log("Current user capsules:", dashData);
}

testApp().catch(console.error);
