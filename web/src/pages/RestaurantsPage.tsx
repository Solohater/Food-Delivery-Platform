import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { restaurants } from '../services/api'

export default function RestaurantsPage() {
  const [list, setList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    restaurants.list().then(setList).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-8 text-gray-500">Loading restaurants...</div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Restaurants</h2>
      {list.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No restaurants available yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {list.map((r: any) => (
            <Link key={r.id} to={`/restaurants/${r.id}`} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">{r.name}</h3>
              <p className="text-sm text-gray-500">{r.cuisine || r.description}</p>
              <div className="mt-3 flex items-center gap-2 text-sm text-gray-400">
                <span>{r.city || r.location}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
