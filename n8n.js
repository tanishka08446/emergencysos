const N8N_WEBHOOK_URL = "https://blizzard-alkaline-thaw.ngrok-free.dev/webhook-test/emergency-sos";

async function triggerEmergencyAlert(locationData, alertReason) {
    try {
        const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: 'CRITICAL',
                reason: alertReason,
                location: locationData
            }),
        });

        if (response.ok) {
            console.log('Alert routed to n8n successfully.');
        }
    } catch (error) {
        console.error('Network error sending alert:', error);
    }
}