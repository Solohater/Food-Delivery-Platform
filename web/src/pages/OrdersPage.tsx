import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { orders, delivery } from '../services/api'

export default function OrdersPage() {
  const { user } = useAuth()
  const [list, setList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    orders.getByUser(user.id).then(setList).catch(console.error).finally(() => setLoading(false))
  }, [user])

  const [deliveryInfo, setDeliveryInfo] = useState<Record<number, any>>({})

  useEffect(() => {
    list.forEach(o => {
      delivery.getByOrder(o.id).then(d => setDeliveryInfo(prev => ({ ...prev, [o.id]: d }))).catch(() => {})
    })
  }, [list])

  if (loading) return <div className="text-center py-8 text-gray-500">Loading orders...</div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">My Orders</h2>
      {list.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No orders yet.</p>
      ) : (
        <div className="space-y-4">
          {list.map((order: any) => (
            <div key={order.id} className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold">Order #{order.id}</h3>
                  <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                  order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>{order.status}</span>
              </div>
              <div className="space-y-1 text-sm text-gray-600 mb-3">
                {order.items?.map((item: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span>{item.name} x{item.quantity}</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-semibold border-t pt-2">
                <span>Total</span>
                <span>${order.totalAmount?.toFixed(2)}</span>
              </div>
              {deliveryInfo[order.id] && (
                <div className="mt-3 pt-3 border-t text-sm">
                  <p className="text-gray-500">Delivery: {deliveryInfo[order.id].status}</p>
                  {deliveryInfo[order.id].driver && (
                    <p className="text-gray-500">Driver: {deliveryInfo[order.id].driver.vehicleType}</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
