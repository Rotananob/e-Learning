const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());

// Serve static files from project root so your HTML/CSS/JS are available
const PUBLIC_DIR = path.join(__dirname);
app.use(express.static(PUBLIC_DIR));

const GEMINI_API_KEY = 'AIzaSyCiH0F712lgYpZDL__IePbaD45n5DBqcYg';

app.post('/ask-gemini', async (req, res) => {
  const userMsg = req.body.message;
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: userMsg }] }] })
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Gemini API error', details: err.message });
  }
});

// Rewrite extensionless URLs to their corresponding .html files when available.
// Example: GET /login -> serve /login.html if it exists, otherwise fall back to index.html
app.get('/*', (req, res) => {
  // keep query string and hash handled by browser; server only decides which file to send
  try {
    const reqPath = decodeURIComponent(req.path);
    // normalize leading slash
    const cleanPath = reqPath.replace(/^\/+/, '');

    if (!cleanPath) {
      return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
    }

    const candidateFile = path.join(PUBLIC_DIR, cleanPath);
    const candidateHtml = path.join(PUBLIC_DIR, cleanPath + '.html');

    // if the exact file exists (assets like images/js/css), serve it
    if (fs.existsSync(candidateFile) && fs.statSync(candidateFile).isFile()) {
      return res.sendFile(candidateFile);
    }

    // if a corresponding .html exists, serve it
    if (fs.existsSync(candidateHtml) && fs.statSync(candidateHtml).isFile()) {
      return res.sendFile(candidateHtml);
    }

    // otherwise fallback to index.html (so client-side router can handle the path)
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  } catch (err) {
    console.error('Rewrite error', err);
    return res.status(500).send('Server error');
  }
});

app.listen(3000, () => console.log('Proxy server running on http://localhost:3000'));
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());

// Serve static files from project root so your HTML/CSS/JS are available
const PUBLIC_DIR = path.join(__dirname);
app.use(express.static(PUBLIC_DIR));

const GEMINI_API_KEY = 'AIzaSyCiH0F712lgYpZDL__IePbaD45n5DBqcYg';

app.post('/ask-gemini', async (req, res) => {
  const userMsg = req.body.message;
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: userMsg }] }] })
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Gemini API error', details: err.message });
  }
});

// Rewrite extensionless URLs to their corresponding .html files when available.
// Example: GET /login -> serve /login.html if it exists, otherwise fall back to index.html
app.get('/*', (req, res) => {
  // keep query string and hash handled by browser; server only decides which file to send
  try {
    const reqPath = decodeURIComponent(req.path);
    // normalize leading slash
    const cleanPath = reqPath.replace(/^\/+/, '');

    if (!cleanPath) {
      return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
    }

    const candidateFile = path.join(PUBLIC_DIR, cleanPath);
    const candidateHtml = path.join(PUBLIC_DIR, cleanPath + '.html');

    // if the exact file exists (assets like images/js/css), serve it
    if (fs.existsSync(candidateFile) && fs.statSync(candidateFile).isFile()) {
      return res.sendFile(candidateFile);
    }

    // if a corresponding .html exists, serve it
    if (fs.existsSync(candidateHtml) && fs.statSync(candidateHtml).isFile()) {
      return res.sendFile(candidateHtml);
    }

    // otherwise fallback to index.html (so client-side router can handle the path)
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  } catch (err) {
    console.error('Rewrite error', err);
    return res.status(500).send('Server error');
  }
});

app.listen(3000, () => console.log('Proxy server running on http://localhost:3000'));
