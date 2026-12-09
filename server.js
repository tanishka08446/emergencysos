// server.js
// Express server for the AURA Emergency SOS web app
try { require('dotenv').config(); } catch (e) { /* dotenv optional if env vars are set in OS/host */ }

const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const url = require('url');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing JSON bodies (increased limit to support base64 video uploads)
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// CORS headers so mobile APK (file:// / capacitor:// / localhost) can reach this server
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Serve static files from ./www if it exists, otherwise serve from project root
const staticDir = fs.existsSync(path.join(__dirname, 'www'))
  ? path.join(__dirname, 'www')
  : __dirname;
app.use(express.static(staticDir));

// Native HTTPS request helper
function makeRequest(targetUrl, options = {}) {
  return new Promise((resolve, reject) => {
    const parsedUrl = url.parse(targetUrl);
    const isHttps = parsedUrl.protocol === 'https:';
    const client = isHttps ? https : http;

    const reqOptions = {
      method: options.method || 'GET',
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.path,
      headers: options.headers || {}
    };

    const req = client.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

// ==================== ENVIRONMENT CREDENTIALS ====================
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER;
const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM; // e.g. 'whatsapp:+14155238886'

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID; // Comma-separated chat IDs supported

const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL; // Optional custom webhook / GREEN-API / n8n URL
const WHATSAPP_API_TOKEN = process.env.WHATSAPP_API_TOKEN;

// In-memory store for active devices (Dead-Man's Switch for sudden phone switch-off)
const activeDeviceHeartbeats = {};

// ==================== INTERNAL DISPATCH HELPERS ====================
async function sendTelegramText(token, chatId, message) {
  const activeToken = token || TELEGRAM_BOT_TOKEN;
  const targetChats = (chatId || TELEGRAM_CHAT_ID || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean);

  if (!activeToken || targetChats.length === 0) {
    return { success: false, error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID' };
  }

  const telegramUrl = `https://api.telegram.org/bot${activeToken}/sendMessage`;
  let anySuccess = false;
  let lastError = null;

  for (const id of targetChats) {
    try {
      const postData = JSON.stringify({ chat_id: id, text: message });
      const response = await makeRequest(telegramUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        },
        body: postData
      });
      const resData = JSON.parse(response.body);
      if (resData.ok) {
        anySuccess = true;
      } else {
        lastError = resData.description;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  return anySuccess ? { success: true } : { success: false, error: lastError || 'Telegram dispatch failed' };
}

async function sendWhatsAppAlert(contacts = [], message = '', location = {}) {
  // Option A: Custom WhatsApp Gateway / GREEN-API / n8n Webhook
  if (WHATSAPP_API_URL) {
    const postData = JSON.stringify({ contacts, message, location });
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    };
    if (WHATSAPP_API_TOKEN) {
      headers['Authorization'] = `Bearer ${WHATSAPP_API_TOKEN}`;
    }

    const response = await makeRequest(WHATSAPP_API_URL, {
      method: 'POST',
      headers,
      body: postData
    });

    return {
      success: response.statusCode >= 200 && response.statusCode < 300,
      method: 'webhook'
    };
  }

  // Option B: Twilio WhatsApp API (if TWILIO_WHATSAPP_FROM is configured)
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_WHATSAPP_FROM && contacts.length > 0) {
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
    const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');
    let sentCount = 0;

    for (const c of contacts) {
      if (!c.phone) continue;
      let cleanPhone = c.phone.replace(/[\s()-]/g, '');
      if (!cleanPhone.startsWith('+')) cleanPhone = `+91${cleanPhone}`;

      const postData = `To=${encodeURIComponent(`whatsapp:${cleanPhone}`)}&From=${encodeURIComponent(TWILIO_WHATSAPP_FROM)}&Body=${encodeURIComponent(message)}`;
      try {
        const response = await makeRequest(twilioUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(postData)
          },
          body: postData
        });
        if (response.statusCode >= 200 && response.statusCode < 300) sentCount++;
      } catch (err) {
        console.error(`❌ Twilio WhatsApp error for ${cleanPhone}:`, err.message);
      }
    }

    return { success: sentCount > 0, method: 'twilio_whatsapp', sentCount };
  }

  return {
    success: false,
    error: 'WhatsApp gateway not configured. Set WHATSAPP_API_URL or TWILIO_WHATSAPP_FROM in .env'
  };
}

// ==================== API ROUTES ====================

// API Route: Send SMS alert to a contact
app.post('/api/send-sms', async (req, res) => {
  const { phone, message, credentials } = req.body;

  if (!phone || !message) {
    return res.status(400).json({ success: false, error: 'Missing phone number or message content' });
  }

  console.log(`\n🚨 [SMS GATEWAY DISPATCH] Target: ${phone}`);

  const activeSid = credentials?.sid || TWILIO_ACCOUNT_SID;
  const activeToken = credentials?.token || TWILIO_AUTH_TOKEN;
  const activeFrom = credentials?.from || TWILIO_FROM_NUMBER;

  if (activeSid && activeToken && activeFrom) {
    try {
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${activeSid}/Messages.json`;
      const auth = Buffer.from(`${activeSid}:${activeToken}`).toString('base64');
      const postData = `To=${encodeURIComponent(phone)}&From=${encodeURIComponent(activeFrom)}&Body=${encodeURIComponent(message)}`;

      const response = await makeRequest(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postData)
        },
        body: postData
      });

      const resBody = JSON.parse(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        console.log(`✅ Background SMS dispatched via Twilio! SID: ${resBody.sid}`);
        return res.json({ success: true, method: 'twilio', sid: resBody.sid });
      } else {
        console.error(`❌ Twilio SMS failed: ${resBody.message || response.body}`);
        return res.status(response.statusCode).json({ success: false, error: 'Twilio SMS dispatch failed', details: resBody.message });
      }
    } catch (err) {
      console.error(`❌ Twilio SMS error: ${err.message}`);
      return res.status(500).json({ success: false, error: 'Twilio SMS dispatch failed', details: err.message });
    }
  } else {
    console.log(`ℹ️ [SIMULATED SMS] Twilio keys not configured on server.`);
    return res.json({
      success: true,
      method: 'simulation',
      note: 'SMS simulation successful. Configure Twilio keys in .env or Settings for live server SMS.'
    });
  }
});

// API Route: Dispatch WhatsApp alerts to user-provided mobile numbers
app.post('/api/send-whatsapp', async (req, res) => {
  const { contacts = [], message, location } = req.body;

  if (!message) {
    return res.status(400).json({ success: false, error: 'Missing message content' });
  }

  console.log(`\n🚨 [WHATSAPP GATEWAY DISPATCH] Sending to ${contacts.length} contact(s)...`);

  try {
    const result = await sendWhatsAppAlert(contacts, message, location);
    if (result.success) {
      console.log(`✅ WhatsApp alert dispatched (${result.method}) ✓`);
      return res.json(result);
    } else {
      console.warn(`⚠️ WhatsApp dispatch skipped/failed: ${result.error}`);
      return res.status(200).json(result);
    }
  } catch (err) {
    console.error(`❌ WhatsApp dispatch error: ${err.message}`);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// API Route: Dispatch rich alerts to Discord Webhook
app.post('/api/send-discord', async (req, res) => {
  const { webhookUrl, message, category, location, mapsUrl, userName, medicalInfo } = req.body;

  if (!webhookUrl || !message) {
    return res.status(400).json({ success: false, error: 'Missing webhookUrl or message content' });
  }

  console.log(`\n🚨 [DISCORD WEBHOOK DISPATCH] Sending embed alert...`);

  const embedPayload = {
    content: `**🚨 URGENT EMERGENCY DISPATCH:**\n${message}`,
    embeds: [
      {
        title: "🚨 AURA EMERGENCY SOS SIGNAL 🚨",
        description: `**${userName || 'An individual'} is in immediate danger!**`,
        color: 16723029,
        fields: [
          { name: "⚠️ Threat Category", value: category || "Loud Impact / Scream", inline: true },
          { name: "📍 GPS Coordinates", value: location || "Unknown Location", inline: true }
        ],
        timestamp: new Date().toISOString(),
        footer: { text: "AURA passive sound-detection system" }
      }
    ]
  };

  if (mapsUrl) {
    embedPayload.embeds[0].fields.push({
      name: "🗺️ Google Maps Location",
      value: `[View Live Map Location ↗](${mapsUrl})`,
      inline: false
    });
  }

  if (medicalInfo) {
    embedPayload.embeds[0].fields.push({
      name: "🏥 Critical Medical Record",
      value: `\`\`\`${medicalInfo}\`\`\``,
      inline: false
    });
  }

  try {
    const postData = JSON.stringify(embedPayload);
    const response = await makeRequest(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      body: postData
    });

    if (response.statusCode >= 200 && response.statusCode < 300) {
      console.log(`✅ Rich Discord alert successfully pushed ✓`);
      return res.json({ success: true });
    } else {
      console.error(`❌ Discord API returned failure ${response.statusCode}: ${response.body}`);
      return res.status(response.statusCode).json({ success: false, error: response.body });
    }
  } catch (err) {
    console.error(`❌ Discord request failed: ${err.message}`);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// API Route: Dispatch direct alerts to Telegram Bot (falls back to .env TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID)
app.post('/api/send-telegram', async (req, res) => {
  const { token, chatId, message, video, videoName } = req.body;

  const activeToken = token || TELEGRAM_BOT_TOKEN;
  const activeChatId = chatId || (TELEGRAM_CHAT_ID ? TELEGRAM_CHAT_ID.split(',')[0].trim() : '');

  if (!activeToken || !activeChatId) {
    return res.status(400).json({ success: false, error: 'Missing Telegram bot token or chatId (set in .env or Settings)' });
  }

  if (video) {
    console.log(`\n🚨 [TELEGRAM BOT DISPATCH] Uploading video evidence to Chat ID: ${activeChatId}...`);
    const telegramUrl = `https://api.telegram.org/bot${activeToken}/sendVideo`;

    try {
      const boundary = '----AuraBoundary' + Math.random().toString(36).substring(2);
      const parts = [];

      parts.push(
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="chat_id"\r\n\r\n` +
        `${activeChatId}\r\n`
      );

      if (message) {
        parts.push(
          `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="caption"\r\n\r\n` +
          `${message}\r\n`
        );
      }

      const buffer = Buffer.from(video, 'base64');
      parts.push(
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="video"; filename="${videoName || 'evidence.webm'}"\r\n` +
        `Content-Type: video/webm\r\n\r\n`
      );

      const payloadBuffer = Buffer.concat([
        Buffer.from(parts.join('')),
        buffer,
        Buffer.from(`\r\n--${boundary}--\r\n`)
      ]);

      const response = await makeRequest(telegramUrl, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': payloadBuffer.length
        },
        body: payloadBuffer
      });

      const resData = JSON.parse(response.body);
      if (resData.ok) {
        console.log(`✅ Telegram video evidence successfully pushed ✓`);
        return res.json({ success: true });
      } else {
        console.error(`❌ Telegram sendVideo failed:`, resData.description);
        return res.status(400).json({ success: false, error: resData.description });
      }
    } catch (err) {
      console.error(`❌ Telegram sendVideo error: ${err.message}`);
      return res.status(500).json({ success: false, error: err.message });
    }
  } else {
    if (!message) {
      return res.status(400).json({ success: false, error: 'Missing message content' });
    }
    console.log(`\n🚨 [TELEGRAM BOT DISPATCH] Sending chat alert to Chat ID: ${chatId || TELEGRAM_CHAT_ID}...`);
    const result = await sendTelegramText(activeToken, chatId || TELEGRAM_CHAT_ID, message);
    if (result.success) {
      console.log(`✅ Telegram alert successfully pushed ✓`);
      return res.json({ success: true });
    } else {
      console.error(`❌ Telegram dispatch failed:`, result.error);
      return res.status(400).json(result);
    }
  }
});

