# Handoff Summary — Food Delivery Platform

**Date:** July 18, 2026
**Branch:** main
**Last Commit:** `6393277` — "feat: bootstrap monorepo structure with auth, user, order, and notification services"

---

## What's Committed

4 core NestJS services fully built:

| Service | Port | DB | Purpose |
|---------|------|----|---------|
| Auth | 3001 | PostgreSQL | Register, login, JWT tokens |
| User | 3002 | PostgreSQL | Profiles, addresses, Redis cache |
| Order | 3003 | PostgreSQL | Orders, order items, RabbitMQ events |
| Notification | — | RabbitMQ consumer | Mock email notifications |

Docker Compose with PostgreSQL (:5433), Redis (:6379), RabbitMQ (:5672).  
Shared `libs/common` library with interfaces and constants.

---

## What's Uncommitted (Stage 2 Expansion)

### 5 New Microservices

| Service | Port | DB | Purpose | Status |
|---------|------|----|---------|--------|
| Gateway | 3000 | None | Reverse proxy by URL prefix | Scaffolded |
| Restaurant | 3005 | PostgreSQL | Restaurant CRUD + categories | Scaffolded |
| Menu | 3006 | MongoDB (:27018) | Menu items (Mongoose, not TypeORM) | Scaffolded |
| Payment | 3007 | PostgreSQL | Payment processing + refunds, emits RMQ events | Scaffolded |
| Delivery | 3008 | PostgreSQL | Driver pool + delivery lifecycle, emits RMQ events | Scaffolded |

### Changes to Existing Code

- **User + Order controllers** — now protected by `@UseGuards(JwtAuthGuard)` from shared lib
- **User + Order modules** — added `PassportModule`, `JwtModule`, `JwtStrategy`
- **Notification** — added 4 new event handlers (`payment.processed`, `payment.refunded`, `delivery.assigned`, `order.delivered`)
- **docker-compose.yml** — added MongoDB on port **27018** (host) → 27017 (container)
- **nest-cli.json** — registered all 5 new apps
- **package.json** — updated `dev` script for all 9 services, added `@nestjs/mongoose` + `mongoose`
- **libs/common** — added `JwtAuthGuard`, `JwtStrategy`, expanded interfaces + constants with all domain types and port map

### Key Architectural Decisions

- **Hybrid DB**: Menu uses MongoDB (document flexibility for varying item attributes), everything else uses PostgreSQL
- **Gateway**: Thin proxy, no auth — passes `Authorization` header through to downstream services
- **Event flow**: Order → Payment (processes + emits) → Delivery (assigns driver + emits) → Notification (receives all)
- **Rate limiting**: 100 req/min on all HTTP services, applied globally via `ThrottlerGuard`

---

## What Likely Needs Doing Next

1. [ ] **Wire up JWT auth guards** on the 5 new services (guard/strategy exist in shared lib but aren't imported yet)
2. [ ] **Build & fix compilation errors**: `npx nest build common && npx nest build restaurant menu payment delivery gateway`
3. [ ] **Run and test** the full flow end-to-end (register → profile → address → restaurant → menu → order → payment → delivery)
4. [ ] **Handle cross-service data consistency** (e.g., auto-create UserProfile when user registers in Auth)
5. [ ] **Add MongoDB connection config** to Menu module (currently uses default `mongodb://localhost:27018/food_delivery`)
6. [ ] **Write DTOs** for services missing validation (Restaurant, Menu, Payment, Delivery endpoints)

---

## Full Documentation

See `DOCUMENTATION.md` (Stage 1) and `DOCUMENTATION2.md` (Stages 1–3 combined) in this `docs/` directory.
