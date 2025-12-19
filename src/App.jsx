import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Trip from './pages/Trip'
import Profile from './pages/Profile'
import BottomNav from './components/BottomNav'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-root">
        <header className="app-header">
          <h1>SmartAQI Navigator — Prototype</h1>
          <p className="subtitle">
            AQI-aware route recommendation with eco incentives
          </p>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Trip />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </main>

        <BottomNav />
      </div>
    </BrowserRouter>
  )
}



