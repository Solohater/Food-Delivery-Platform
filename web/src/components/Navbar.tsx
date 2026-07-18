import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="text-xl font-bold text-primary-600">FoodDash</Link>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link to="/restaurants" className="text-gray-600 hover:text-primary-600">Restaurants</Link>
                <Link to="/orders" className="text-gray-600 hover:text-primary-600">Orders</Link>
                {user.role === 'driver' && (
                  <Link to="/deliveries" className="text-gray-600 hover:text-primary-600">Deliveries</Link>
                )}
                <span className="text-sm text-gray-400">{user.name}</span>
                <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-700">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-primary-600">Login</Link>
                <Link to="/register" className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
