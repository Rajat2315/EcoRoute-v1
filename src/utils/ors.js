// src/utils/ors.js
const ORS_KEY = import.meta.env.VITE_ORS_API_KEY
const ORS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson'

export async function getRoute(origin, destination, via = null) {
  try {
    const coords = via ? [origin, via, destination] : [origin, destination]
    const body = { coordinates: coords }
    const res = await fetch(ORS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': ORS_KEY
      },
      body: JSON.stringify(body)
    })
    if (!res.ok) {
      console.error('ORS error', res.status, await res.text())
      return null
    }
    const j = await res.json()
    const feat = j.features && j.features[0]
    if (!feat || !feat.geometry || !feat.geometry.coordinates) return null
    const distance = feat.properties?.summary?.distance || 0
    const duration = feat.properties?.summary?.duration || 0
    const geometry = feat.geometry
    return { distance, duration, geometry }
  } catch (err) {
    console.error('getRoute error', err)
    return null
  }
}
