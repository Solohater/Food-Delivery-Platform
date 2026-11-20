# API Reference — Food Delivery Platform

Base URL: `http://localhost:3000` (via API Gateway)

All requests and responses are JSON. Services with JWT auth require an `Authorization: Bearer <token>` header.

---

## Table of Contents

1. [Auth Service](#1-auth-service)
2. [User Service](#2-user-service)
3. [Restaurant Service](#3-restaurant-service)
4. [Menu Service](#4-menu-service)
5. [Order Service](#5-order-service)
6. [Payment Service](#6-payment-service)
7. [Delivery Service](#7-delivery-service)
8. [Error Codes](#8-error-codes)

---

## 1. Auth Service

### POST /auth/register

Create a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "customer"
}
```

`role` is optional. Valid values: `customer`, `driver`, `admin`. Defaults to `customer`.

**Response 201:**
```json
{
  "user": { "id": 1, "email": "user@example.com", "name": "John Doe", "role": "customer" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:** `409` if email exists, `400` if validation fails.

---

### POST /auth/login

Authenticate and receive a JWT token (expires in 24 hours).

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response 201:**
```json
{
  "user": { "id": 1, "email": "user@example.com", "name": "John Doe", "role": "customer" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:** `401` if credentials don't match.

---

### GET /auth/profile

Get the currently authenticated user's information.

**Headers:** `Authorization: Bearer <token>`

**Response 200:**
```json
{
  "id": 1, "email": "user@example.com", "name": "John Doe",
  "role": "customer", "createdAt": "...", "updatedAt": "..."
}
```

**Errors:** `401` if token is missing or invalid.

---

## 2. User Service

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /users/:userId/profile

Create a profile for the user. Auto-creates with default values.

**Response 201:**
```json
{
  "id": 1, "userId": 1, "phone": null, "avatarUrl": null,
  "isActive": true, "createdAt": "...", "updatedAt": "..."
}
```

---

### GET /users/:userId/profile

Get the user's profile (includes addresses). Uses Redis cache (TTL: 5 min).

**Response 200:**
```json
{
  "id": 1, "userId": 1, "phone": "+1234567890", "avatarUrl": null,
  "isActive": true, "addresses": [ ... ]
}
```

---

### PATCH /users/:userId/profile

Update profile fields. Send only the fields to change.

**Request:**
```json
{ "phone": "+1234567890", "avatarUrl": "https://example.com/avatar.jpg" }
```

**Response 200:** Updated profile object.

---

### POST /users/:userId/addresses

Add a delivery address.

**Request:**
```json
{
  "label": "Home",
  "street": "123 Main St",
  "city": "New York",
  "state": "NY",
  "zipCode": "10001",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "isDefault": true
}
```

`latitude`, `longitude`, and `isDefault` are optional.

**Response 201:** Full address object.

---

### GET /users/:userId/addresses

Get all saved addresses for a user.

**Response 200:** Array of address objects.

---

## 3. Restaurant Service

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /restaurants

Create a new restaurant.

**Request:**
```json
{
  "name": "Pizza Place",
  "cuisineType": "italian",
  "city": "New York",
  "openingTime": "09:00",
  "closingTime": "22:00"
}
```

Optional fields: `description`, `phone`, `email`, `street`, `state`, `zipCode`.
`cuisineType` options: `italian`, `chinese`, `mexican`, `japanese`, `american`, `indian`, `other`.

**Response 201:** Full restaurant object.

---

### GET /restaurants

List all restaurants. Optional query: `?cuisine=italian` to filter.

**Response 200:** Array of restaurants with their categories.

---

### GET /restaurants/:id

Get restaurant by ID.

**Response 200:** Full restaurant object with categories.

---

### PATCH /restaurants/:id

Update restaurant fields.

**Request:**
```json
{ "cuisineType": "american", "phone": "+1234567890" }
```

**Response 200:** Updated restaurant.

---

### DELETE /restaurants/:id

Delete a restaurant.

**Response 200:** Deleted restaurant object.

---

### POST /restaurants/:id/categories

Add a category to a restaurant.

**Request:**
```json
{ "name": "Pasta", "sortOrder": 1 }
```

`sortOrder` defaults to 0.

**Response 201:** Full category object.

---

### GET /restaurants/:id/categories

Get all categories for a restaurant (sorted by sortOrder).

**Response 200:** Array of category objects.

---

## 4. Menu Service (MongoDB)

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /menu

Create a menu item.

**Request:**
```json
{
  "restaurantId": 1,
  "name": "Pepperoni Pizza",
  "price": 12.99,
  "prepTime": 15,
  "categoryId": 1
}
```

Optional: `description`, `imageUrl`, `isAvailable`, `categoryId`.

**Response 201:** Menu item with MongoDB `_id`.

---

### GET /menu/restaurant/:restaurantId

List menu items for a restaurant.

**Response 200:** Array of menu items.

---

### GET /menu/restaurant/:restaurantId/category/:categoryId

List menu items filtered by category.

**Response 200:** Array of menu items.

---

### GET /menu/:id

Get a menu item by its MongoDB `_id`.

**Response 200:** Menu item object.

---

### PATCH /menu/:id

Update menu item fields.

**Request:**
```json
{ "price": 14.99, "isAvailable": false }
```

**Response 200:** Updated menu item.

---

### PATCH /menu/:id/toggle

Toggle the `isAvailable` flag.

**Response 200:** Menu item with toggled availability.

---

### DELETE /menu/:id

Delete a menu item.

**Response 200:** Deleted item (or 404 if not found).

---

## 5. Order Service

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /orders

Create a new order. Validates user exists via User Service. Emits `order.created` event.

**Request:**
```json
{
  "userId": 1,
  "restaurantId": 1,
  "items": [
    { "menuItemId": 1, "name": "Pepperoni Pizza", "quantity": 1, "price": 12.99 }
  ]
}
```

**Response 201:**
```json
{
  "id": 1, "userId": 1, "restaurantId": 1,
  "status": "pending", "totalAmount": 12.99,
  "items": [ ... ]
}
```

---

### GET /orders/:id

Get order by ID.

**Response 200:** Order with items.

---

### GET /orders/user/:userId

Get all orders for a user (newest first).

**Response 200:** Array of orders with items.

---

### PATCH /orders/:id/status

Update order status.

**Request:**
```json
{ "status": "confirmed" }
```

Valid statuses: `pending`, `confirmed`, `preparing`, `delivering`, `delivered`, `cancelled`.

**Response 200:** Updated order.

---

## 6. Payment Service

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /payments/process

Process a payment. 90% success rate (simulated). Emits `payment.processed` event.

**Request:**
```json
{
  "orderId": 1,
  "userId": 1,
  "amount": 12.99,
  "method": "card"
}
```

`method` is optional (defaults to `card`).

**Response 201:**
```json
{
  "id": 1, "orderId": 1, "userId": 1, "amount": 12.99,
  "status": "completed", "paymentMethod": "card",
  "transactionId": "txn_..."
}
```

---

### GET /payments/order/:orderId

Get payment by order ID.

**Response 200:** Payment object.

---

### GET /payments/:id

Get payment by payment ID.

**Response 200:** Payment object.

---

### POST /payments/:id/refund

Refund a payment. Emits `payment.refunded` event.

**Response 200:**
```json
{ "id": 1, "orderId": 1, "status": "refunded", "transactionId": "txn_..." }
```

---

## 7. Delivery Service

**All endpoints require `Authorization: Bearer <token>` header.**

### POST /delivery/drivers

Register a new driver.

**Request:**
```json
{
  "userId": 2,
  "vehicleType": "car",
  "phone": "+1234567890"
}
```

`vehicleType` defaults to `car`.

**Response 201:**
```json
{
  "id": 1, "userId": 2, "isAvailable": true,
  "vehicleType": "car", "phone": "+1234567890"
}
```

---

### POST /delivery/assign/:orderId

Assign an available driver to an order. Emits `delivery.assigned` event.

**Request:**
```json
{
  "pickupStreet": "123 Restaurant St",
  "pickupCity": "New York",
  "deliveryStreet": "456 Home St",
  "deliveryCity": "New York"
}
```

**Response 201:**
```json
{
  "id": 1, "orderId": 1, "driverId": 1,
  "status": "assigned", "pickupStreet": "...", ...
}
```

---

### PATCH /delivery/:id/status

Update delivery status.

**Request:**
```json
{ "status": "delivered" }
```

Valid statuses: `assigned`, `picked_up`, `in_transit`, `delivered`.

When `delivered`, emits `order.delivered` event and marks driver available.

**Response 200:** Updated delivery with driver info.

---

### GET /delivery/:id

Get delivery details (includes driver info).

**Response 200:** Delivery object.

---

### GET /delivery/order/:orderId

Get delivery by order ID.

**Response 200:** Delivery object.

---

### GET /delivery/active

List active (assigned) deliveries.

**Response 200:** Array of active deliveries.

---

### GET /delivery/drivers/available

List available drivers.

**Response 200:** Array of available drivers.

---

## 8. Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success (GET, PATCH) |
| 201 | Created (POST) |
| 400 | Bad Request — validation error or business rule violation |
| 401 | Unauthorized — missing/invalid JWT token |
| 404 | Not Found — resource doesn't exist |
| 409 | Conflict — duplicate email, etc. |
| 429 | Too Many Requests — rate limit (100 req/min) |
| 502 | Bad Gateway — target service unreachable (via Gateway) |

### Error Response Format

```json
{
  "message": "Description of the error",
  "error": "Error type",
  "statusCode": 400
}
```
