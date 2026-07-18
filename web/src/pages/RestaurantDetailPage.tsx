import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { restaurants, menu } from '../services/api'

interface CartItem {
  id: string
  menuItemId: number
  name: string
  price: number
  quantity: number
  restaurantId: number
}

function getCart(): CartItem[] {
  try { return JSON.parse(localStorage.getItem('cart') || '[]') } catch { return [] }
}

function setCart(items: CartItem[]) {
  localStorage.setItem('cart', JSON.stringify(items))
}

export default function RestaurantDetailPage() {
  const { id } = useParams()
  const [restaurant, setRestaurant] = useState<any>(null)
  const [menuItems, setMenuItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [addedId, setAddedId] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    Promise.all([
      restaurants.getById(Number(id)),
      menu.getByRestaurant(Number(id)),
    ]).then(([r, m]) => {
      setRestaurant(r)
      setMenuItems(m)
    }).catch(console.error).finally(() => setLoading(false))
  }, [id])

  const addToCart = (item: any) => {
    const cart = getCart()
    const existing = cart.find(c => c.menuItemId === item.id)
    if (existing) {
      existing.quantity++
    } else {
      cart.push({ id: `${item.id}`, menuItemId: item.id, name: item.name, price: item.price, quantity: 1, restaurantId: Number(id) })
    }
    setCart(cart)
    setAddedId(`${item.id}`)
    setTimeout(() => setAddedId(null), 1000)
  }

  if (loading) return <div className="text-center py-8 text-gray-500">Loading...</div>
  if (!restaurant) return <div className="text-center py-8 text-gray-500">Restaurant not found</div>

  return (
    <div>
      <Link to="/restaurants" className="text-primary-500 hover:underline text-sm">&larr; Back to restaurants</Link>
      <div className="mt-4 mb-8">
        <h2 className="text-3xl font-bold">{restaurant.name}</h2>
        <p className="text-gray-500 mt-1">{restaurant.cuisine || restaurant.description}</p>
      </div>

      <div className="flex gap-4 mb-6">
        <Link to="/cart" className="bg-primary-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-600">
          View Cart ({getCart().reduce((s, i) => s + i.quantity, 0)})
        </Link>
      </div>

      {menuItems.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No menu items yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {menuItems.map((item: any) => (
            <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border flex justify-between items-center">
              <div>
                <h4 className="font-semibold">{item.name}</h4>
                <p className="text-sm text-gray-500">{item.description}</p>
                <p className="text-primary-600 font-semibold mt-1">${item.price.toFixed(2)}</p>
              </div>
              <button
                onClick={() => addToCart(item)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${addedId === `${item.id}` ? 'bg-green-500 text-white' : 'bg-primary-50 text-primary-600 hover:bg-primary-100'}`}
              >
                {addedId === `${item.id}` ? 'Added!' : 'Add'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