// API Route: Live Location Heartbeat (updates last known coordinates every 30s)
app.post('/api/location-heartbeat', (req, res) => {
  const { userName = 'AURA User', lat, lng, mapsUrl, timestamp, contacts = [] } = req.body;
  if (!lat || !lng) {
    return res.status(400).json({ ok: false, error: 'Missing coordinates' });
  }

  activeDeviceHeartbeats[userName] = {
    lat,
    lng,
    mapsUrl: mapsUrl || `https://www.google.com/maps?q=${lat},${lng}`,
    timestamp: timestamp || new Date().toISOString(),
    contacts,
    lastSeen: Date.now(),
    alerted: false
  };

  res.json({ ok: true });
});

// API Route: Immediate Shutdown Flush (triggered when device powers off or page unloads)
app.post('/api/shutdown-sos', async (req, res) => {
  const { userName = 'AURA User', lat, lng, mapsUrl, timestamp, contacts = [], telegramChat, medicalInfo } = req.body;
  const resolvedMap = mapsUrl || (lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : 'Unknown');

  // Mark device as cleanly handled so Dead-Man's Switch doesn't double-fire
  if (activeDeviceHeartbeats[userName]) {
    activeDeviceHeartbeats[userName].alerted = true;
  }

  const alertMsg =
    `🚨 DEVICE SWITCH-OFF ALERT 🚨\n\n` +
    `${userName}'s phone is switching off or losing power!\n` +
    `Time: ${timestamp || new Date().toLocaleString('en-IN')}\n` +
    `📍 Last Known Location: ${resolvedMap}\n` +
    (medicalInfo ? `🏥 Medical Info: ${medicalInfo}\n` : '');

  console.log(`\n🚨 [SHUTDOWN SOS] Device switch-off detected for ${userName}. Dispatching last location...`);

  await Promise.allSettled([
    sendTelegramText(TELEGRAM_BOT_TOKEN, telegramChat || TELEGRAM_CHAT_ID, alertMsg),
    sendWhatsAppAlert(contacts, alertMsg, { lat, lng, mapsUrl: resolvedMap })
  ]);

  res.json({ success: true });
});

