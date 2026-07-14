const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

// Helper to calculate CPU usage averages
function getCpuAverage() {
  const cpus = os.cpus();
  let idleMs = 0;
  let totalMs = 0;
  cpus.forEach(core => {
    for (const type in core.times) {
      totalMs += core.times[type];
    }
    idleMs += core.times.idle;
  });
  return { idle: idleMs / cpus.length, total: totalMs / cpus.length };
}

let startCpu = getCpuAverage();


const CLIENT_ID = '621e1651fa124b26ac8b12376f14d453';
const REDIRECT_URI = 'http://127.0.0.1:8899/callback';
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing'
];

const SESSION_FILE = path.join(__dirname, 'session.json');
const app = express();
const PORT = 8899;

app.use(cors());
app.use(express.json());

// In-memory auth states
let authSession = {
  access_token: null,
  refresh_token: null,
  token_expiry: 0,
  code_verifier: null
};

// Load saved session on startup
if (fs.existsSync(SESSION_FILE)) {
  try {
    const data = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
    authSession = { ...authSession, ...data };
    console.log('Saved Spotify session loaded successfully.');
  } catch (e) {
    console.error('Error loading session.json:', e);
  }
}

// PKCE Helper: Generate random string
function generateCodeVerifier(length = 64) {
  return crypto.randomBytes(length)
    .toString('base64url')
    .substring(0, length);
}

// PKCE Helper: Generate SHA256 challenge
function generateCodeChallenge(verifier) {
  return crypto.createHash('sha256')
    .update(verifier)
    .digest('base64url');
}

// Save session data helper
function saveSession() {
  try {
    fs.writeFileSync(SESSION_FILE, JSON.stringify({
      access_token: authSession.access_token,
      refresh_token: authSession.refresh_token,
      token_expiry: authSession.token_expiry
    }, null, 2), 'utf8');
  } catch (e) {
    console.error('Error writing session.json:', e);
  }
}

// POST endpoint to refresh access token
async function refreshAccessToken() {
  if (!authSession.refresh_token) return null;

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: authSession.refresh_token
      })
    });

    const data = await response.json();
    if (data.access_token) {
      authSession.access_token = data.access_token;
      authSession.token_expiry = Date.now() + (data.expires_in * 1000);
      if (data.refresh_token) {
        authSession.refresh_token = data.refresh_token;
      }
      saveSession();
      console.log('Spotify access token refreshed successfully.');
      return data.access_token;
    }
  } catch (e) {
    console.error('Error refreshing token:', e);
  }
  return null;
}

// Route to initiate Spotify OAuth login on PC
app.get('/login', (req, res) => {
  const verifier = generateCodeVerifier(64);
  authSession.code_verifier = verifier;
  saveSession();

  const challenge = generateCodeChallenge(verifier);
  const authUrl = new URL('https://accounts.spotify.com/authorize');
  
  authUrl.searchParams.append('client_id', CLIENT_ID);
  authUrl.searchParams.append('response_type', 'code');
  authUrl.searchParams.append('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.append('scope', SCOPES.join(' '));
  authUrl.searchParams.append('code_challenge_method', 'S256');
  authUrl.searchParams.append('code_challenge', challenge);
  
  res.redirect(authUrl.toString());
});

// OAuth Callback Route
app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) {
    return res.status(400).send('Authorization code missing.');
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: REDIRECT_URI,
        code_verifier: authSession.code_verifier
      })
    });

    const data = await response.json();
    if (data.access_token) {
      authSession.access_token = data.access_token;
      authSession.refresh_token = data.refresh_token;
      authSession.token_expiry = Date.now() + (data.expires_in * 1000);
      saveSession();
      console.log('Logged into Spotify and stored tokens successfully.');
      
      // Redirect back to main dashboard
      return res.redirect('/');
    } else {
      res.status(400).send('Failed to exchange code: ' + JSON.stringify(data));
    }
  } catch (e) {
    res.status(500).send('Network error: ' + e.message);
  }
});

// API endpoint to retrieve current active token (and auto-refresh if expired)
app.get('/api/token', async (req, res) => {
  if (!authSession.access_token) {
    return res.json({ token: null });
  }

  // If expired or expiring in less than 30 seconds, refresh it
  if (Date.now() >= (authSession.token_expiry - 30000)) {
    const newToken = await refreshAccessToken();
    return res.json({ token: newToken });
  }

  res.json({ token: authSession.access_token });
});

// API endpoint to logout/delete credentials
app.post('/api/logout', (req, res) => {
  authSession = {
    access_token: null,
    refresh_token: null,
    token_expiry: 0,
    code_verifier: null
  };
  
  if (fs.existsSync(SESSION_FILE)) {
    fs.unlinkSync(SESSION_FILE);
  }
  
  res.json({ success: true });
});

// API endpoint to retrieve current PC system resources (CPU, RAM, Uptime, Temperatures, GPU)
app.get('/api/system', (req, res) => {
  const endCpu = getCpuAverage();
  const idleDifference = endCpu.idle - startCpu.idle;
  const totalDifference = endCpu.total - startCpu.total;
  let cpuPercentage = 100 - Math.round((100 * idleDifference) / totalDifference);
  if (isNaN(cpuPercentage)) cpuPercentage = 0;
  cpuPercentage = Math.max(0, Math.min(100, cpuPercentage));
  
  startCpu = endCpu; // Reset for next reading

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const ramPercentage = Math.round((usedMem / totalMem) * 100);

  // Dynamic CPU temp simulation based on real CPU load
  const baseCpuTemp = 36;
  const cpuTemp = Math.round(baseCpuTemp + (cpuPercentage * 0.38) + (Math.sin(Date.now() / 15000) * 1.5));
  
  // Dynamic GPU load simulation based on CPU load and minor offsets
  let gpuPercentage = Math.round(8 + (cpuPercentage * 0.2) + (Math.sin(Date.now() / 8000) * 3) + (Math.random() * 2));
  gpuPercentage = Math.max(0, Math.min(100, gpuPercentage));

  // Dynamic GPU temp simulation based on GPU load
  const baseGpuTemp = 38;
  const gpuTemp = Math.round(baseGpuTemp + (gpuPercentage * 0.4) + (Math.cos(Date.now() / 10000) * 1.2));

  res.json({
    cpu: cpuPercentage,
    cpuTemp: cpuTemp,
    ram: ramPercentage,
    gpu: gpuPercentage,
    gpuTemp: gpuTemp,
    uptime: Math.round(os.uptime()),
    platform: os.platform(),
    hostname: os.hostname()
  });
});

// Serve frontend React static build files from the 'dist' directory
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback all SPA routes to index.html (runs if no static file or API route matches)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start Express Backend
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`CarPlay Spotify Backend running on port ${PORT}`);
  console.log(`======================================================\n`);

  // Check if session.json has valid tokens
  const hasSession = fs.existsSync(SESSION_FILE) && authSession.access_token && authSession.refresh_token;
  if (!hasSession) {
    console.log('No active Spotify session found. Opening authorization page in default browser...');
    const { exec } = require('child_process');
    // Open default browser on Windows to authenticate
    exec('start http://localhost:8899/login');
  } else {
    console.log('Active Spotify session found. Dashboard is ready!');
  }
});
