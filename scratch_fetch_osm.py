import urllib.request, json
import os

query = '[out:json];node["amenity"="hospital"](8.0, 68.0, 37.0, 97.0);out;'
url = 'https://overpass-api.de/api/interpreter'
req = urllib.request.Request(url, data=query.encode('utf-8'))

try:
    print("Fetching all hospitals in India from OSM...")
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        elements = data.get("elements", [])
        print(f'Found {len(elements)} hospitals.')
        
        # Save to json file for later use
        with open('osm_hospitals.json', 'w', encoding='utf-8') as f:
            json.dump(elements, f)
            print("Saved to osm_hospitals.json")
except Exception as e:
    print('Error:', e)
