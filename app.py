import requests
import json
import os
from datetime import datetime

# Twilio WhatsApp credentials (set as environment variables)
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
WHATSAPP_TO_NUMBER = os.getenv("WHATSAPP_TO_NUMBER")  # e.g., "whatsapp:+1234567890"

# Your active n8n test URL via ngrok
N8N_WEBHOOK_URL = "https://blizzard-alkaline-thaw.ngrok-free.dev/webhook-test/emergency-sos"

def trigger_emergency_alert():
    # This structure exactly matches what your dynamic n8n message needs
    payload = {
        "name": "Tanishka",
        "reason": "CRASH / IMPACT",
        "time": datetime.now().strftime("%d %B %Y, %I:%M:%S %p"),
        "latitude": 12.965892, 
        "longitude": 77.715439,
        "nearest_hospitals": [
            "• Manipal Hospital, HAL Airport Road (36 beds, 7.4km) — Trauma Center",
            "• St. John's Medical College Hospital (64 beds, 11.2km) — Trauma Center"
        ],
        "nearest_police": [
            "• Whitefield Police Station (3.8km) +918028453853",
            "• Indiranagar Police Station (8.1km) +918025283333"
        ]
    }
    
    try:
        response = requests.post(N8N_WEBHOOK_URL, json=payload)
        if response.status_code == 200:
            print("Alert successfully sent to n8n backend via ngrok!")
            send_whatsapp_alert(payload)
        else:
            print(f"Failed to trigger backend. Status code: {response.status_code}")
    except Exception as e:
        print(f"Network connection error: {e}")

# Call this function where your sensor/impact logic gets tripped!
trigger_emergency_alert()

def send_whatsapp_alert(payload):
    """
    Send the emergency alert via WhatsApp using Twilio API.
    Expects the same payload dict as the n8n webhook.
    """
    if not all([TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, WHATSAPP_TO_NUMBER]):
        print("WhatsApp credentials not configured; skipping WhatsApp notification.")
        return

    message_body = (
        f"🚨 Emergency SOS 🚨\n"
        f"Name: {payload.get('name')}\n"
        f"Reason: {payload.get('reason')}\n"
        f"Time: {payload.get('time')}\n"
        f"Location: https://www.google.com/maps/search/?api=1&query={payload.get('latitude')},{payload.get('longitude')}\n"
        f"Hospitals:\n" + "\n".join(payload.get('nearest_hospitals', [])) + "\n"
        f"Police:\n" + "\n".join(payload.get('nearest_police', []))
    )

    url = f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json"
    data = {
        "From": "whatsapp:+14155238886",  # Twilio sandbox number
        "To": WHATSAPP_TO_NUMBER,
        "Body": message_body,
    }
    try:
        response = requests.post(url, data=data, auth=(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN))
        if response.status_code == 201:
            print("WhatsApp alert sent successfully.")
        else:
            print(f"Failed to send WhatsApp alert. Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        print(f"Error sending WhatsApp alert: {e}")

import time
import random

# ----- Monitoring logic (replace with real sensor integration) -----
THRESHOLD = 5  # Example threshold value

def get_sensor_value():
    """Placeholder for actual sensor reading. Returns a random int 0‑10."""
    return random.randint(0, 10)

def monitor_and_alert(poll_interval=5):
    """Continuously poll the sensor and trigger the alert when the threshold is met.
    In a real app replace the random generator with actual sensor data.
    """
    print("Starting monitoring loop…")
    while True:
        value = get_sensor_value()
        print(f"Sensor value: {value}")
        if value >= THRESHOLD:
            print(f"Threshold reached (value={value} >= {THRESHOLD}). Sending alert…")
            trigger_emergency_alert()
        time.sleep(poll_interval)

if __name__ == "__main__":
    # Start the monitoring loop; adjust poll_interval as needed.
    monitor_and_alert(poll_interval=10)