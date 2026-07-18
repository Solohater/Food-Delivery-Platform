# Food Delivery Platform — Full Architecture Documentation (Stages 1–3)

A microservices-based food delivery platform built with NestJS, PostgreSQL, MongoDB, Redis, and RabbitMQ.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [Docker Setup](#3-docker-setup)
4. [Auth Service](#4-auth-service)
5. [User Service](#5-user-service)
6. [Restaurant Service](#6-restaurant-service)
7. [Menu Service](#7-menu-service)
8. [Order Service](#8-order-service)
9. [Payment Service](#9-payment-service)
10. [Delivery Service](#10-delivery-service)
11. [Notification Service](#11-notification-service)
12. [API Gateway](#12-api-gateway)
13. [Shared Library](#13-shared-library)
14. [How Services Communicate](#14-how-services-communicate)
15. [Authentication & Authorization](#15-authentication--authorization)
16. [Rate Limiting](#16-rate-limiting)
17. [Redis Caching](#17-redis-caching)
18. [Complete API Reference](#18-complete-api-reference)
19. [How to Run Everything](#19-how-to-run-everything)
20. [Troubleshooting](#20-troubleshooting)

---

## 1. Architecture Overview

This is a **microservices** system with **9 services** managed as a NestJS monorepo. Each service runs on its own port and communicates with others via HTTP (synchronous) or RabbitMQ (asynchronous).

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              Docker Containers                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │ PostgreSQL  │  │    Redis    │  │  RabbitMQ   │  │   MongoDB   │                 │
│  │   :5433     │  │   :6379     │  │  :5672      │  │  :27018     │                 │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘                 │
└─────────────────────────────────────────────────────────────────────────────────────┘
         ▲                  ▲                  ▲                  ▲
         │                  │                  │                  │
    ┌────┴──────┐    ┌──────┴──────┐    ┌─────┴──────┐    ┌─────┴──────┐
    │ Gateway   │    │             │    │            │    │            │
    │  :3000    │    │   Auth      │    │   User     │    │ Restaurant │
    │           │    │   :3001     │    │   :3002    │    │   :3005    │
    │ Proxy to  │    │             │    │            │    │            │
    │ all svcs  │    │ JWT Auth    │    │ Profiles   │    │ CRUD       │
    │           │    │ Register    │    │ Addresses  │    │ Categories │
    │ JWT check │    │ Login       │    │ Redis Cache│    │ Search     │
    └────┬──────┘    └─────────────┘    └──────┬─────┘    └─────┬──────┘
         │                                     │                │
    ┌────┴──────┐                        ┌─────┴──────┐   ┌────┴──────┐
    │   Order   │◄──HTTP validates──────►│    Menu    │   │  Payment  │
    │   :3003   │                        │   :3006    │   │   :3007   │
    │           │                        │ (MongoDB)  │   │           │
    │ CRUD      │                        │            │   │ Process   │
    │ Items     │                        │ Items per  │   │ Refund    │
    │ Status    │                        │ restaurant │   │           │
    └─────┬─────┘                        └────────────┘   └─────┬─────┘
          │ RabbitMQ                                             │ RabbitMQ
          ▼                                                      ▼
    ┌──────────────────────────────────────────────────────────────┐
    │                     Notification Service                      │
    │                    (RabbitMQ Consumer)                        │
    │                                                                 │
    │  order.created → mock email                                    │
    │  payment.processed → mock email                                │
    │  payment.refunded → mock email                                 │
    │  delivery.assigned → mock email                                │
    │  order.delivered → mock email                                  │
    └────────────────────────────────────────────────────────────────┘
          ▲
          │ RabbitMQ
    ┌─────┴──────┐
    │  Delivery  │
    │   :3008    │
    │            │
    │ Assign     │
    │ Track      │
    │ Drivers    │
    └────────────┘
```

### Services Overview

| Service | Port | Database | Purpose |
|---------|------|----------|---------|
| API Gateway | 3000 | None | Single entry point, routes to all services |
| Auth | 3001 | PostgreSQL | Registration, login, JWT tokens |
| User | 3002 | PostgreSQL | User profiles, saved addresses |
| Order | 3003 | PostgreSQL | Order creation, tracking |
| Notification | — | None (RabbitMQ) | Sends email notifications (mocked) |
| Restaurant | 3005 | PostgreSQL | Restaurant CRUD, categories, search |
| Menu | 3006 | MongoDB | Menu items per restaurant |
| Payment | 3007 | PostgreSQL | Payment processing, refunds |
| Delivery | 3008 | PostgreSQL | Driver assignment, delivery tracking |

### Why Microservices?

- **Independent scaling** — scale only the services that need it
- **Separation of concerns** — each service does one thing well
- **Technology flexibility** — Menu Service uses MongoDB for document flexibility; others use PostgreSQL
- **Fault isolation** — a failure in Payment doesn't crash Restaurant

---

## 2. Project Structure

```
food-delivery-platform/
│
├── docker-compose.yml           # PostgreSQL, Redis, RabbitMQ, MongoDB
├── package.json                 # All dependencies and scripts
├── nest-cli.json                # NestJS monorepo config (9 apps + 1 lib)
├── tsconfig.json                # TypeScript configuration
├── tsconfig.build.json          # TypeScript build config
├── .env                         # Environment variables (gitignored)
│
├── apps/
│   ├── auth/                    # Auth Service (port 3001)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── auth.module.ts
│   │       ├── auth.controller.ts
│   │       ├── auth.service.ts
│   │       ├── user.entity.ts
│   │       ├── jwt.strategy.ts         # Local JWT strategy (token issuance)
│   │       ├── jwt-auth.guard.ts       # Local JWT guard
│   │       └── dto/
│   │           ├── register.dto.ts
│   │           └── login.dto.ts
│   │
│   ├── user/                    # User Service (port 3002)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── user.module.ts          # Uses shared JwtStrategy + JwtAuthGuard
│   │       ├── user.controller.ts
│   │       ├── user.service.ts
│   │       ├── user-profile.entity.ts
│   │       └── address.entity.ts
│   │
│   ├── order/                   # Order Service (port 3003)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── order.module.ts         # Uses shared JwtStrategy + JwtAuthGuard
│   │       ├── order.controller.ts
│   │       ├── order.service.ts
│   │       ├── order.entity.ts
│   │       ├── order-item.entity.ts
│   │       └── dto/
│   │           └── create-order.dto.ts
│   │
│   ├── restaurant/              # Restaurant Service (port 3005)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── restaurant.module.ts
│   │       ├── restaurant.controller.ts
│   │       ├── restaurant.service.ts
│   │       ├── restaurant.entity.ts
│   │       └── category.entity.ts
│   │
│   ├── menu/                    # Menu Service (port 3006) — MongoDB
│   │   └── src/
│   │       ├── main.ts
│   │       ├── menu.module.ts
│   │       ├── menu.controller.ts
│   │       ├── menu.service.ts
│   │       └── menu-item.schema.ts
│   │
│   ├── payment/                 # Payment Service (port 3007)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── payment.module.ts
│   │       ├── payment.controller.ts
│   │       ├── payment.service.ts
│   │       └── payment.entity.ts
│   │
│   ├── delivery/                # Delivery Service (port 3008)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── delivery.module.ts
│   │       ├── delivery.controller.ts
│   │       ├── delivery.service.ts
│   │       ├── delivery.entity.ts
│   │       └── driver.entity.ts
│   │
│   ├── gateway/                 # API Gateway (port 3000)
│   │   └── src/
│   │       ├── main.ts
│   │       ├── gateway.module.ts
│   │       └── gateway.controller.ts
│   │
│   └── notification/            # Notification Service (RabbitMQ consumer)
│       └── src/
│           ├── main.ts
│           ├── notification.module.ts
│           ├── notification.controller.ts
│           ├── notification.service.ts
│           ├── __tests__/
│           └── dto/
│
└── libs/
    └── common/                  # Shared code
        ├── tsconfig.lib.json
        └── src/
            ├── index.ts
            ├── constants.ts
            ├── interfaces.ts
            ├── jwt-auth.guard.ts     # Shared JWT guard
            └── jwt.strategy.ts       # Shared JWT strategy
```

---

## 3. Docker Setup

`docker-compose.yml` creates 4 containers:

| Container | Image | Port (host:container) | Purpose |
|-----------|-------|-----------------------|---------|
| PostgreSQL | postgres:16-alpine | 5433:5432 | Primary database (users, restaurants, orders, payments, deliveries) |
| Redis | redis:7-alpine | 6379:6379 | Caching (user profiles) |
| RabbitMQ | rabbitmq:4-management | 5672 + 15672 | Event bus for async communication |
| MongoDB | mongo:7 | 27018:27017 | Menu items (document store) |

### Startup Commands

```powershell
# Start all containers
docker compose up -d

# Stop all containers (keeps data)
docker compose down

# Stop all containers AND delete data
docker compose down -v

# Check container status
docker ps
```

### RabbitMQ Management UI

- URL: http://localhost:15672
- Login: `food_delivery` / `food_delivery_pass`

---

## 4. Auth Service

**Port:** 3001
**Purpose:** Handles user registration, login, and JWT token generation.
**Database tables:** `user`

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /auth/register | No | Create a new user account |
| POST | /auth/login | No | Authenticate and get JWT |
| GET | /auth/profile | JWT | Get current user's profile |

### How Auth Works

1. **Register:** hash password with bcrypt (10 salt rounds) → save to DB → generate JWT → return
2. **Login:** find user by email → compare bcrypt hash → generate JWT → return
3. **Profile:** extract JWT from `Authorization: Bearer <token>` → verify → return user data

### JWT Token Payload

```json
{
  "sub": 1,
  "email": "a@b.com",
  "role": "customer",
  "iat": 1234567890,
  "exp": 1234654290
}
```

**Token expiry:** 24 hours.

---

## 5. User Service

**Port:** 3002
**Purpose:** Manages user profiles and saved addresses.
**Database tables:** `user_profile`, `address`
**Extra:** Redis caching for profile lookups (TTL: 300s)

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /users/:userId/profile | JWT | Create profile |
| GET | /users/:userId/profile | JWT | Get profile (with Redis cache) |
| PATCH | /users/:userId/profile | JWT | Update profile |
| POST | /users/:userId/addresses | JWT | Add delivery address |
| GET | /users/:userId/addresses | JWT | Get all addresses |

### Redis Caching (Cache-Aside Pattern)

```
GET /users/1/profile
    │
    ├── Check Redis for "profile:1"
    │   │
    │   ├── FOUND → return cached data (HIT, ~1ms)
    │   │
    │   └── NOT FOUND → query PostgreSQL (MISS, ~20ms)
    │                   └── store in Redis with TTL 300s
    │                   └── return data
```

Cache is invalidated when addresses are added or profile is updated.

---

## 6. Restaurant Service

**Port:** 3005
**Purpose:** Manages restaurants and their categories.
**Database tables:** `restaurant`, `category`

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /restaurants | — | Create restaurant |
| GET | /restaurants | — | List all (or filter by `?cuisine=italian`) |
| GET | /restaurants/:id | — | Get restaurant by ID |
| PATCH | /restaurants/:id | — | Update restaurant |
| DELETE | /restaurants/:id | — | Delete restaurant |
| POST | /restaurants/:id/categories | — | Add category to restaurant |
| GET | /restaurants/:id/categories | — | Get restaurant's categories |

### Restaurant Entity Fields

- `name`, `description`, `cuisineType` (enum: italian, chinese, mexican, japanese, american, indian, other)
- `phone`, `email`, `street`, `city`, `state`, `zipCode`
- `isActive` (default: true), `openingTime`, `closingTime`
- One-to-many relation to `Category`

---

## 7. Menu Service

**Port:** 3006
**Database:** MongoDB (port 27018)
**Purpose:** Manages menu items per restaurant in a flexible document store.

### Why MongoDB?

Menu items can have varying attributes (e.g., some have size options, some have spice levels). MongoDB's document model handles this flexibility naturally without complex table schemas.

### MenuItem Schema

```typescript
{
  restaurantId: number,     // Indexed
  categoryId?: number,      // Indexed (compound with restaurantId)
  name: string,
  description: string,
  price: number,
  imageUrl: string,
  isAvailable: boolean,     // Default: true
  prepTime: number,         // Minutes
  createdAt, updatedAt      // Auto (timestamps: true)
}
```

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /menu | — | Create menu item |
| GET | /menu/restaurant/:id | — | List items for restaurant |
| GET | /menu/restaurant/:id/category/:catId | — | List items by category |
| GET | /menu/:id | — | Get item by ID |
| PATCH | /menu/:id | — | Update item |
| PATCH | /menu/:id/toggle | — | Toggle availability |
| DELETE | /menu/:id | — | Delete item |

---

## 8. Order Service

**Port:** 3003
**Purpose:** Creates and tracks orders.
**Database tables:** `order`, `order_item`
**Communication:** HTTP to User Service, RabbitMQ events

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /orders | JWT | Create order |
| GET | /orders/:id | JWT | Get order by ID |
| GET | /orders/user/:userId | JWT | Get user's orders (newest first) |
| PATCH | /orders/:id/status | JWT | Update order status |

### Create Order Flow

```
Client (Postman)
    │
    ▼
Order Service (POST /orders)  [JWT protected]
    │
    ├──► HTTP GET http://localhost:3002/users/1/profile
    │       │
    │       └──► If 404 → reject with "User not found"
    │
    ├──► Calculate total from items (price × quantity)
    │
    ├──► Save order + items to PostgreSQL
    │
    └──► RabbitMQ: emit "order.created" event
            │
            ▼
        Notification Service (consumer)
            │
            └──► Log "[EMAIL] Order #1 confirmed"
```

### Order Status Flow

```
pending → confirmed → preparing → delivering → delivered
    ↓
 cancelled
```

---

## 9. Payment Service

**Port:** 3007
**Purpose:** Processes payments and refunds (mocked).
**Database tables:** `payment`

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /payments/process | — | Process payment (90% success rate mock) |
| GET | /payments/order/:orderId | — | Get payment by order |
| GET | /payments/:id | — | Get payment by ID |
| POST | /payments/:id/refund | — | Refund payment |

### Payment Flow

1. Receive order details → create payment record
2. Randomly succeed (90%) or fail (10%)
3. Emit `payment.processed` event with status
4. Refund endpoint changes status to `refunded` and emits `payment.refunded`

### Payment Entity Fields

- `orderId`, `userId`, `amount`
- `status`: pending | completed | failed | refunded
- `paymentMethod` (default: "card"), `transactionId` (auto-generated)

---

## 10. Delivery Service

**Port:** 3008
**Purpose:** Manages driver assignment and delivery tracking.
**Database tables:** `delivery`, `driver`

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /delivery/assign/:orderId | — | Assign available driver |
| PATCH | /delivery/:id/status | — | Update delivery status |
| GET | /delivery/:id | — | Get delivery details |
| GET | /delivery/order/:orderId | — | Get delivery by order |
| GET | /delivery/active | — | List active deliveries |
| POST | /delivery/drivers | — | Register a driver |
| GET | /delivery/drivers/available | — | List available drivers |

### Delivery Flow

1. **Assign:** Find an available driver → create delivery record → mark driver unavailable → emit `delivery.assigned`
2. **Pick up:** Update status to `picked_up` → set `startedAt` timestamp
3. **Deliver:** Update status to `delivered` → mark driver available → set `completedAt` → emit `order.delivered`

### Delivery Status Flow

```
assigned → picked_up → in_transit → delivered
```

---

## 11. Notification Service

**Port:** None (RabbitMQ consumer)
**Purpose:** Listens for events and logs mock email notifications.

### Events Listened To

| Event | Emitted By | Handler | Logged Message |
|-------|-----------|---------|----------------|
| `order.created` | Order Service | sendOrderConfirmation | `[EMAIL] Order #1 confirmed for user #1. Total: $50` |
| `payment.processed` | Payment Service | sendPaymentNotification | `[EMAIL] Payment #1 for order #1: completed ($50)` |
| `payment.refunded` | Payment Service | sendRefundNotification | `[EMAIL] Refund issued for payment #1 on order #1` |
| `delivery.assigned` | Delivery Service | sendDeliveryNotification | `[EMAIL] Delivery #1 assigned for order #1 to driver #1` |
| `order.delivered` | Delivery Service | sendOrderDeliveredNotification | `[EMAIL] Order #1 has been delivered (delivery #1)` |

---

## 12. API Gateway

**Port:** 3000
**Purpose:** Single entry point that proxies requests to the appropriate service.

### Route Mapping

| Path Prefix | Routes To |
|-------------|-----------|
| /auth/* | Auth Service (3001) |
| /users/* | User Service (3002) |
| /orders/* | Order Service (3003) |
| /restaurants/* | Restaurant Service (3005) |
| /menu/* | Menu Service (3006) |
| /payments/* | Payment Service (3007) |
| /delivery/* | Delivery Service (3008) |

### How It Works

1. Client sends request to `http://localhost:3000/orders`
2. Gateway extracts path prefix (`/orders`)
3. Looks up target in route map → `http://localhost:3003`
4. Forwards request with same method, headers, body
5. Returns response to client

Any unknown prefix returns `404 { message: "No route for prefix ..." }`.

---

## 13. Shared Library

**Location:** `libs/common/`
**Import:** `import { ... } from '@libs/common'`

### Exports

| Export | Type | Description |
|--------|------|-------------|
| `User` | Interface | User data structure |
| `Order` | Interface | Order data structure |
| `OrderItem` | Interface | Order item data structure |
| `Restaurant` | Interface | Restaurant data structure |
| `Category` | Interface | Category data structure |
| `MenuItem` | Interface | Menu item data structure |
| `Payment` | Interface | Payment data structure |
| `Delivery` | Interface | Delivery data structure |
| `Driver` | Interface | Driver data structure |
| `CreateOrderEvent` | Interface | Order created event payload |
| `PaymentProcessedEvent` | Interface | Payment processed event payload |
| `DeliveryAssignedEvent` | Interface | Delivery assigned event payload |
| `OrderDeliveredEvent` | Interface | Order delivered event payload |
| `RABBITMQ_QUEUES` | Constant | Queue names: ORDER_CREATED, PAYMENT_PROCESSED, etc. |
| `SERVICES` | Constant | Service identifiers |
| `SERVICE_PORTS` | Constant | Port numbers for all services |
| `JWT_SECRET` | Constant | JWT secret key from env |
| `JwtAuthGuard` | Guard | Shared JWT authentication guard |
| `JwtStrategy` | Strategy | Shared Passport JWT strategy |

### Usage in Services

```typescript
import { JwtAuthGuard, JwtStrategy } from '@libs/common';

// In module:
providers: [..., JwtStrategy]

// On controller:
@UseGuards(JwtAuthGuard)
export class MyController {}
```

---

## 14. How Services Communicate

### Synchronous (HTTP/REST)

Used when an immediate answer is required.

| Caller | Callee | Purpose |
|--------|--------|---------|
| Order Service | User Service (`:3002/users/:id/profile`) | Validate user exists before creating order |
| API Gateway | All services | Proxies all incoming requests |

### Asynchronous (RabbitMQ)

Used for side-effects that don't need to block the main flow.

| Publisher | Event | Queue | Listeners |
|-----------|-------|-------|-----------|
| Order Service | `order.created` | order.events | Notification Service |
| Payment Service | `payment.processed` | order.events | Notification Service |
| Payment Service | `payment.refunded` | order.events | Notification Service |
| Delivery Service | `delivery.assigned` | order.events | Notification Service |
| Delivery Service | `order.delivered` | order.events | Notification Service |

### Why Both Patterns?

- **REST** for validation (must confirm info before proceeding)
- **Events** for side-effects (notifications don't need to block the main flow)

---

## 15. Authentication & Authorization

### JWT-Based Auth

1. User registers/logs in via Auth Service → receives JWT token (24h expiry)
2. Client includes token in `Authorization: Bearer <token>` header
3. Services with JWT protection verify the token before processing

### Which Services Require JWT

| Service | JWT Protected |
|---------|--------------|
| Auth | Only `/auth/profile` |
| User | **All routes** (shared JwtAuthGuard) |
| Order | **All routes** (shared JwtAuthGuard) |
| Restaurant | Not yet (to be added) |
| Menu | Not yet (to be added) |
| Payment | Not yet (to be added) |
| Delivery | Not yet (to be added) |
| Gateway | Forwards tokens, no validation |

### Shared JWT Strategy

The `JwtStrategy` in `libs/common` reads the JWT secret from environment and validates tokens. It returns `{ userId, email, role }` which gets attached to `req.user`.

---

## 16. Rate Limiting

Every HTTP service has:
```typescript
ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])
```

- **100 requests per minute per IP**
- Returns `429 Too Many Requests` when exceeded
- Applied globally via `{ provide: APP_GUARD, useClass: ThrottlerGuard }`
- Notification Service (RabbitMQ consumer) is not rate-limited

---

## 17. Redis Caching

Currently used in the **User Service** for profile lookups.

### Cache-Aside Pattern

```
GET /users/1/profile
    │
    ├── Check Redis for "profile:1"
    │   ├── HIT → return cached (1ms)
    │   └── MISS → query DB → store in Redis (TTL 300s) → return
```

### Cache Invalidation

| Action | Effect |
|--------|--------|
| GET profile | Read from cache or DB |
| PATCH profile | Update cache |
| POST address | Delete cache |

---

## 18. Complete API Reference

### Auth Service (port 3001)

#### POST /auth/register
```json
// Request
{ "email": "user@example.com", "password": "password123", "name": "John Doe", "role": "customer" }

// Response 201
{ "user": { "id": 1, "email": "...", "name": "...", "role": "customer" }, "token": "eyJ..." }
```

#### POST /auth/login
```json
// Request
{ "email": "user@example.com", "password": "password123" }

// Response 201
{ "user": { "id": 1, "email": "...", "name": "...", "role": "customer" }, "token": "eyJ..." }
```

#### GET /auth/profile
```
Headers: Authorization: Bearer <token>

Response 200: { "id": 1, "email": "...", "name": "...", "role": "customer" }
```

---

### User Service (port 3002) — All endpoints require JWT

#### POST /users/:userId/profile
```json
Response 201: { "id": 1, "userId": 1, "phone": null, "avatarUrl": null, "isActive": true }
```

#### GET /users/:userId/profile
```json
Response 200: { "id": 1, "userId": 1, ..., "addresses": [] }
```

#### PATCH /users/:userId/profile
```json
// Request (partial)
{ "phone": "+1234567890" }

Response 200: { "id": 1, "userId": 1, "phone": "+1234567890", ... }
```

#### POST /users/:userId/addresses
```json
// Request
{ "label": "Home", "street": "123 Main St", "city": "New York", "state": "NY", "zipCode": "10001" }

Response 201: { "id": 1, "label": "Home", ... }
```

#### GET /users/:userId/addresses
```json
Response 200: [{ "id": 1, "label": "Home", ... }]
```

---

### Restaurant Service (port 3005)

#### POST /restaurants
```json
// Request
{ "name": "Pizza Place", "cuisineType": "italian", "city": "New York", "openingTime": "09:00", "closingTime": "22:00" }

Response 201: { "id": 1, "name": "Pizza Place", ... }
```

#### GET /restaurants
```json
// Optional query: ?cuisine=italian
Response 200: [{ "id": 1, "name": "Pizza Place", "categories": [] }]
```

#### GET /restaurants/:id
```json
Response 200: { "id": 1, "name": "Pizza Place", "categories": [...] }
```

#### PATCH /restaurants/:id
```json
// Request (partial)
{ "cuisineType": "american" }

Response 200: { "id": 1, "cuisineType": "american", ... }
```

#### DELETE /restaurants/:id
```json
Response 200: { "id": 1, "name": "Pizza Place", ... }
```

#### POST /restaurants/:id/categories
```json
// Request
{ "name": "Pasta", "sortOrder": 1 }

Response 201: { "id": 1, "name": "Pasta", "sortOrder": 1 }
```

#### GET /restaurants/:id/categories
```json
Response 200: [{ "id": 1, "name": "Pasta", "sortOrder": 1 }]
```

---

### Menu Service (port 3006)

#### POST /menu
```json
// Request
{ "restaurantId": 1, "categoryId": 1, "name": "Margherita Pizza", "price": 12.99, "prepTime": 15 }

Response 201: { "_id": "...", "restaurantId": 1, "name": "Margherita Pizza", ... }
```

#### GET /menu/restaurant/:restaurantId
```json
Response 200: [{ "_id": "...", "name": "Margherita Pizza", "price": 12.99, "isAvailable": true }]
```

#### GET /menu/restaurant/:restaurantId/category/:categoryId
```json
Response 200: [{ "_id": "...", "name": "Margherita Pizza", ... }]
```

#### GET /menu/:id
```json
Response 200: { "_id": "...", "name": "Margherita Pizza", ... }
```

#### PATCH /menu/:id
```json
// Request (partial)
{ "price": 14.99 }

Response 200: { "_id": "...", "price": 14.99, ... }
```

#### PATCH /menu/:id/toggle
```json
Response 200: { "_id": "...", "isAvailable": false, ... }
```

#### DELETE /menu/:id
```json
Response 200: { "_id": "...", "name": "Margherita Pizza", ... }
```

---

### Order Service (port 3003) — All endpoints require JWT

#### POST /orders
```json
// Request
{ "userId": 1, "restaurantId": 1, "items": [{ "menuItemId": 1, "name": "Cheeseburger", "quantity": 2, "price": 250 }] }

Response 201: { "id": 1, "status": "pending", "totalAmount": 500, "items": [...] }
```

#### GET /orders/:id
```json
Response 200: { "id": 1, "userId": 1, "restaurantId": 1, "status": "pending", "items": [...] }
```

#### GET /orders/user/:userId
```json
Response 200: [{ "id": 1, "status": "pending", ... }]
```

#### PATCH /orders/:id/status
```json
// Request
{ "status": "confirmed" }

Response 200: { "id": 1, "status": "confirmed", ... }
```

---

### Payment Service (port 3007)

#### POST /payments/process
```json
// Request
{ "orderId": 1, "userId": 1, "amount": 500, "method": "card" }

Response 201: { "id": 1, "orderId": 1, "status": "completed", "transactionId": "txn_..." }
```

#### GET /payments/order/:orderId
```json
Response 200: { "id": 1, "orderId": 1, "status": "completed", ... }
```

#### GET /payments/:id
```json
Response 200: { "id": 1, "orderId": 1, "status": "completed", ... }
```

#### POST /payments/:id/refund
```json
Response 200: { "id": 1, "orderId": 1, "status": "refunded", ... }
```

---

### Delivery Service (port 3008)

#### POST /delivery/assign/:orderId
```json
// Request
{ "pickupStreet": "123 Restaurant St", "pickupCity": "New York", "deliveryStreet": "456 Home St", "deliveryCity": "New York" }

Response 201: { "id": 1, "orderId": 1, "driverId": 1, "status": "assigned" }
```

#### PATCH /delivery/:id/status
```json
// Request
{ "status": "picked_up" }

Response 200: { "id": 1, "status": "picked_up", "startedAt": "2026-07-04T..." }
```

#### GET /delivery/:id
```json
Response 200: { "id": 1, "orderId": 1, "status": "assigned", "driver": { ... } }
```

#### GET /delivery/order/:orderId
```json
Response 200: { "id": 1, "orderId": 1, "status": "assigned", ... }
```

#### GET /delivery/active
```json
Response 200: [{ "id": 1, "orderId": 1, "status": "assigned", ... }]
```

#### POST /delivery/drivers
```json
// Request
{ "userId": 2, "vehicleType": "bike", "phone": "+1234567890" }

Response 201: { "id": 1, "userId": 2, "isAvailable": true, "vehicleType": "bike" }
```

#### GET /delivery/drivers/available
```json
Response 200: [{ "id": 1, "userId": 2, "vehicleType": "bike", ... }]
```

---

## 19. How to Run Everything

### First Time Setup

```powershell
# 1. Navigate to project
cd "C:\Users\yoseph\Documents\Food Deilvery Platform"

# 2. Start Docker containers (PostgreSQL, Redis, RabbitMQ, MongoDB)
docker compose up -d

# 3. Install dependencies
npm install

# 4. Build all services
npx nest build common
npx nest build auth
npx nest build user
npx nest build order
npx nest build notification
npx nest build restaurant
npx nest build menu
npx nest build payment
npx nest build delivery
npx nest build gateway

# 5. Start everything
npm run dev
```

### Every Time After

```powershell
docker compose up -d
npm run dev
```

### Running Individual Services

```powershell
npm run start:dev auth        # Port 3001
npm run start:dev user        # Port 3002
npm run start:dev order       # Port 3003
npm run start:dev restaurant  # Port 3005
npm run start:dev menu        # Port 3006
npm run start:dev payment     # Port 3007
npm run start:dev delivery    # Port 3008
npm run start:dev gateway     # Port 3000
npm run start:dev notification # RabbitMQ consumer (no HTTP)
```

### Quick Test — Full Flow

```powershell
# 1. Register a user via Gateway
$reg = Invoke-WebRequest -Uri "http://localhost:3000/auth/register" -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"test@test.com","password":"password123","name":"Test User"}' `
  -UseBasicParsing
$token = ($reg.Content | ConvertFrom-Json).token

# 2. Create user profile
Invoke-WebRequest -Uri "http://localhost:3000/users/1/profile" -Method POST `
  -Headers @{Authorization = "Bearer $token"} -UseBasicParsing

# 3. Add an address
Invoke-WebRequest -Uri "http://localhost:3000/users/1/addresses" -Method POST `
  -ContentType "application/json" `
  -Headers @{Authorization = "Bearer $token"} `
  -Body '{"label":"Home","street":"123 Main St","city":"New York","state":"NY","zipCode":"10001"}' `
  -UseBasicParsing

# 4. Create a restaurant
Invoke-WebRequest -Uri "http://localhost:3000/restaurants" -Method POST `
  -ContentType "application/json" `
  -Body '{"name":"Pizza Place","cuisineType":"italian","city":"New York"}' `
  -UseBasicParsing

# 5. Add menu item
Invoke-WebRequest -Uri "http://localhost:3000/menu" -Method POST `
  -ContentType "application/json" `
  -Body '{"restaurantId":1,"name":"Pepperoni Pizza","price":12.99,"prepTime":15}' `
  -UseBasicParsing

# 6. Create an order
Invoke-WebRequest -Uri "http://localhost:3000/orders" -Method POST `
  -ContentType "application/json" `
  -Headers @{Authorization = "Bearer $token"} `
  -Body '{"userId":1,"restaurantId":1,"items":[{"menuItemId":1,"name":"Pepperoni Pizza","quantity":1,"price":12.99}]}' `
  -UseBasicParsing

# 7. Process payment
Invoke-WebRequest -Uri "http://localhost:3000/payments/process" -Method POST `
  -ContentType "application/json" `
  -Body '{"orderId":1,"userId":1,"amount":12.99}' -UseBasicParsing

# 8. Register a driver
Invoke-WebRequest -Uri "http://localhost:3000/delivery/drivers" -Method POST `
  -ContentType "application/json" `
  -Body '{"userId":2,"vehicleType":"car"}' -UseBasicParsing

# 9. Assign delivery
Invoke-WebRequest -Uri "http://localhost:3000/delivery/assign/1" -Method POST `
  -ContentType "application/json" `
  -Body '{"pickupStreet":"123 Pizza St","pickupCity":"NYC","deliveryStreet":"456 Home St","deliveryCity":"NYC"}' `
  -UseBasicParsing

# 10. Update delivery status to delivered
Invoke-WebRequest -Uri "http://localhost:3000/delivery/1/status" -Method PATCH `
  -ContentType "application/json" `
  -Body '{"status":"delivered"}' -UseBasicParsing
```

---

## 20. Troubleshooting

### Port Already In Use (EADDRINUSE)

```powershell
netstat -ano | Select-String ":3001 "
taskkill /F /PID <PID>
```

Or kill all Node.js processes:
```powershell
taskkill /F /IM node.exe
```

### RabbitMQ Connection Refused

Docker containers aren't running:
```powershell
docker compose up -d
```

### Database Connection Refused

PostgreSQL container isn't running. Check `.env` has `DB_PORT=5433`:
```powershell
docker ps
```

### MongoDB Connection Refused

```powershell
docker compose up -d
```

Check `.env` has `MONGO_URI=mongodb://localhost:27018/food_delivery`.

### Redis Connection Failed

Caching falls through gracefully to the database (error logged as warning):
```powershell
docker compose up -d
```

### Build Errors After Changes

```powershell
npx nest build <service-name>
```

Shows TypeScript errors. Common issues: missing imports, wrong path aliases.

### npm run dev Hangs

First build takes 30-60 seconds. If it hangs indefinitely:
1. Press Ctrl+C
2. Check Docker containers are up: `docker ps`
3. Try again

### Module Not Found: @libs/common

The common library must be built first:
```powershell
npx nest build common
```

### RabbitMQ Events Not Received

1. Check RabbitMQ UI: http://localhost:15672 (login: food_delivery/food_delivery_pass)
2. Verify the queue `order.events` exists and has consumers
3. Check service logs for connection errors

### Gateway Returns 502 Bad Gateway

The target service is not running. Start the service on the expected port:
- `/auth/*` → need Auth Service on 3001
- `/users/*` → need User Service on 3002
- `/orders/*` → need Order Service on 3003
- `/restaurants/*` → need Restaurant Service on 3005
- `/menu/*` → need Menu Service on 3006
- `/payments/*` → need Payment Service on 3007
- `/delivery/*` → need Delivery Service on 3008
