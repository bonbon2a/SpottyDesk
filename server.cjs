const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { exec } = require('child_process');

// Cache system hardware specifications
let systemSpecs = {
  cpuModel: 'Intel Core / AMD Ryzen',
  gpuModel: 'NVIDIA / AMD / Intel GPU',
  totalRamGb: Math.round(os.totalmem() / (1024 * 1024 * 1024))
};

// Cache C: drive disk storage specifications
let diskSpecs = { freeGb: 0, totalGb: 0, percentage: 0 };
function updateDiskSpecs() {
  const psScript = `
    $disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
    Write-Output "$($disk.FreeSpace),$($disk.Size)"
  `;
  const buffer = Buffer.from(psScript, 'utf16le');
  const base64 = buffer.toString('base64');
  exec(`powershell -NoProfile -EncodedCommand ${base64}`, (err, stdout) => {
    if (!err && stdout) {
      const parts = stdout.trim().split(',');
      if (parts.length === 2) {
        const free = parseInt(parts[0], 10);
        const size = parseInt(parts[1], 10);
        if (size > 0) {
          diskSpecs.freeGb = Math.round(free / (1024 * 1024 * 1024));
          diskSpecs.totalGb = Math.round(size / (1024 * 1024 * 1024));
          diskSpecs.percentage = Math.round(((size - free) / size) * 100);
        }
      }
    }
  });
}
updateDiskSpecs();
setInterval(updateDiskSpecs, 30000); // Poll disk usage every 30 seconds

// Query CPU Name asynchronously
exec('wmic cpu get Name', (err, stdout) => {
  if (!err && stdout) {
    const lines = stdout.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length > 1) {
      systemSpecs.cpuModel = lines[1];
    }
  }
});

// Query GPU Name asynchronously
exec('powershell -Command "Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name"', (err, stdout) => {
  if (!err && stdout) {
    const gpuName = stdout.trim().split('\n')[0]?.trim();
    if (gpuName) {
      systemSpecs.gpuModel = gpuName;
    }
  }
});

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
const SHORTCUTS_FILE = path.join(__dirname, 'shortcuts.json');
const NOTES_FILE = path.join(__dirname, 'notes.json');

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
    hostname: os.hostname(),
    cpuModel: systemSpecs.cpuModel,
    gpuModel: systemSpecs.gpuModel,
    totalRam: systemSpecs.totalRamGb,
    cores: os.cpus().length,
    arch: os.arch(),
    diskFree: diskSpecs.freeGb,
    diskTotal: diskSpecs.totalGb,
    diskPercentage: diskSpecs.percentage
  });
});

// GET Notes
app.get('/api/notes', (req, res) => {
  if (fs.existsSync(NOTES_FILE)) {
    try {
      const data = fs.readFileSync(NOTES_FILE, 'utf8');
      return res.json(JSON.parse(data));
    } catch (e) {
      console.error('Error reading notes:', e);
    }
  }
  res.json({ notes: '' });
});

// POST Notes
app.post('/api/notes', (req, res) => {
  try {
    fs.writeFileSync(NOTES_FILE, JSON.stringify(req.body, null, 2), 'utf8');
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET Stream Deck Shortcuts
app.get('/api/shortcuts', (req, res) => {
  if (fs.existsSync(SHORTCUTS_FILE)) {
    try {
      const data = fs.readFileSync(SHORTCUTS_FILE, 'utf8');
      return res.json(JSON.parse(data));
    } catch (e) {
      console.error('Error reading shortcuts:', e);
    }
  }
  res.json([]);
});

// POST Stream Deck Shortcuts
app.post('/api/shortcuts', (req, res) => {
  try {
    fs.writeFileSync(SHORTCUTS_FILE, JSON.stringify(req.body, null, 2), 'utf8');
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Trigger Stream Deck Shortcut
app.post('/api/shortcuts/trigger', (req, res) => {
  const { type, value } = req.body;
  if (!type || !value) {
    return res.status(400).json({ error: 'Missing type or value' });
  }

  if (type === 'media') {
    // Send virtual key code via PowerShell keybd_event API (using Base64 EncodedCommand to prevent escaping issues)
    const vkCode = parseInt(value, 10);
    if (isNaN(vkCode)) {
      return res.status(400).json({ error: 'Invalid virtual key code' });
    }
    
    const psScript = `
      Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, int dwExtraInfo);' -Name 'Keybd' -Namespace 'WinAPI' -PassThru | Out-Null
      [WinAPI.Keybd]::keybd_event(${vkCode}, 0, 0, 0)
      [WinAPI.Keybd]::keybd_event(${vkCode}, 0, 2, 0)
    `;
    const buffer = Buffer.from(psScript, 'utf16le');
    const base64 = buffer.toString('base64');
    
    exec(`powershell -NoProfile -EncodedCommand ${base64}`, (err) => {
      if (err) {
        console.error('Error sending media key:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true });
    });
  } else if (type === 'command') {
    // Execute local shell command
    exec(value, (err) => {
      if (err) {
        console.error('Error executing command:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true });
    });
  } else if (type === 'keypress') {
    // Simulate key combination via WScript.Shell SendKeys (using Base64 EncodedCommand to prevent escaping issues)
    const psScript = `$wsh = New-Object -ComObject WScript.Shell; $wsh.SendKeys('${value}')`;
    const buffer = Buffer.from(psScript, 'utf16le');
    const base64 = buffer.toString('base64');
    
    exec(`powershell -NoProfile -EncodedCommand ${base64}`, (err) => {
      if (err) {
        console.error('Error simulating keypress:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true });
    });
  } else if (type === 'url') {
    // Open URL in default browser
    exec(`start ${value}`, (err) => {
      if (err) {
        console.error('Error opening URL:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true });
    });
  } else {
    res.status(400).json({ error: 'Unsupported shortcut type' });
  }
});

// PC Power State Control
app.post('/api/system/power', (req, res) => {
  const { action } = req.body;
  if (!action) {
    return res.status(400).json({ error: 'Missing action' });
  }

  if (action === 'sleep') {
    exec('rundll32.exe powrprof.dll,SetSuspendState 0,1,0', (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  } else if (action === 'restart') {
    exec('shutdown /r /t 0', (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  } else if (action === 'shutdown') {
    exec('shutdown /s /t 0', (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  } else if (action === 'lock') {
    exec('rundll32.exe user32.dll,LockWorkStation', (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  } else {
    res.status(400).json({ error: 'Unsupported power action' });
  }
});


// Serve frontend React static build files from the 'dist' directory
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback all SPA routes to index.html (runs if no static file or API route matches)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start Express Backend
app.listen(PORT, '0.0.0.0', () => {
  const networkInterfaces = os.networkInterfaces();
  const localIPs = [];
  for (const interfaceName in networkInterfaces) {
    for (const net of networkInterfaces[interfaceName]) {
      if (net.family === 'IPv4' && !net.internal) {
        localIPs.push(net.address);
      }
    }
  }

  console.log(`\n======================================================`);
  console.log(`🚀 SpottyDesk Backend running on port ${PORT}`);
  console.log(`======================================================`);
  console.log(`Local Access:  http://localhost:${PORT}`);
  localIPs.forEach(ip => {
    console.log(`Wi-Fi Access:   http://${ip}:${PORT}`);
  });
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
