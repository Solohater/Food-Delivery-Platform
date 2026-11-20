# User Guide — Food Delivery Platform

Step-by-step instructions for testing the full platform using Postman.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Postman Setup](#2-postman-setup)
3. [Step-by-Step Test Flow](#3-step-by-step-test-flow)
4. [Quick Reference Card](#4-quick-reference-card)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. Prerequisites

Before testing, make sure everything is running:

```bash
# 1. Start Docker containers
docker compose up -d

# 2. Check containers are running
docker ps
# Expected: postgres, redis, rabbitmq, mongodb — all "Up"

# 3. Install dependencies (first time only)
npm install

# 4. Start all 9 services
npm run dev
```

Wait ~30 seconds for all services to start. You should see:
```
API Gateway running on http://localhost:3000
Auth Service running on http://localhost:3001
User Service running on http://localhost:3002
Order Service running on http://localhost:3003
Restaurant Service running on http://localhost:3005
Menu Service running on http://localhost:3006
Payment Service running on http://localhost:3007
Delivery Service running on http://localhost:3008
```

---

## 2. Postman Setup

### Environment Variables (Recommended)

Create a Postman Environment with:

| Variable | Initial Value | Notes |
|----------|--------------|-------|
| `baseUrl` | `http://localhost:3000` | API Gateway URL |
| `token` | *(leave empty)* | Gets filled after login |
| `userId` | *(leave empty)* | Gets filled after register |
| `restaurantId` | *(leave empty)* | Gets filled after creating restaurant |
| `menuItemId` | *(leave empty)* | Gets filled after creating menu item |
| `orderId` | *(leave empty)* | Gets filled after creating order |
| `paymentId` | *(leave empty)* | Gets filled after processing payment |
| `deliveryId` | *(leave empty)* | Gets filled after assigning delivery |

### Collection Structure

Organize your Postman collection into folders:

```
Auth
  ├── Register
  ├── Login
  └── Get Profile

User
  ├── Create Profile
  ├── Get Profile
  ├── Add Address
  └── Get Addresses

Restaurant
  ├── Create Restaurant
  ├── List Restaurants
  ├── Get Restaurant
  └── Add Category

Menu
  ├── Create Menu Item
  ├── List Menu Items
  └── Toggle Availability

Order
  ├── Create Order
  ├── Get Order
  └── Update Status

Payment
  ├── Process Payment
  └── Refund Payment

Delivery
  ├── Register Driver
  ├── Assign Delivery
  ├── Update Status
  └── List Available Drivers
```

---

## 3. Step-by-Step Test Flow

### Step 1: Register a User

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/auth/register`
- Headers: `Content-Type: application/json`
- Body (raw JSON):
```json
{
  "email": "demo@test.com",
  "password": "password123",
  "name": "Demo User"
}
```

**Expected Response (201):**
```json
{
  "user": { "id": 1, "email": "demo@test.com", "name": "Demo User", "role": "customer" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Postman Automation:**
In the Tests tab, add:
```javascript
var jsonData = pm.response.json();
pm.environment.set("token", jsonData.token);
pm.environment.set("userId", jsonData.user.id);
```

---

### Step 2: Login (if already registered)

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/auth/login`
- Body:
```json
{
  "email": "demo@test.com",
  "password": "password123"
}
```

**Expected Response (201):** Same format as register. Save the token and userId in environment.

---

### Step 3: Get Auth Profile

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/auth/profile`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):**
```json
{ "id": 1, "email": "demo@test.com", "name": "Demo User", "role": "customer" }
```

---

### Step 4: Create User Profile

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/users/{{userId}}/profile`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (201):**
```json
{ "id": 1, "userId": 1, "phone": null, "avatarUrl": null, "isActive": true }
```

---

### Step 5: Get User Profile (tests Redis caching)

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/users/{{userId}}/profile`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):**
```json
{ "id": 1, "userId": 1, "isActive": true, "addresses": [] }
```

---

### Step 6: Add an Address

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/users/{{userId}}/addresses`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "label": "Home",
  "street": "123 Main St",
  "city": "New York",
  "state": "NY",
  "zipCode": "10001"
}
```

**Expected Response (201):** Address object with id and all fields.

---

### Step 7: Get Addresses

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/users/{{userId}}/addresses`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):** Array of addresses.

---

### Step 8: Create a Restaurant

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/restaurants`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "name": "Pizza Place",
  "cuisineType": "italian",
  "description": "Best pizza in town",
  "city": "New York",
  "openingTime": "09:00",
  "closingTime": "22:00"
}
```

**Expected Response (201):** Full restaurant object.

**Postman Automation:**
```javascript
pm.environment.set("restaurantId", pm.response.json().id);
```

---

### Step 9: List Restaurants

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/restaurants`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):** Array of all restaurants.

---

### Step 10: Add a Category

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/restaurants/{{restaurantId}}/categories`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{ "name": "Pasta", "sortOrder": 1 }
```

**Expected Response (201):** Category object linked to restaurant.

---

### Step 11: Create a Menu Item (MongoDB)

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/menu`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "restaurantId": "{{restaurantId}}",
  "name": "Pepperoni Pizza",
  "description": "Classic pepperoni with mozzarella",
  "price": 12.99,
  "prepTime": 15
}
```

**Expected Response (201):** Menu item with MongoDB `_id`.

**Postman Automation:**
```javascript
pm.environment.set("menuItemId", pm.response.json()._id);
```

---

### Step 12: List Restaurant Menu

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/menu/restaurant/{{restaurantId}}`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):** Array of menu items.

---

### Step 13: Create an Order

This validates the user exists via User Service, then emits a RabbitMQ event.

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/orders`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "userId": "{{userId}}",
  "restaurantId": "{{restaurantId}}",
  "items": [
    { "menuItemId": 1, "name": "Pepperoni Pizza", "quantity": 1, "price": 12.99 }
  ]
}
```

**Expected Response (201):**
```json
{
  "id": 1, "userId": 1, "restaurantId": 1,
  "status": "pending", "totalAmount": 12.99,
  "items": [...]
}
```

**Postman Automation:**
```javascript
pm.environment.set("orderId", pm.response.json().id);
```

---

### Step 14: Get Order Details

**Postman:**
- Method: `GET`
- URL: `{{baseUrl}}/orders/{{orderId}}`
- Headers: `Authorization: Bearer {{token}}`

**Expected Response (200):** Order with items.

---

### Step 15: Process Payment

90% chance of success. Emits `payment.processed` event.

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/payments/process`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "orderId": "{{orderId}}",
  "userId": "{{userId}}",
  "amount": 12.99,
  "method": "card"
}
```

**Expected Response (201):**
```json
{
  "id": 1, "orderId": 1, "status": "completed",
  "transactionId": "txn_...", "paymentMethod": "card"
}
```

**Postman Automation:**
```javascript
pm.environment.set("paymentId", pm.response.json().id);
```

---

### Step 16: Register a Driver

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/delivery/drivers`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "userId": 2,
  "vehicleType": "car",
  "phone": "+1234567890"
}
```

**Expected Response (201):** Driver with `isAvailable: true`.

---

### Step 17: Assign Delivery

Finds the first available driver and assigns them. Emits `delivery.assigned` event.

**Postman:**
- Method: `POST`
- URL: `{{baseUrl}}/delivery/assign/{{orderId}}`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "pickupStreet": "123 Pizza St",
  "pickupCity": "New York",
  "deliveryStreet": "456 Home St",
  "deliveryCity": "New York"
}
```

