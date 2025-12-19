// src/pages/Profile.jsx
import { useEffect, useState } from 'react'

export default function Profile() {
    const [ecoPoints, setEcoPoints] = useState(0)
    const [history, setHistory] = useState([])

    useEffect(() => {
        const pts = localStorage.getItem('ecoPoints')
        setEcoPoints(pts ? Number(pts) : 0)

        const hist = localStorage.getItem('tripHistory')
        setHistory(hist ? JSON.parse(hist) : [])
    }, [])

    function redeemPoints() {
        if (ecoPoints < 50) {
            alert('Minimum 50 eco points required for redemption')
            return
        }
        alert('Redeemed eco points for fuel discount (demo)')
        localStorage.setItem('ecoPoints', 0)
        setEcoPoints(0)
    }

    return (
        <div className="profile-page">
            <h2>👤 Profile</h2>

            <div className="profile-card">
                <h3>🌱 Eco Wallet</h3>
                <div className="eco-points">{ecoPoints} points</div>
                <button className="btn" onClick={redeemPoints}>
                    Redeem Eco Points
                </button>
            </div>

            <div className="profile-card">
                <h3>🧾 Trip History</h3>
                {history.length === 0 && <div className="small">No trips recorded yet.</div>}
                {history.map((t, i) => (
                    <div key={i} className="trip-item">
                        <div><strong>{t.route}</strong></div>
                        <div className="small">Avg PM2.5: {t.avgPm25}</div>
                        <div className="small">Eco Reward: {t.reward ? 'Yes' : 'No'}</div>
                    </div>
                ))}
            </div>

            <div className="profile-card">
                <h3>⚙️ Future Features</h3>
                <ul className="small">
                    <li>Carbon exposure score</li>
                    <li>Monthly pollution saved</li>
                    <li>Leaderboard</li>
                    <li>Smart city integration</li>
                </ul>
            </div>
        </div>
    )
}
