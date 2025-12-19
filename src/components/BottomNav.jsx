// src/components/BottomNav.jsx
import { Link, useLocation } from 'react-router-dom'

export default function BottomNav() {
    const location = useLocation()

    return (
        <div className="bottom-nav">
            <Link
                to="/"
                className={location.pathname === '/' ? 'nav-item active' : 'nav-item'}
            >
                🚗<span>Trip</span>
            </Link>

            <Link
                to="/profile"
                className={location.pathname === '/profile' ? 'nav-item active' : 'nav-item'}
            >
                👤<span>Profile</span>
            </Link>
        </div>
    )
}
