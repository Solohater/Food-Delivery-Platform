import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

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

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>(getCart)
  const navigate = useNavigate()

  const updateQty = (id: string, delta: number) => {
    const updated = items.map(i => i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i).filter(i => i.quantity > 0)
    setItems(updated)
    setCart(updated)
  }

  const remove = (id: string) => {
    const updated = items.filter(i => i.id !== id)
    setItems(updated)
    setCart(updated)
  }

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)

  if (items.length === 0) return (
    <div className="text-center py-16">
      <p className="text-gray-500 text-lg mb-4">Your cart is empty</p>
      <Link to="/restaurants" className="text-primary-500 hover:underline">Browse restaurants</Link>
    </div>
  )

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Cart</h2>
      <div className="space-y-4">
        {items.map(item => (
          <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{item.name}</h4>
              <p className="text-sm text-gray-500">${item.price.toFixed(2)} each</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => updateQty(item.id, -1)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 font-semibold">-</button>
              <span className="font-semibold">{item.quantity}</span>
              <button onClick={() => updateQty(item.id, 1)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 font-semibold">+</button>
              <button onClick={() => remove(item.id)} className="text-red-500 text-sm ml-2 hover:underline">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 bg-white p-6 rounded-xl shadow-sm border">
        <div className="flex justify-between text-lg font-bold mb-4">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
        <button onClick={() => navigate('/checkout')} className="w-full bg-primary-500 text-white py-3 rounded-lg font-semibold hover:bg-primary-600">
          Proceed to Checkout
        </button>
      </div>
    </div>
  )
}
