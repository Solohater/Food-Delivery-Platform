export const RABBITMQ_QUEUES = {
  ORDER_CREATED: 'order.created',
  PAYMENT_PROCESSED: 'payment.processed',
  PAYMENT_REFUNDED: 'payment.refunded',
  DELIVERY_ASSIGNED: 'delivery.assigned',
  ORDER_DELIVERED: 'order.delivered',
} as const;

export const SERVICES = {
  AUTH: 'auth-service',
  USER: 'user-service',
  ORDER: 'order-service',
  NOTIFICATION: 'notification-service',
  RESTAURANT: 'restaurant-service',
  MENU: 'menu-service',
  PAYMENT: 'payment-service',
  DELIVERY: 'delivery-service',
  GATEWAY: 'gateway-service',
} as const;

export const SERVICE_PORTS = {
  GATEWAY: 3000,
  AUTH: 3001,
  USER: 3002,
  ORDER: 3003,
  RESTAURANT: 3005,
  MENU: 3006,
  PAYMENT: 3007,
  DELIVERY: 3008,
} as const;

export const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
