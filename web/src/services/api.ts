import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) localStorage.removeItem('token')
    return Promise.reject(err)
  }
)

export interface User {
  id: number; email: string; name: string; role: string
}

export interface AuthResponse {
  user: User; token: string
}

export const auth = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post<AuthResponse>('/auth/register', data).then(r => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data).then(r => r.data),
  getProfile: () => api.get<User>('/auth/profile').then(r => r.data),
}

export const restaurants = {
  list: () => api.get<any[]>('/restaurants').then(r => r.data),
  getById: (id: number) => api.get<any>(`/restaurants/${id}`).then(r => r.data),
}

export const menu = {
  getByRestaurant: (restaurantId: number) =>
    api.get<any[]>(`/menu/restaurant/${restaurantId}`).then(r => r.data),
  getByCategory: (restaurantId: number, categoryId: number) =>
    api.get<any[]>(`/menu/restaurant/${restaurantId}/category/${categoryId}`).then(r => r.data),
}

export interface CreateOrderDto {
  userId: number
  restaurantId: number
  items: { menuItemId: string; name: string; quantity: number; price: number }[]
  deliveryAddress: { street: string; city: string; zip: string }
}

export const orders = {
  create: (data: CreateOrderDto) => api.post<any>('/orders', data).then(r => r.data),
  getById: (id: number) => api.get<any>(`/orders/${id}`).then(r => r.data),
  getByUser: (userId: number) => api.get<any[]>(`/orders/user/${userId}`).then(r => r.data),
}

export const payment = {
  process: (data: { orderId: number; amount: number; method: string }) =>
    api.post<any>('/payment/process', data).then(r => r.data),
  refund: (id: number) => api.post<any>(`/payment/${id}/refund`).then(r => r.data),
}

export const delivery = {
  assign: (orderId: number, data: any) =>
    api.post<any>(`/delivery/assign/${orderId}`, data).then(r => r.data),
  updateStatus: (id: number, status: string) =>
    api.patch<any>(`/delivery/${id}/status`, { status }).then(r => r.data),
  getByOrder: (orderId: number) =>
    api.get<any>(`/delivery/order/${orderId}`).then(r => r.data),
  getActive: () => api.get<any[]>('/delivery/active').then(r => r.data),
  registerDriver: (data: { userId: number; vehicleType: string; phone: string }) =>
    api.post<any>('/delivery/drivers', data).then(r => r.data),
  getAvailableDrivers: () =>
    api.get<any[]>('/delivery/drivers/available').then(r => r.data),
}

export const userProfile = {
  create: (userId: number, data: { phone?: string; dateOfBirth?: string }) =>
    api.post<any>(`/user/${userId}/profile`, data).then(r => r.data),
  get: (userId: number) => api.get<any>(`/user/${userId}/profile`).then(r => r.data),
}

export default api
