require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const nodemailer = require('nodemailer');
const cron = require('node-cron');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
app.use(express.json());

// Serve the compiled React application from the 'afterglow/dist' folder
app.use(express.static(path.join(__dirname, 'afterglow/dist')));

// Ensure uploads directory exists
if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

// Set up Multer for 25MB file uploads (supports up to 5 files)
const storage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, './uploads/') },
    filename: function (req, file, cb) { cb(null, Date.now() + '-' + file.originalname) }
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
    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message TEXT,
        send_at DATETIME,
        target_email TEXT,
        attachments JSON,
        sent INTEGER DEFAULT 0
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
        console.log('⚠️ Using Ethereal Email for testing. Real emails require valid .env credentials.');
    });
}

// 3. API ENDPOINTS
app.post('/api/messages', upload.array('attachments', 5), (req, res) => {
    const { message, sendAt, targetEmail } = req.body;
    if (!message || !sendAt || !targetEmail) return res.status(400).json({ error: 'Missing required fields' });

    // Store uploaded files metadata as a JSON string
    const attachments = req.files ? req.files.map(f => ({
        path: f.path,
        filename: f.originalname
    })) : [];
    
    const attachmentsJson = JSON.stringify(attachments);

    db.run('INSERT INTO messages (message, send_at, target_email, attachments) VALUES (?, ?, ?, ?)', 
        [message, sendAt, targetEmail, attachmentsJson], function(err) {
        if (err) return res.status(500).json({ error: 'Failed to save message' });
        res.json({ success: true, messageId: this.lastID });
    });
});

// 4. Background Scheduler
cron.schedule('* * * * *', () => {
    const now = new Date().toISOString();

    db.all(`SELECT * FROM messages WHERE sent = 0 AND send_at <= ?`, [now], (err, rows) => {
        if (err) return console.error('Error querying database:', err.message);

        rows.forEach(row => {
            let files = [];
            try { files = JSON.parse(row.attachments); } catch(e) {}

            const mailOptions = {
                from: `"Afterglow 🌅" <${process.env.SMTP_USER || 'noreply@afterglow.app'}>`, 
                to: row.target_email,
                subject: `A message from your past self`,
                text: `You wrote this message in the past:\n\n---\n${row.message}\n---`,
                attachments: files.map(f => ({ filename: f.filename, path: f.path }))
            };

            transporter.sendMail(mailOptions, (error, info) => {
                if (error) return console.error('Error sending email:', error.message);
                
                console.log(`✅ Message sent to ${row.target_email}!`);
                if(info.messageId && (!process.env.SMTP_PASS || process.env.SMTP_PASS === 'your-app-password')) {
                    console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
                }
                
                db.run(`UPDATE messages SET sent = 1 WHERE id = ?`, [row.id]);
                
                // Clean up files after sending
                files.forEach(f => {
                    if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
                });
            });
        });
    });
});

// Fallback for React Router (Single Page App)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'afterglow/dist/index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));