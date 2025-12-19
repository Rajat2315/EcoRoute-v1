// Simple polyline sampling without external libs
// coords: array of [lon,lat]

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000 // meters
  const toRad = v => v * Math.PI / 180
  const dLat = toRad(lat2-lat1)
  const dLon = toRad(lon2-lon1)
  const a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)*Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}

export function sampleLine(coords, spacingMeters=400) {
  // coords: [[lon,lat], ...]
  const samples = []
  for (let i=0;i<coords.length-1;i++) {
    const [lon1, lat1] = coords[i]
    const [lon2, lat2] = coords[i+1]
    const segLen = haversineDistance(lat1,lon1,lat2,lon2)
    if (segLen === 0) continue
    const steps = Math.max(1, Math.floor(segLen/spacingMeters))
    for (let s=0;s<steps;s++) {
      const t = s/steps
      const lat = lat1 + (lat2-lat1)*t
      const lon = lon1 + (lon2-lon1)*t
      samples.push([lon, lat])
    }
  }
  // include final coordinate
  const last = coords[coords.length-1]
  if (last) samples.push([last[0], last[1]])
  // deduplicate nearby samples (simple)
  const dedup = []
  let prev = null
  for (const s of samples) {
    if (!prev) { dedup.push(s); prev = s; continue }
    const d = haversineDistance(prev[1], prev[0], s[1], s[0])
    if (d > 20) { dedup.push(s); prev = s }
  }
  return dedup
}