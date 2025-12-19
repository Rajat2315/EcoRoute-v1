// src/utils/openaq.js
// Optimized PM2.5 fetch with Open-Meteo (primary), OpenAQ (fallback),
// plus aggressive in-memory caching for speed.

const PM25_CACHE = new Map()
// cache key granularity ~1–2 km (good tradeoff for AQI)
const CACHE_PRECISION = 2 // decimal places

function cacheKey(lat, lon) {
  return `${lat.toFixed(CACHE_PRECISION)},${lon.toFixed(CACHE_PRECISION)}`
}

/**
 * Primary source: Open-Meteo Air Quality API (modeled PM2.5, no API key)
 */
async function fetchOpenMeteoPM25(lat, lon) {
  try {
    const base = 'https://air-quality-api.open-meteo.com/v1/air-quality'
    const url = `${base}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&hourly=pm2_5&timezone=UTC`

    const res = await fetch(url)
    if (!res.ok) return null

    const j = await res.json()
    const vals = j?.hourly?.pm2_5
    if (!Array.isArray(vals) || vals.length === 0) return null

    // pick most recent non-null value
    for (let i = vals.length - 1; i >= 0; i--) {
      const v = vals[i]
      if (v !== null && v !== undefined) return v
    }
    return null
  } catch {
    return null
  }
}

/**
 * Secondary fallback: OpenAQ v2 (may be slow / rate-limited)
 */
async function fetchOpenAQPM25(lat, lon) {
  try {
    const radius = 50000
    const url = `https://api.openaq.org/v2/latest?coordinates=${lat},${lon}&radius=${radius}&parameter=pm25&limit=1&order_by=distance`
    const res = await fetch(url)
    if (!res.ok) return null

    const j = await res.json()
    const m = j?.results?.[0]?.measurements?.find(x => x.parameter === 'pm25')
    if (!m || m.value == null) return null
    return m.value
  } catch {
    return null
  }
}

/**
 * Public API — unchanged signature
 */
export async function fetchNearestPM25(lat, lon) {
  const key = cacheKey(lat, lon)

  // ✅ Cache hit (FAST PATH)
  if (PM25_CACHE.has(key)) {
    return PM25_CACHE.get(key)
  }

  // 1️⃣ Open-Meteo first
  let val = await fetchOpenMeteoPM25(lat, lon)

  // 2️⃣ Fallback to OpenAQ if needed
  if (val === null) {
    val = await fetchOpenAQPM25(lat, lon)
  }

  // Cache result (including null to avoid retry storms)
  PM25_CACHE.set(key, val)
  return val
}
