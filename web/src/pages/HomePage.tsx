import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { user } = useAuth()

  return (
    <div className="text-center py-16">
      <h1 className="text-5xl font-bold text-gray-900 mb-4">Hungry? We've Got You</h1>
      <p className="text-xl text-gray-500 mb-8">Order from the best restaurants in town</p>
      {user ? (
        <Link to="/restaurants" className="bg-primary-500 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-600">
          Browse Restaurants
        </Link>
      ) : (
        <div className="flex gap-4 justify-center">
          <Link to="/login" className="bg-primary-500 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-600">
            Login
          </Link>
          <Link to="/register" className="bg-white text-primary-500 border-2 border-primary-500 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-50">
            Sign Up
          </Link>
        </div>
      )}
      <div className="mt-16 grid md:grid-cols-3 gap-8 text-left">
        {[{ title: 'Browse', desc: 'Explore restaurants and menus near you' }, { title: 'Order', desc: 'Easy checkout with multiple payment options' }, { title: 'Track', desc: 'Real-time delivery tracking to your door' }].map(({ title, desc }) => (
          <div key={title} className="bg-white p-6 rounded-xl shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-500">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
