// src/components/MapView.jsx
import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { geocodeAddress } from '../utils/geocode'
import { getRoute } from '../utils/ors'
import { sampleLine } from '../utils/sampling'
import { fetchNearestPM25 } from '../utils/openaq'

const DEFAULT_CENTER = [13.0827, 80.2707]
const ECO_REWARD_POINTS = 10

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Fetch PM2.5 values in parallel batches to avoid serial latency.
 */
async function fetchPM25Batched(samples, batchSize = 6) {
  const results = []
  for (let i = 0; i < samples.length; i += batchSize) {
    const batch = samples.slice(i, i + batchSize)
    const values = await Promise.all(
      batch.map(s => fetchNearestPM25(s[1], s[0]))
    )
    results.push(...values)
    await sleep(150) // small pause to avoid rate-limiting
  }
  return results
}

export default function MapView() {
  const mapRef = useRef(null)
  const mapContainerRef = useRef(null)

  const [mapReady, setMapReady] = useState(false)
  const [originText, setOriginText] = useState('')
  const [destText, setDestText] = useState('')
  const [originCoord, setOriginCoord] = useState(null)
  const [destCoord, setDestCoord] = useState(null)

  const [routes, setRoutes] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [collapsed, setCollapsed] = useState(false)

  const [ecoPoints, setEcoPoints] = useState(() => {
    const stored = localStorage.getItem('ecoPoints')
    return stored ? Number(stored) : 0
  })
  const [rewardClaimed, setRewardClaimed] = useState(false)

  // Initialize map
  useEffect(() => {
    if (!mapRef.current) {
      const m = L.map(mapContainerRef.current).setView(DEFAULT_CENTER, 12)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(m)
      mapRef.current = m
      setMapReady(true)
    }
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Draw routes
  useEffect(() => {
    if (!mapReady || !mapRef.current) return

    mapRef.current.eachLayer(layer => {
      if (!(layer instanceof L.TileLayer)) {
        mapRef.current.removeLayer(layer)
      }
    })

    if (originCoord) L.marker([originCoord.lat, originCoord.lon]).addTo(mapRef.current)
    if (destCoord) L.marker([destCoord.lat, destCoord.lon]).addTo(mapRef.current)

    const colors = ['#1f77b4', '#2ca02c']
    const bounds = []

    routes.forEach((r, i) => {
      if (!r) return
      const latlngs = r.geometry.coordinates.map(c => [c[1], c[0]])
      L.polyline(latlngs, { color: colors[i], weight: 5 }).addTo(mapRef.current)
      bounds.push(...latlngs)
    })

    if (bounds.length) {
      mapRef.current.fitBounds(bounds, { padding: [40, 40] })
    }
  }, [routes, mapReady])

  // Fix map resize after collapse
  useEffect(() => {
    const t = setTimeout(() => {
      try { mapRef.current?.invalidateSize() } catch { }
    }, 350)
    return () => clearTimeout(t)
  }, [collapsed])

  async function handleGeocodeAndRoute() {
    setMessage('')
    setRewardClaimed(false)

    if (!originText || !destText) {
      setMessage('Enter both origin and destination')
      return
    }

    setLoading(true)

    try {
      const o = await geocodeAddress(originText)
      const d = await geocodeAddress(destText)
      if (!o || !d) throw new Error('Geocoding failed')

      setOriginCoord(o)
      setDestCoord(d)

      const routeDefault = await getRoute([o.lon, o.lat], [d.lon, d.lat])
      const altWaypoint = [(o.lon + d.lon) / 2 + 0.01, (o.lat + d.lat) / 2 + 0.01]
      const routeAlt = await getRoute([o.lon, o.lat], [d.lon, d.lat], altWaypoint)

      const processed = []

      for (const r of [routeDefault, routeAlt]) {
        if (!r) {
          processed.push(null)
          continue
        }

        // 🔥 Adaptive sampling
        const distanceKm = r.distance / 1000
        const interval =
          distanceKm < 10 ? 500 :
            distanceKm < 30 ? 1000 :
              2000

        const samples = sampleLine(r.geometry.coordinates, interval)

        // 🔥 Parallel AQI fetch
        const pmValues = await fetchPM25Batched(samples)

        const valid = pmValues.filter(v => v !== null)
        const avg = valid.length
          ? valid.reduce((a, b) => a + b, 0) / valid.length
          : null

        processed.push({ ...r, avgPm25: avg })
      }

      setRoutes(processed)
      setMessage('Routes ready. Choose a route.')
      if (window.innerWidth <= 900) setCollapsed(true)

    } catch (err) {
      console.error(err)
      setMessage('Error during routing or AQI lookup.')
    }

    setLoading(false)
  }

  function handleRouteSelection(index) {
    if (rewardClaimed) {
      setMessage('Reward already claimed for this trip.')
      return
    }

    if (index === 0) {
      setMessage('Default route selected. No eco reward.')
      return
    }

    const chosen = routes[index]
    const defaultRoute = routes[0]

    if (!chosen || !defaultRoute || chosen.avgPm25 == null || defaultRoute.avgPm25 == null) {
      setMessage('Insufficient AQI data.')
      return
    }

    const isEco = chosen.avgPm25 <= defaultRoute.avgPm25

    if (isEco) {
      const updated = ecoPoints + ECO_REWARD_POINTS
      setEcoPoints(updated)
      localStorage.setItem('ecoPoints', updated)
      setRewardClaimed(true)
      setMessage(`🌱 Eco reward earned! +${ECO_REWARD_POINTS} points`)
    } else {
      setMessage('Selected route has higher pollution exposure.')
    }

    const history = JSON.parse(localStorage.getItem('tripHistory') || '[]')
    history.unshift({
      routeType: 'Cleaner alternative',
      avgPm25: chosen.avgPm25.toFixed(1),
      etaMin: (chosen.duration / 60).toFixed(0),
      ecoReward: isEco,
      timestamp: new Date().toISOString()
    })
    localStorage.setItem('tripHistory', JSON.stringify(history.slice(0, 10)))
  }

  function toggleCollapse() {
    setCollapsed(prev => !prev)
  }

  return (
    <div className="mobile-layout">
      <div className={`controls top-controls ${collapsed ? 'collapsed' : ''}`}>
        <div className="collapse-bar">
          <div className="collapse-left-label">Route summary</div>
          <button className="collapse-toggle" onClick={toggleCollapse}>
            {collapsed ? 'Show ▲' : 'Hide ▼'}
          </button>
        </div>

        <div style={{ fontWeight: 700, marginBottom: 8 }}>
          🌱 Eco Points: {ecoPoints}
        </div>

        <div className="inputs-area">
          <div className="input-row">
            <label>Origin</label>
            <input value={originText} onChange={e => setOriginText(e.target.value)} />
          </div>
          <div className="input-row">
            <label>Destination</label>
            <input value={destText} onChange={e => setDestText(e.target.value)} />
          </div>
          <button className="btn" onClick={handleGeocodeAndRoute} disabled={loading}>
            {loading ? 'Working...' : 'Compute Routes & AQI'}
          </button>
        </div>

        <div className="route-legend">
          {routes.map((r, i) => r && (
            <div className="route-card" key={i}>
              <div><strong>{i === 0 ? 'Default route' : 'Cleaner alternative'}</strong></div>
              <div className="small">ETA: {(r.duration / 60).toFixed(0)} min</div>
              <div className="small">Average PM2.5: {r.avgPm25 ? r.avgPm25.toFixed(1) : 'N/A'}</div>
              <button className="btn" onClick={() => handleRouteSelection(i)}>
                Choose this route
              </button>
            </div>
          ))}
        </div>

        <div className="small">{message}</div>
      </div>

      <div ref={mapContainerRef} className="map-area" />
    </div>
  )
}
