// www/data/loader.js
// Utility module to load static JSON datasets and provide proximity search.

/** Load a JSON file relative to the www directory. */
async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load ${path}`);
  return await response.json();
}

export async function getHospitals() {
  return loadJSON('./data/hospitals.json');
}

export async function getPoliceStations() {
  return loadJSON('./data/police.json');
}

export async function getTraumaCenters() {
  return loadJSON('./data/trauma_centres.json');
}

// Haversine distance (km) between two lat/lng points.
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Find nearby hospitals within maxKm (default 30km). Returns sorted by distance. */
export async function findNearbyHospitals(lat, lng, maxKm = 30) {
  const hospitals = await getHospitals();
  return hospitals
    .map(h => ({ ...h, distanceKm: +(haversine(lat, lng, h.lat, h.lng)).toFixed(2) }))
    .filter(h => h.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Find nearby police stations within maxKm (default 30km). */
export async function findNearbyPoliceStations(lat, lng, maxKm = 30) {
  const stations = await getPoliceStations();
  return stations
    .map(p => ({ ...p, distanceKm: +(haversine(lat, lng, p.lat, p.lng)).toFixed(2) }))
    .filter(p => p.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Find nearby trauma centres (subset of hospitals) within maxKm. */
export async function findNearbyTraumaCenters(lat, lng, maxKm = 30) {
  const centers = await getTraumaCenters();
  return centers
    .map(t => ({ ...t, distanceKm: +(haversine(lat, lng, t.lat, t.lng)).toFixed(2) }))
    .filter(t => t.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
