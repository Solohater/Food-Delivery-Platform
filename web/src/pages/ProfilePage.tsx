import { useState, useEffect, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { userProfile, delivery } from '../services/api'

export default function ProfilePage() {
  const { user } = useAuth()
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [saved, setSaved] = useState(false)
  const [driverInfo, setDriverInfo] = useState<any>(null)

  useEffect(() => {
    if (!user) return
    userProfile.get(user.id).then(p => {
      if (p) { setPhone(p.phone || ''); setDateOfBirth(p.dateOfBirth || '') }
    }).catch(() => {})
    delivery.getAvailableDrivers().then(drivers => {
      const found = drivers.find((d: any) => d.userId === user.id)
      if (found) setDriverInfo(found)
    }).catch(() => {})
  }, [user])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await userProfile.create(user.id, { phone, dateOfBirth })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      console.error(err)
    }
  }

  if (!user) return null

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold mb-6">Profile</h2>

      <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
        <div className="space-y-2 text-sm">
          <p><span className="font-medium text-gray-500">Name:</span> {user.name}</p>
          <p><span className="font-medium text-gray-500">Email:</span> {user.email}</p>
          <p><span className="font-medium text-gray-500">Role:</span> {user.role}</p>
        </div>
        {driverInfo && (
          <div className="mt-3 pt-3 border-t text-sm">
            <p><span className="font-medium text-gray-500">Driver ID:</span> {driverInfo.id}</p>
            <p><span className="font-medium text-gray-500">Vehicle:</span> {driverInfo.vehicleType}</p>
            <p><span className="font-medium text-gray-500">Available:</span> {driverInfo.isAvailable ? 'Yes' : 'No'}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border space-y-4">
        <h3 className="font-semibold">Update Profile</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
          <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
        </div>
        <button type="submit" className="w-full bg-primary-500 text-white py-2 rounded-lg font-semibold hover:bg-primary-600">{saved ? 'Saved!' : 'Save'}</button>
      </form>
    </div>
  )
}