// Dead-Man's Switch: Automatically sends last known location if an active phone goes offline > 90s
setInterval(async () => {
  const now = Date.now();
  for (const [user, info] of Object.entries(activeDeviceHeartbeats)) {
    if (!info.alerted && (now - info.lastSeen) > 90000) {
      info.alerted = true;
      const alertMsg =
        `🚨 CONNECTION LOST / POSSIBLE PHONE SWITCH-OFF 🚨\n\n` +
        `${user}'s device unexpectedly went offline.\n` +
        `Last Seen: ${info.timestamp}\n` +
        `📍 Last Known Location: ${info.mapsUrl}`;

      console.log(`\n🚨 [DEAD-MAN'S SWITCH] ${user} offline > 90s — broadcasting last location!`);
      await Promise.allSettled([
        sendTelegramText(TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, alertMsg),
        sendWhatsAppAlert(info.contacts, alertMsg, { lat: info.lat, lng: info.lng, mapsUrl: info.mapsUrl })
      ]);
    }
  }
}, 30000);

// Fallback for any client route to serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

// HTTPS local development setup
const sslKeyPath = path.join(__dirname, 'key.pem');
const sslCertPath = path.join(__dirname, 'cert.pem');

let server;
let protocol = 'http';

if (fs.existsSync(sslKeyPath) && fs.existsSync(sslCertPath)) {
  try {
    const options = {
      key: fs.readFileSync(sslKeyPath),
      cert: fs.readFileSync(sslCertPath),
    };
    server = https.createServer(options, app);
    protocol = 'https';
    console.log('🔒 SSL Certificates detected. Running in secure context (HTTPS).');
  } catch (err) {
    console.error('❌ Failed to initialize HTTPS server, falling back to HTTP:', err);
    server = http.createServer(app);
  }
} else {
  server = http.createServer(app);
}

server.listen(PORT, () => {
  console.log(`🚀 AURA Emergency SOS server running at ${protocol}://localhost:${PORT}`);
  console.log(`📂 Serving static files from: ${staticDir}`);
});
