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
