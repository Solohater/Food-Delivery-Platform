import { useState, useEffect } from 'react'
import { delivery } from '../services/api'

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = () => {
    setLoading(true)
    delivery.getActive().then(setDeliveries).catch(console.error).finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [])

  const updateStatus = async (id: number, status: string) => {
    try {
      await delivery.updateStatus(id, status)
      fetch()
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) return <div className="text-center py-8 text-gray-500">Loading deliveries...</div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Active Deliveries</h2>
      {deliveries.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No active deliveries.</p>
      ) : (
        <div className="space-y-4">
          {deliveries.map((d: any) => (
            <div key={d.id} className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold">Delivery #{d.id}</h3>
                  <p className="text-sm text-gray-500">Order #{d.orderId}</p>
                </div>
                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">{d.status}</span>
              </div>
              <div className="text-sm text-gray-600 space-y-1 mb-4">
                <p>Pickup: {d.pickupStreet}, {d.pickupCity}</p>
                <p>Delivery: {d.deliveryStreet}, {d.deliveryCity}</p>
              </div>
              <div className="flex gap-2">
                {d.status === 'assigned' && (
                  <button onClick={() => updateStatus(d.id, 'picked_up')} className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-yellow-600">Pick Up</button>
                )}
                {d.status === 'picked_up' && (
                  <button onClick={() => updateStatus(d.id, 'in_transit')} className="bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-600">In Transit</button>
                )}
                {d.status === 'in_transit' && (
                  <button onClick={() => updateStatus(d.id, 'delivered')} className="bg-green-500 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-600">Delivered</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
