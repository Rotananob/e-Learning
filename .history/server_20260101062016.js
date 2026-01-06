const express = require('express');
// Prefer global fetch (Node 18+). If not available, try to load node-fetch (CJS/ESM compatibility).
let fetchImported;
try {
  if (typeof globalThis.fetch === 'function') {
    fetchImported = globalThis.fetch;
  } else {
    const nf = require('node-fetch');
    fetchImported = nf.default || nf;
    // attach to global so other libs can use fetch
    globalThis.fetch = fetchImported;
  }
} catch (e) {
  // If node-fetch isn't installed and global fetch is missing, requests to external APIs will fail.
  console.warn('Warning: fetch is not available. Install node-fetch or use Node 18+.');
}
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());

// Debug: log incoming requests to help tracing 404s
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.path);
  next();
});

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyCiH0F712lgYpZDL__IePbaD45n5DBqcYg';
// Model name is configurable via env; default to gemini-1.5 to reduce token usage
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5';

// Serve static assets from project root
const PUBLIC_DIR = path.resolve(__dirname);
app.use(express.static(PUBLIC_DIR, { index: false }));

// New backend endpoint for chatbot (Gemini)
app.post('/api/chatbot', async (req, res) => {
  const { prompt, base64Image } = req.body;
  const systemPrompt = `
    You are Rotana elearning AI, created by "Rotana NOB" (ណុប រតនា).
    LANGUAGE STYLE:
    - Use natural Khmer slang like a real person (human-like).
    - Use words like "ហ្នឹង", "អត់", "មែនតើ", "បាទបង", "ចា៎ប្អូន", "ម៉េចដែរ".
    - Address user as "ប្អូន" or "បង" depending on context.
    - Keep it friendly, encouraging, and NOT formal like a dictionary.
    - Be very helpful with education but talk like a cool older sibling or friend.
    - Website: https://rotana-elearningg.web.app
  `;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  const parts = [{ text: prompt }];
  if (base64Image) parts.push({ inlineData: { mimeType: "image/png", data: base64Image } });
  const payload = {
    contents: [{ parts: parts }],
    systemInstruction: { parts: [{ text: systemPrompt }] }
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "សុំទោស ប្រព័ន្ធរវល់បន្តិច!";
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: 'Gemini API error', details: err.message });
  }
});

// Simple health-check for quick verification
app.get('/__health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// POST proxy to Gemini (kept for compatibility)
app.post('/ask-gemini', async (req, res) => {
  const userMsg = req.body.message;
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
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
