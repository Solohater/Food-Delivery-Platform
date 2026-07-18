export interface User {
  id: number;
  email: string;
  name: string;
  role: 'customer' | 'driver' | 'admin';
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  id: number;
  userId: number;
  restaurantId: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';
  totalAmount: number;
  items: OrderItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: number;
  menuItemId: number;
  name: string;
  quantity: number;
  price: number;
}

export interface CreateOrderEvent {
  orderId: number;
  userId: number;
  totalAmount: number;
  timestamp: Date;
}

export interface Restaurant {
  id: number;
  name: string;
  description?: string;
  cuisineType: string;
  phone?: string;
  email?: string;
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  isActive: boolean;
  openingTime?: string;
  closingTime?: string;
  categories: Category[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  restaurantId: number;
  categoryId?: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  prepTime: number;
}

export interface Payment {
  id: number;
  orderId: number;
  userId: number;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentMethod: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Delivery {
  id: number;
  orderId: number;
  driverId?: number;
  status: 'assigned' | 'picked_up' | 'in_transit' | 'delivered';
  pickupStreet: string;
  pickupCity: string;
  deliveryStreet: string;
  deliveryCity: string;
  startedAt?: Date;
  completedAt?: Date;
  driver?: Driver;
  createdAt: Date;
}

export interface Driver {
  id: number;
  userId: number;
  isAvailable: boolean;
  currentLatitude?: number;
  currentLongitude?: number;
  vehicleType: string;
  phone?: string;
}

export interface PaymentProcessedEvent {
  paymentId: number;
  orderId: number;
  userId: number;
  amount: number;
  status: string;
  timestamp: Date;
}

export interface DeliveryAssignedEvent {
  deliveryId: number;
  orderId: number;
  driverId: number;
  timestamp: Date;
}

export interface OrderDeliveredEvent {
  deliveryId: number;
  orderId: number;
  timestamp: Date;
}
