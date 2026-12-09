// www/alert.js
// Unified alert wrapper to dispatch alerts to contacts, police, hospitals, etc.
// Exposes dispatchAlert(contactList, location, customMsg) which sends SMS via cordova-sms plugin (or fallback) and updates UI.

/**
 * Consolidate numbers and send a single SMS via the browser composer (PWA context).
 * Uses iOS semicolon separator or Android comma separator.
 */
function sendMultipleSmsBrowser(contacts, message) {
  if (!contacts || contacts.length === 0) return;
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const separator = isIos ? ';' : ',';
  const phoneList = contacts.map(c => c.phone.replace(/[\s()-]/g, '')).join(separator);
  
  const smsUrl = `sms:${phoneList}?body=${encodeURIComponent(message)}`;
  try {
    window.location.href = smsUrl;
  } catch (e) {
    console.error('Failed to trigger SMS URL:', e);
    window.open(smsUrl, '_blank');
  }
}

/**
 * Send a single SMS using Cordova plugin if available, otherwise fallback to UI intent.
 * @param {string} phone - Destination phone number.
 * @param {string} message - Message body.
 * @param {function(string)} callback - Called with status: 'success', 'simulated', or 'failed'.
 */
function sendSms(phone, message, callback) {
  const cleanPhone = phone.replace(/[\s()-]/g, '');
  
  const fallback = () => {
    const smsUrl = `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
    try {
      window.location.href = smsUrl;
    } catch (e) {
      window.open(smsUrl, '_blank');
    }
    callback('simulated');
  };

  // Priority 1: Cordova native SMS plugin (works silently in background)
  if (window.cordova && window.sms) {
    const options = { replaceLineBreaks: false, android: { intent: '' } }; // silent background send
    
    window.sms.hasPermission((hasPerm) => {
        if (hasPerm) {
            window.sms.send(cleanPhone, message, options, () => callback('success'), () => fallback());
        } else {
            window.sms.requestPermission(() => {
                window.sms.send(cleanPhone, message, options, () => callback('success'), () => fallback());
            }, () => {
                fallback();
            });
        }
    }, () => fallback());
    return;
  }

  // Web fallback: ask the server to send via Twilio using server-only credentials.
  const resolveApiUrl = (endpoint) => {
    if (window.getApiUrl) return window.getApiUrl(endpoint);
    const serverUrl = localStorage.getItem('aura_server_url') || '';
    if (serverUrl) return `${serverUrl.replace(/\/$/, '')}${endpoint}`;
    if (window.location.origin && !window.location.origin.startsWith('file://')) return endpoint;
    return `http://localhost:3000${endpoint}`;
  };

  fetch(resolveApiUrl('/api/send-sms'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: cleanPhone, message })
  })
  .then(res => res.json())
  .then(resData => {
    if (resData.success && resData.method !== 'simulation') callback('success');
    else fallback();
  })
  .catch(err => {
    console.warn('AURA SMS server dispatch failed, falling back to SMS composer:', err);
    fallback();
  });
}

/**
 * Dispatch alerts to a list of contacts and optionally nearby services.
 * Supports silent background sending in Cordova and a consolidated compose sheet fallback for browsers.
 * @param {Array<Object>} contactList - Array of {name, phone, relation} objects.
 * @param {Object} location - {lat, lng, locText, mapsUrl}.
 * @param {string} [customMsg] - Optional custom consolidated message.
 */
async function dispatchAlert(contactList, location, customMsg) {
  if (!contactList || contactList.length === 0) {
    return [];
  }

  // Build consolidator message
  const defaultBaseMsg = () => {
    return `🚨 EMERGENCY ALERT 🚨\n\nI am in immediate danger and need help!\nLocation: ${location.locText}\n${location.mapsUrl ? `Map: ${location.mapsUrl}` : ''}`;
  };

  const messageText = customMsg || defaultBaseMsg();
  const dispatches = [];

  for (const c of contactList) {
    const msg = customMsg || `🚨 EMERGENCY ALERT 🚨\n\nDear ${c.name || 'Emergency Contact'},\nI am in immediate danger and need help!\nLocation: ${location.locText}\n${location.mapsUrl ? `Map: ${location.mapsUrl}` : ''}`;
    await new Promise(resolve => sendSms(c.phone, msg, status => {
      dispatches.push({ name: c.name || c.phone, status });
      resolve();
    }));
  }

  // Return status summary for UI
  return dispatches;
}

// Expose functions globally for global script context compatibility
window.sendSms = sendSms;
window.sendMultipleSmsBrowser = sendMultipleSmsBrowser;
window.dispatchAlert = dispatchAlert;
