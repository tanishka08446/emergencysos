// Optional legacy integration entry point. The webhook URL and any webhook
// authorization are kept on the server, never embedded in this client file.
async function triggerEmergencyAlert(locationData, alertReason) {
    const endpoint = window.getApiUrl
        ? window.getApiUrl('/api/send-whatsapp')
        : '/api/send-whatsapp';
    const message = `🚨 ${alertReason || 'CRITICAL EMERGENCY'} 🚨\n\nLast known location: ${locationData?.mapsUrl || 'Unknown'}`;

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contacts: JSON.parse(localStorage.getItem('aura_contacts') || '[]'),
                message,
                location: locationData || {}
            }),
            keepalive: true
        });
        if (!response.ok) throw new Error(`Alert gateway returned ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Network error sending emergency alert:', error);
        return { success: false, error: 'Emergency alert could not reach the server' };
    }
}
