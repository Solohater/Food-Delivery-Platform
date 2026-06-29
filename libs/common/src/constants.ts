export const RABBITMQ_QUEUES = {
  ORDER_CREATED: 'order.created',
  PAYMENT_PROCESSED: 'payment.processed',
  DELIVERY_ASSIGNED: 'delivery.assigned',
  ORDER_DELIVERED: 'order.delivered',
} as const;

export const SERVICES = {
  AUTH: 'auth-service',
  USER: 'user-service',
  ORDER: 'order-service',
  NOTIFICATION: 'notification-service',
} as const;
