require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const nodemailer = require('nodemailer');
const cron = require('node-cron');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_future_me_key';

// Ensure uploads directory exists
if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

// Set up Multer for 25MB file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 25 * 1024 * 1024 } // 25 MB max limit
});

// 1. Database Setup
const db = new sqlite3.Database('./messages.db', (err) => {
    if (err) console.error('Database opening error: ', err);
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        message TEXT,
        send_at DATETIME,
        target_email TEXT,
        file_path TEXT,
        file_name TEXT,
        sent INTEGER DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

// 2. Email Setup
let transporter;
if (process.env.SMTP_PASS && process.env.SMTP_PASS !== 'your-app-password') {
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
} else {
    nodemailer.createTestAccount((err, account) => {
        if (err) return console.error('Failed to create a testing account. ' + err.message);
        transporter = nodemailer.createTransport({
            host: account.smtp.host,
            port: account.smtp.port,
            secure: account.smtp.secure,
            auth: { user: account.user, pass: account.pass }
        });
    });
}

// Auth Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ error: 'Access denied. Please create an account or log in to use the time capsule.' });
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token.' });
        req.user = user;
        next();
    });
};

// --- API ENDPOINTS ---

app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required.' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashedPassword], function(err) {
            if (err) return res.status(400).json({ error: 'Email already exists.' });
            
            const token = jwt.sign({ id: this.lastID, name, email }, JWT_SECRET, { expiresIn: '7d' });
            res.json({ token, user: { id: this.lastID, name, email } });
        });
    } catch(err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) return res.status(500).json({ error: 'Server error' });
        if (!user) return res.status(400).json({ error: 'User not found.' });
        
        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ error: 'Invalid password.' });
        
        const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
    res.json({ user: req.user });
});

app.get('/api/messages', authenticateToken, (req, res) => {
    db.all('SELECT * FROM messages WHERE user_id = ? ORDER BY send_at DESC', [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Server error' });
        res.json(rows);
    });
});

// Create Message with Optional File
app.post('/api/messages', authenticateToken, upload.single('attachment'), (req, res) => {
    const { message, sendAt, targetEmail } = req.body;
    if (!message || !sendAt || !targetEmail) return res.status(400).json({ error: 'Missing required fields' });

    let filePath = null;
    let fileName = null;
    if (req.file) {
        filePath = req.file.path;
        fileName = req.file.originalname;
    }

    db.run('INSERT INTO messages (user_id, message, send_at, target_email, file_path, file_name) VALUES (?, ?, ?, ?, ?, ?)', 
        [req.user.id, message, sendAt, targetEmail, filePath, fileName], function(err) {
        if (err) return res.status(500).json({ error: 'Failed to save message' });
        res.json({ success: true });
    });
});

// 4. Background Scheduler
cron.schedule('* * * * *', () => {
    const now = new Date().toISOString();

    const query = `SELECT m.*, u.name FROM messages m JOIN users u ON m.user_id = u.id WHERE m.sent = 0 AND m.send_at <= ?`;

    db.all(query, [now], (err, rows) => {
        if (err) return console.error('Error querying database:', err.message);

        rows.forEach(row => {
            const mailOptions = {
                from: `"Time Machine ⏳" <${process.env.SMTP_USER || 'noreply@futureme.local'}>`, 
                to: row.target_email,
                subject: `Hey ${row.name}, a message from your past self`,
                text: `You wrote this message in the past:\n\n---\n${row.message}\n---`
            };

            if (row.file_path) {
                mailOptions.attachments = [{
                    filename: row.file_name,
                    path: row.file_path
                }];
            }

            transporter.sendMail(mailOptions, (error, info) => {
                if (error) return console.error('Error sending email:', error.message);
                
                console.log(`✅ Message sent to ${row.target_email}!`);
                db.run(`UPDATE messages SET sent = 1 WHERE id = ?`, [row.id]);
                
                // Optional: Clean up file after sending to save space
                if (row.file_path && fs.existsSync(row.file_path)) {
                    fs.unlinkSync(row.file_path);
                }
            });
        });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));