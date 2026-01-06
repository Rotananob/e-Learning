const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyCiH0F712lgYpZDL__IePbaD45n5DBqcYg';

// Serve static assets from project root
const PUBLIC_DIR = path.resolve(__dirname);
app.use(express.static(PUBLIC_DIR, { index: false }));

// POST proxy to Gemini (kept for compatibility)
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

// Rewrite extensionless URLs to .html files if they exist, else fallback to index.html
// Use a generic middleware instead of a path pattern to avoid path-to-regexp issues
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  try {
    const reqPath = decodeURIComponent(req.path);
    // If request is for root
    if (reqPath === '/' || reqPath === '') {
      const indexFile = path.join(PUBLIC_DIR, 'index.html');
      return res.sendFile(indexFile);
    }

    // If path already ends with .html or has an extension, try to serve directly
    if (reqPath.endsWith('.html') || /\.[a-z0-9]+$/i.test(reqPath)) {
      const file = path.join(PUBLIC_DIR, reqPath);
      if (fs.existsSync(file) && fs.statSync(file).isFile()) return res.sendFile(file);
      return next();
    }

    // Try serving {path}.html
    const candidate = path.join(PUBLIC_DIR, reqPath + '.html');
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return res.sendFile(candidate);

    // Fallback to index.html for SPA routes
    const indexFile = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexFile)) return res.sendFile(indexFile);

    return next();
  } catch (e) {
    return next(e);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
