// server.js
// Express server for the AURA Emergency SOS web app
const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing JSON bodies (increased limit to support base64 video uploads)
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Serve static files from the www directory (index.html, css, js, etc.)
app.use(express.static(path.join(__dirname, 'www')));

// Native HTTPS request helper to avoid any external dependencies like fetch or twilio package
const url = require('url');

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

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER;

// API Route: Send SMS alert to a contact (supports server environment keys OR dynamic client-side settings credentials)
app.post('/api/send-sms', async (req, res) => {
  const { phone, message, credentials } = req.body;

  if (!phone || !message) {
    return res.status(400).json({ success: false, error: 'Missing phone number or message content' });
  }

  // Staggered console trace
  console.log(`\n🚨 [SMS GATEWAY DISPATCH] Target: ${phone}`);
  console.log(`----------------------------------------`);
  console.log(message);
  console.log(`----------------------------------------`);

  // Check if client-side dynamic credentials are provided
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
        console.log(`✅ Background SMS successfully dispatched via Twilio REST API! SID: ${resBody.sid}`);
        return res.json({ success: true, method: 'twilio', sid: resBody.sid });
      } else {
        console.error(`❌ Background Twilio SMS dispatch failed: ${resBody.message || response.body}`);
        return res.status(response.statusCode).json({ success: false, error: 'Twilio SMS dispatch failed', details: resBody.message });
      }
    } catch (err) {
      console.error(`❌ Background Twilio SMS dispatch failed: ${err.message}`);
      return res.status(500).json({ success: false, error: 'Twilio SMS dispatch failed', details: err.message });
    }
  } else {
    console.log(`ℹ️ [SIMULATED SMS] Staged simulation completed safely. Twilio keys are not configured.`);
    return res.json({ 
      success: true, 
      method: 'simulation', 
      note: 'SMS simulation successful. Configure your Twilio keys in Settings for automatic live SMS delivery.' 
    });
  }
});

// API Route: Dispatch rich alerts to Discord Webhook
app.post('/api/send-discord', async (req, res) => {
  const { webhookUrl, message, category, location, mapsUrl, userName, medicalInfo } = req.body;

  if (!webhookUrl || !message) {
    return res.status(400).json({ success: false, error: 'Missing webhookUrl or message content' });
  }

  console.log(`\n🚨 [DISCORD WEBHOOK DISPATCH] Sending embed alert...`);

  // Build a beautiful rich embed payload for Discord
  const embedPayload = {
    embeds: [
      {
        title: "🚨 AURA EMERGENCY SOS SIGNAL 🚨",
        description: `**${userName || 'An individual'} is in immediate danger!**`,
        color: 16723029, // #ff2d55 in decimal
        fields: [
          { name: "⚠️ Threat Category", value: category || "Loud Impact / Scream", inline: true },
          { name: "📍 GPS Coordinates", value: location || "Unknown Location", inline: true }
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: "AURA passive sound-detection system"
        }
      }
    ]
  };

  // Add Google Maps link if coordinates exist
  if (mapsUrl) {
    embedPayload.embeds[0].fields.push({
      name: "🗺️ Google Maps Location",
      value: `[View Live Map Location ↗](${mapsUrl})`,
      inline: false
    });
  }

  // Add Medical Records if set
  if (medicalInfo) {
    embedPayload.embeds[0].fields.push({
      name: "🏥 Critical Medical Record",
      value: `\`\`\`${medicalInfo}\`\`\``,
      inline: false
    });
  }

  // Also include the consolidated full message as fallback
  embedPayload.content = `**🚨 URGENT EMERGENCY DISPATCH:**\n${message}`;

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
      console.error(`❌ Discord API returned failure code ${response.statusCode}: ${response.body}`);
      return res.status(response.statusCode).json({ success: false, error: response.body });
    }
  } catch (err) {
    console.error(`❌ Discord request failed: ${err.message}`);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// API Route: Dispatch direct alerts to Telegram Bot
app.post('/api/send-telegram', async (req, res) => {
  const { token, chatId, message, video, videoName } = req.body;

  if (!token || !chatId) {
    return res.status(400).json({ success: false, error: 'Missing token or chatId' });
  }

  if (video) {
    console.log(`\n🚨 [TELEGRAM BOT DISPATCH] Uploading video evidence to Chat ID: ${chatId}...`);
    const telegramUrl = `https://api.telegram.org/bot${token}/sendVideo`;

    try {
      const boundary = '----AuraBoundary' + Math.random().toString(36).substring(2);
      const parts = [];

      parts.push(
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="chat_id"\r\n\r\n` +
        `${chatId}\r\n`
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
        console.error(`❌ Telegram API returned failure for sendVideo:`, resData.description);
        return res.status(400).json({ success: false, error: resData.description });
      }
    } catch (err) {
      console.error(`❌ Telegram sendVideo request failed: ${err.message}`);
      return res.status(500).json({ success: false, error: err.message });
    }
  } else {
    if (!message) {
      return res.status(400).json({ success: false, error: 'Missing message content' });
    }
    console.log(`\n🚨 [TELEGRAM BOT DISPATCH] Sending chat alert to Chat ID: ${chatId}...`);
    const telegramUrl = `https://api.telegram.org/bot${token}/sendMessage`;

    try {
      const postData = JSON.stringify({
        chat_id: chatId,
        text: message
      });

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
        console.log(`✅ Telegram alert successfully pushed ✓`);
        return res.json({ success: true });
      } else {
        console.error(`❌ Telegram API returned failure:`, resData.description);
        return res.status(400).json({ success: false, error: resData.description });
      }
    } catch (err) {
      console.error(`❌ Telegram request failed: ${err.message}`);
      return res.status(500).json({ success: false, error: err.message });
    }
  }
});

// Fallback for any client route to serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'www', 'index.html'));
});

// HTTPS local development setup
// If key.pem and cert.pem are in the root directory, start as an HTTPS server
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
  console.log(`🚀 AURA Emergency SOS site running at ${protocol}://localhost:${PORT}`);
  console.log(`📱 To test on mobile over your local network:`);
  console.log(`   HTTP: http://<your-local-ip>:${PORT}`);
  console.log(`   (Or run 'npm run tunnel' to spin up a secure HTTPS tunnel instantly)`);
});

