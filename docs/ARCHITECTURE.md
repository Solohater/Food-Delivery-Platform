# Architecture — Food Delivery Platform

A microservices-based food delivery platform built with NestJS, PostgreSQL, MongoDB, Redis, and RabbitMQ. All 9 services run as a NestJS monorepo and communicate via HTTP (synchronous) and RabbitMQ (asynchronous).

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Technology Stack](#2-technology-stack)
3. [Service Breakdown](#3-service-breakdown)
4. [Database Strategy](#4-database-strategy)
5. [Communication Patterns](#5-communication-patterns)
6. [Authentication Flow](#6-authentication-flow)
7. [Event-Driven Pipeline](#7-event-driven-pipeline)
8. [Caching Strategy](#8-caching-strategy)
9. [Rate Limiting](#9-rate-limiting)

---

## 1. System Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              Docker Containers                                │
│  ┌──────────────┐  ┌──────────┐  ┌────────────┐  ┌──────────┐               │
│  │  PostgreSQL  │  │  Redis   │  │  RabbitMQ  │  │ MongoDB  │               │
│  │    :5433     │  │  :6379   │  │   :5672    │  │ :27018   │               │
│  └──────┬───────┘  └──────────┘  └─────┬──────┘  └──────────┘               │
└─────────┼──────────────────────────────┼─────────────────────────────────────┘
          │                              │
     ┌────┴──────────────────────────────┴────┐
     │            API Gateway (:3000)          │
     │     Routes by URL prefix to services    │
     └────┬────┬────┬────┬────┬────┬────┬─────┘
          │    │    │    │    │    │    │
     ┌────┘    │    │    │    │    │    └──────┐
     ▼         ▼    ▼    ▼    ▼    ▼           ▼
  ┌──────┐ ┌────┐ ┌───┐ ┌───┐ ┌───┐ ┌─────┐ ┌────────┐
  │ Auth │ │User│ │Ord│ │Rst│ │Men│ │Pay  │ │Delivery│
  │:3001 │ │:302│ │:33│ │:35│ │:36│ │:37  │ │:3008   │
  │      │ │    │ │   │ │   │ │   │ │     │ │        │
  │ JWT  │ │Prof│ │Ord│ │CRU│ │Mon│ │Proc │ │Driver  │
  │Regis │ │Addr│ │Ite│ │Cat│ │go │ │Refun│ │Assign  │
  └──────┘ └────┘ └───┘ └───┘ └───┘ └──┬──┘ └────┬───┘
                                        │         │
                                   ┌────┴─────────┴──┐
                                   │  Notification   │
                                   │  (RMQ Consumer) │
                                   │  Mock Email     │
                                   └─────────────────┘
```

### Why Microservices?

- **Independent scaling** — scale only services under load (e.g., Order during peak)
- **Technology flexibility** — Menu uses MongoDB (documents), rest uses PostgreSQL
- **Fault isolation** — Payment service crash doesn't affect Restaurant browsing
- **Team scalability** — each service owned by a different developer

---

## 2. Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Runtime | Node.js 22 + NestJS 10 | Application framework |
| Language | TypeScript 5 | Type safety |
| Primary DB | PostgreSQL 16 (via TypeORM) | Users, restaurants, orders, payments, deliveries |
| Document DB | MongoDB 7 (via Mongoose) | Menu items (flexible schema) |
| Cache | Redis 7 (via ioredis) | User profile caching (TTL: 5 min) |
| Message Broker | RabbitMQ 4 | Async event bus |
| API Gateway | Custom NestJS proxy | Route to services by URL prefix |
| Containerization | Docker + Docker Compose | Local development environment |
| Auth | JWT + Passport | Token-based authentication |

### Packages Used

- `@nestjs/config` — environment variable management
- `@nestjs/jwt` / `@nestjs/passport` — JWT authentication
- `@nestjs/throttler` — rate limiting (100 req/min)
- `@nestjs/axios` / `axios` — HTTP service-to-service calls
- `@nestjs/microservices` — RabbitMQ client/server
- `@nestjs/mongoose` — MongoDB ODM
- `@nestjs/typeorm` / `typeorm` — PostgreSQL ORM
- `class-validator` / `class-transformer` — DTO validation
- `bcryptjs` — password hashing
- `ioredis` — Redis client

---

## 3. Service Breakdown

### API Gateway (port 3000)
**Role:** Single entry point. Inspects the request path prefix, looks up the target service port, and proxies the request with all headers intact. No business logic. No authentication — forwards `Authorization` header through.

| Path Prefix | Target Service |
|-------------|---------------|
| `/auth/*` | Auth (:3001) |
| `/users/*` | User (:3002) |
| `/orders/*` | Order (:3003) |
| `/restaurants/*` | Restaurant (:3005) |
| `/menu/*` | Menu (:3006) |
| `/payments/*` | Payment (:3007) |
| `/delivery/*` | Delivery (:3008) |

### Auth Service (port 3001)
**DB:** PostgreSQL — `user` table
**Endpoints:** Register, Login, Profile
**Key logic:** bcrypt password hashing (10 rounds), JWT generation (24h expiry), role assignment

### User Service (port 3002)
**DB:** PostgreSQL — `user_profile`, `address` tables
**Endpoints:** Profile CRUD, address management
**Key logic:** Redis cache-aside pattern for profile reads, cache invalidation on updates

### Restaurant Service (port 3005)
**DB:** PostgreSQL — `restaurant`, `category` tables
**Endpoints:** Full CRUD for restaurants and categories, cuisine-based filtering

### Menu Service (port 3006)
**DB:** MongoDB — `menuitems` collection
**Endpoints:** Menu item CRUD, category filtering, availability toggle
**Why MongoDB:** Menu items have varying attributes (some have sizes, some have spice levels). Documents handle this flexibility naturally.

### Order Service (port 3003)
**DB:** PostgreSQL — `order`, `order_item` tables
**Endpoints:** Create order, track order, user order history, status updates
**Key logic:** HTTP call to User Service to validate user, then emit `order.created` event via RabbitMQ

### Payment Service (port 3007)
**DB:** PostgreSQL — `payment` table
**Endpoints:** Process payment, refund, lookup by order/id
**Key logic:** Simulates 90% success rate. Emits `payment.processed` / `payment.refunded` events

### Delivery Service (port 3008)
**DB:** PostgreSQL — `delivery`, `driver` tables
**Endpoints:** Driver registration, assign delivery, update status, list active/available
**Key logic:** Assigns first available driver, marks driver unavailable on assign, available on deliver. Emits `delivery.assigned` / `order.delivered` events

### Notification Service (no HTTP port)
**Role:** RabbitMQ consumer. Listens on `order.events` queue. Logs mock email notifications.
**Handlers:** `order.created`, `payment.processed`, `payment.refunded`, `delivery.assigned`, `order.delivered`

---

## 4. Database Strategy

### Why Hybrid (PostgreSQL + MongoDB)?

| Aspect | PostgreSQL | MongoDB |
|--------|-----------|---------|
| Services | Auth, User, Order, Restaurant, Payment, Delivery | Menu |
| Data shape | Fixed schema (users, orders, payments) | Flexible schema (menu items) |
| Relationships | Strong (User→Address, Order→Items) | Weak (menu items reference restaurantId) |
| Transactions | Required (order + items in one tx) | Not needed |

### PostgreSQL Tables

```
user (id, email, password, name, role, created_at, updated_at)
user_profile (id, user_id, phone, avatar_url, is_active, created_at, updated_at)
address (id, label, street, city, state, zip_code, lat, lng, is_default, user_profile_id)
restaurant (id, name, cuisine_type, phone, email, address fields, hours, is_active)
category (id, name, description, sort_order, restaurant_id)
order (id, user_id, restaurant_id, status, total_amount, created_at, updated_at)
order_item (id, menu_item_id, name, quantity, price, order_id)
payment (id, order_id, user_id, amount, status, payment_method, transaction_id)
delivery (id, order_id, driver_id, status, pickup/delivery address, started_at, completed_at)
driver (id, user_id, is_available, location, vehicle_type, phone)
```

### MongoDB Collections

```
menuitems {
  _id: ObjectId,
  restaurantId: number (indexed),
  categoryId: number (indexed, compound),
  name: string,
  description: string,
  price: number,
  imageUrl: string,
  isAvailable: boolean,
  prepTime: number,
  createdAt, updatedAt (auto)
}
```

---

## 5. Communication Patterns

### Synchronous (HTTP/REST)

Used when an immediate answer is required.

| Caller | Callee | Why |
|--------|--------|-----|
| Order Service | User Service (`GET /users/:id/profile`) | Validate user exists before creating order |
| API Gateway | All services | Proxy all incoming requests |

### Asynchronous (RabbitMQ)

Used for side-effects that don't need to block the main flow.

```
Order Service ──order.created──► Notification Service
Payment Service ──payment.processed──► Notification Service
Payment Service ──payment.refunded──► Notification Service
Delivery Service ──delivery.assigned──► Notification Service
Delivery Service ──order.delivered──► Notification Service
```

### Why Both?

- **REST** for validation (must confirm user exists before creating order)
- **Events** for side-effects (notifications, downstream processing don't block the response)

---

## 6. Authentication Flow

```
1. Client ──POST /auth/register──► Auth Service
   ├── bcrypt hash password
   ├── save user to PostgreSQL
   └── return JWT token (sub, email, role)

2. Client ──POST /auth/login──► Auth Service
   ├── find user by email
   ├── compare bcrypt hash
   └── return JWT token

3. Client ──GET /protected-route──► Service
   ├── Header: Authorization: Bearer <token>
   ├── JwtAuthGuard validates token
   ├── JwtStrategy extracts payload → req.user
   └── Route handler uses req.user
```

### JWT Payload
```json
{
  "sub": 1,
  "email": "user@example.com",
  "role": "customer",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Protected Services

| Service | Protection |
|---------|-----------|
| Auth | Only `/auth/profile` |
| User | All endpoints |
| Order | All endpoints |
| Restaurant | All endpoints |
| Menu | All endpoints |
| Payment | All endpoints |
| Delivery | All endpoints |
| Gateway | None (forwards tokens) |

---

## 7. Event-Driven Pipeline

The complete order-to-delivery flow:

```
1. POST /orders
   └── emits "order.created"

2. POST /payments/process
   └── emits "payment.processed"
       └── Notification logs email

3. POST /delivery/assign/:orderId
   └── emits "delivery.assigned"
       └── Notification logs email

4. PATCH /delivery/:id/status (→ "delivered")
   └── emits "order.delivered"
       └── Notification logs email
       └── Driver marked available again
```

---

## 8. Caching Strategy

### Cache-Aside Pattern (User Service)

```
GET /users/1/profile
    │
    ├── Check Redis for "profile:1"
    │   ├── HIT → return cached data (~1ms)
    │   └── MISS → query PostgreSQL (~20ms)
    │               └── store in Redis (TTL: 300s)
    │               └── return data
```

### Cache Invalidation

| Action | Cache Effect |
|--------|-------------|
| GET profile | Read from cache or DB |
| PATCH profile | Update cache with new data |
| POST address | Delete cache (stale) |

### TTL Strategy

- **User profiles:** 5 minutes (300s) — profiles don't change often
- Cache is also invalidated immediately on writes

---

## 9. Rate Limiting

Every HTTP service enforces:

```typescript
ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])
```

- **100 requests per minute per IP**
- Applied globally via `{ provide: APP_GUARD, useClass: ThrottlerGuard }`
- Returns `429 Too Many Requests` when exceeded

### Services with Rate Limiting

All HTTP services (Auth, User, Order, Restaurant, Menu, Payment, Delivery, Gateway).

Notification Service (RabbitMQ consumer) has no rate limiting.
