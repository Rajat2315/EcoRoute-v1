export async function geocodeAddress(text) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&limit=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    const j = await res.json();
    if (!j || !j.length) return null;
    return { lat: parseFloat(j[0].lat), lon: parseFloat(j[0].lon), display_name: j[0].display_name };
  } catch (err) {
    console.error('geocode error', err);
    return null;
  }
}