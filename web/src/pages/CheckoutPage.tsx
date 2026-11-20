import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { orders, payment } from '../services/api'

interface CartItem {
  id: string; menuItemId: number; name: string; price: number; quantity: number; restaurantId: number
}

function getCart(): CartItem[] {
  try { return JSON.parse(localStorage.getItem('cart') || '[]') } catch { return [] }
}

export default function CheckoutPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const items = getCart()
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const restaurantId = items[0]?.restaurantId

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const order = await orders.create({
        userId: user!.id,
        restaurantId,
        items: items.map(i => ({ menuItemId: String(i.menuItemId), name: i.name, quantity: i.quantity, price: i.price })),
        deliveryAddress: { street, city, zip },
      })

      await payment.process({ orderId: order.id, amount: total, method: 'card' })

      localStorage.removeItem('cart')
      navigate(`/orders`)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Checkout failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    navigate('/cart')
    return null
  }

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold mb-6">Checkout</h2>
      {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <div className="bg-white p-4 rounded-xl shadow-sm border mb-6">
        <h3 className="font-semibold mb-2">Order Summary</h3>
        {items.map(i => (
          <div key={i.id} className="flex justify-between text-sm py-1">
            <span>{i.name} x{i.quantity}</span>
            <span>${(i.price * i.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div className="border-t mt-2 pt-2 flex justify-between font-bold">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border space-y-4">
        <h3 className="font-semibold">Delivery Address</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Street</label>
          <input type="text" required value={street} onChange={e => setStreet(e.target.value)} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input type="text" required value={city} onChange={e => setCity(e.target.value)} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
          </div>
          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
            <input type="text" required value={zip} onChange={e => setZip(e.target.value)} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
          </div>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600">
          Payment will be processed with method: <strong>card</strong>
        </div>
        <button type="submit" disabled={submitting} className="w-full bg-primary-500 text-white py-3 rounded-lg font-semibold hover:bg-primary-600 disabled:opacity-50">
          {submitting ? 'Processing...' : `Pay $${total.toFixed(2)}`}
        </button>
      </form>
    </div>
  )
}