**Expected Response (201):**
```json
{
  "id": 1, "orderId": 1, "driverId": 1,
  "status": "assigned", "pickupStreet": "...", ...
}
```

**Postman Automation:**
```javascript
pm.environment.set("deliveryId", pm.response.json().id);
```

---

### Step 18: Update Delivery to Delivered

Marks driver as available again. Emits `order.delivered` event.

**Postman:**
- Method: `PATCH`
- URL: `{{baseUrl}}/delivery/{{deliveryId}}/status`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{ "status": "delivered" }
```

**Expected Response (200):**
```json
{
  "id": 1, "orderId": 1, "status": "delivered",
  "completedAt": "2026-07-18T12:00:00.000Z", ...
}
```

---

### Step 19: Check Notifications

Look in the terminal running `npm run dev`. You should see:

```
[Nest] [NotificationService] [EMAIL] Order #1 confirmed for user #1. Total: $12.99
[Nest] [NotificationService] [EMAIL] Payment #1 for order #1: completed ($12.99)
[Nest] [NotificationService] [EMAIL] Delivery #1 assigned for order #1 to driver #1
[Nest] [NotificationService] [EMAIL] Order #1 has been delivered (delivery #1)
```

---

## 4. Quick Reference Card

| # | Method | Endpoint | Auth | Purpose |
|---|--------|----------|------|---------|
| 1 | POST | `/auth/register` | No | Create account |
| 2 | POST | `/auth/login` | No | Get JWT token |
| 3 | GET | `/auth/profile` | Yes | My info |
| 4 | POST | `/users/:id/profile` | Yes | Create profile |
| 5 | GET | `/users/:id/profile` | Yes | Get profile |
| 6 | PATCH | `/users/:id/profile` | Yes | Update profile |
| 7 | POST | `/users/:id/addresses` | Yes | Add address |
| 8 | GET | `/users/:id/addresses` | Yes | List addresses |
| 9 | POST | `/restaurants` | Yes | Create restaurant |
| 10 | GET | `/restaurants` | Yes | List restaurants |
| 11 | GET | `/restaurants/:id` | Yes | Get restaurant |
| 12 | PATCH | `/restaurants/:id` | Yes | Update restaurant |
| 13 | DELETE | `/restaurants/:id` | Yes | Delete restaurant |
| 14 | POST | `/restaurants/:id/categories` | Yes | Add category |
| 15 | POST | `/menu` | Yes | Create menu item |
| 16 | GET | `/menu/restaurant/:id` | Yes | List menu |
| 17 | GET | `/menu/restaurant/:id/category/:catId` | Yes | Filter by category |
| 18 | GET | `/menu/:id` | Yes | Get menu item |
| 19 | PATCH | `/menu/:id` | Yes | Update menu item |
| 20 | PATCH | `/menu/:id/toggle` | Yes | Toggle availability |
| 21 | DELETE | `/menu/:id` | Yes | Delete menu item |
| 22 | POST | `/orders` | Yes | Create order |
| 23 | GET | `/orders/:id` | Yes | Get order |
| 24 | GET | `/orders/user/:userId` | Yes | Order history |
| 25 | PATCH | `/orders/:id/status` | Yes | Update status |
| 26 | POST | `/payments/process` | Yes | Process payment |
| 27 | GET | `/payments/order/:orderId` | Yes | Payment by order |
| 28 | GET | `/payments/:id` | Yes | Payment by ID |
| 29 | POST | `/payments/:id/refund` | Yes | Refund |
| 30 | POST | `/delivery/drivers` | Yes | Register driver |
| 31 | POST | `/delivery/assign/:orderId` | Yes | Assign delivery |
| 32 | PATCH | `/delivery/:id/status` | Yes | Update delivery |
| 33 | GET | `/delivery/:id` | Yes | Get delivery |
| 34 | GET | `/delivery/order/:orderId` | Yes | Delivery by order |
| 35 | GET | `/delivery/active` | Yes | Active deliveries |
| 36 | GET | `/delivery/drivers/available` | Yes | Available drivers |

---

## 5. Troubleshooting

### Services Won't Start

```bash
# Check if ports are already in use
lsof -ti:3000-3008 | xargs kill -9

# Rebuild all services
npm run build

# Try starting again
npm run dev
```

### Port Already in Use (EADDRINUSE)

Old Node processes are still running:
```bash
pkill -f nest
# or
fuser -k 3000/tcp 3001/tcp 3002/tcp 3003/tcp 3005/tcp 3006/tcp 3007/tcp 3008/tcp
```

### Database Connection Refused

Docker containers aren't running:
```bash
docker compose up -d
docker ps  # Verify all 4 containers are "Up"
```

### RabbitMQ Events Not Received

1. Check RabbitMQ UI: http://localhost:15672 (login: `food_delivery` / `food_delivery_pass`)
2. Look for the `order.events` queue
3. Check if Notification Service is connected as a consumer

### Gateway Returns 502

The target service isn't running. Check that the service on the expected port is up:
```bash
curl http://localhost:3001  # Auth
curl http://localhost:3002  # User
# etc.
```

### Token Expired

JWT tokens expire after 24 hours. Login again to get a fresh token.

### 401 Unauthorized

- Make sure you're sending `Authorization: Bearer <token>` header
- Token may be expired
- Token may be from a different user/service

### 400 Bad Request

Check your request body matches the expected format. The error message will tell you which field failed validation.
