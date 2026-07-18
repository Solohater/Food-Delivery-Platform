# Food Delivery Platform — Stage 1 Documentation

A microservices-based food delivery platform built with NestJS, PostgreSQL, Redis, and RabbitMQ.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [NestJS Basics (Explained Simply)](#2-nestjs-basics-explained-simply)
3. [Project Structure](#3-project-structure)
4. [Docker Setup](#4-docker-setup)
5. [Auth Service](#5-auth-service)
6. [User Service](#6-user-service)
7. [Order Service](#7-order-service)
8. [Notification Service](#8-notification-service)
9. [Shared Library](#9-shared-library)
10. [How Services Communicate](#10-how-services-communicate)
11. [Rate Limiting](#11-rate-limiting)
12. [Redis Caching](#12-redis-caching)
13. [Complete API Reference](#13-complete-api-reference)
14. [How to Run Everything](#14-how-to-run-everything)
15. [Troubleshooting](#15-troubleshooting)

---

## 1. Architecture Overview

This is a **microservices** system. Instead of one big application, we split the functionality into **4 small services**, each running on its own port. They talk to each other over HTTP or through RabbitMQ events.

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Docker Containers                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │ PostgreSQL  │  │    Redis    │  │  RabbitMQ   │                 │
│  │   :5433     │  │   :6379     │  │  :5672      │                 │
│  └─────────────┘  └─────────────┘  └─────────────┘                 │
└─────────────────────────────────────────────────────────────────────┘
         ▲                  ▲                  ▲
         │                  │                  │
    ┌────┴──────┐    ┌──────┴─────┐    ┌──────┴──────┐
    │  Auth     │    │   User     │    │   Order     │
    │  :3001    │◄──►│   :3002    │◄──►│   :3003    │
    │           │    │            │    │            │
    │ JWT Auth  │    │ Profiles   │    │ Orders     │
    │ Register  │    │ Addresses  │    │ Items      │
    │ Login     │    │ Redis Cache│    │ HTTP→User  │
    └───────────┘    └────────────┘    └─────┬──────┘
                                             │ RabbitMQ
                                             ▼
                                      ┌──────────────┐
                                      │ Notification │
                                      │  (consumer)  │
                                      │  mock email  │
                                      └──────────────┘
```

### Why Microservices?

- **Independent scaling** — if orders get heavy, we only scale the order service
- **Separation of concerns** — each service does one thing well
- **Technology flexibility** — each service could use a different tech stack

### Our Services

| Service | Port | Database | Purpose |
|---------|------|----------|---------|
| Auth | 3001 | PostgreSQL | Registration, login, JWT tokens |
| User | 3002 | PostgreSQL | User profiles, saved addresses |
| Order | 3003 | PostgreSQL | Order creation, tracking |
| Notification | — | None (RabbitMQ) | Sends emails (mocked) |

---

## 2. NestJS Basics (Explained Simply)

Before diving into code, here's how NestJS works:

### What is NestJS?

NestJS is a **framework for building server applications** with Node.js. It organizes your code into a clear structure using **modules**, **controllers**, and **services**.

### Key Concepts

1. **Module** (`@Module`) — a container that groups related code. Like a folder organizer. Every app has at least one root module.

2. **Controller** (`@Controller`) — handles incoming HTTP requests. When someone hits `POST /auth/register`, the controller catches it.

3. **Service** (`@Injectable`) — contains the business logic. The controller calls the service to do the actual work.

4. **DTO** (Data Transfer Object) — defines the shape of data coming in (e.g., what fields a registration request must have).

5. **Entity** (`@Entity`) — maps to a database table. Each entity = one table in PostgreSQL.

6. **Decorators** (`@Post`, `@Get`, `@Body`, etc.) — special markers that add behavior to classes and functions.

### Request Flow

```
HTTP Request
    │
    ▼
Controller ──► validates input (DTOs)
    │
    ▼
Service ──► business logic, database calls
    │
    ▼
Response ──► JSON sent back to client
```

### Dependency Injection

NestJS automatically provides ("injects") dependencies where you need them. When you write:

```typescript
constructor(private readonly authService: AuthService) {}
```

NestJS automatically creates an `AuthService` instance and gives it to the controller. You don't manually create objects.

### Decorators Cheat Sheet

| Decorator | What it does |
|-----------|-------------|
| `@Controller('auth')` | This class handles routes under `/auth` |
| `@Get('profile')` | This method handles GET `/auth/profile` |
| `@Post('register')` | This method handles POST `/auth/register` |
| `@Body()` | Extract the request body (JSON) |
| `@Param('id')` | Extract a URL parameter like `:id` |
| `@Request()` | Get the full request object |
| `@Injectable()` | This class can be injected into others |
| `@Module({...})` | Group controllers, services, imports |
| `@Entity()` | Map this class to a database table |
| `@Column()` | Map this property to a database column |
| `@PrimaryGeneratedColumn()` | Auto-incrementing ID column |
| `@UseGuards(Guard)` | Protect this route with a guard |
| `@EventPattern('name')` | Listen for a RabbitMQ event |

---

## 3. Project Structure

```
food-delivery-platform/
│
├── docker-compose.yml           # Defines PostgreSQL, Redis, RabbitMQ
├── package.json                 # All dependencies and scripts
├── nest-cli.json                # NestJS monorepo configuration
├── tsconfig.json                # TypeScript configuration
├── tsconfig.build.json          # TypeScript build config
├── .env                         # Environment variables (gitignored)
├── .gitignore
│
├── apps/
│   ├── auth/                    # Auth Service
│   │   ├── tsconfig.app.json
│   │   └── src/
│   │       ├── main.ts          # Entry point, starts the server
│   │       ├── auth.module.ts   # Module definition
│   │       ├── auth.controller.ts  # Route handlers
│   │       ├── auth.service.ts  # Business logic
│   │       ├── user.entity.ts   # User database model
│   │       ├── jwt.strategy.ts  # JWT authentication strategy
│   │       ├── jwt-auth.guard.ts  # Route protection guard
│   │       └── dto/
│   │           ├── register.dto.ts  # Registration validation
│   │           └── login.dto.ts     # Login validation
│   │
│   ├── user/                    # User Service
│   │   └── src/
│   │       ├── main.ts
│   │       ├── user.module.ts
│   │       ├── user.controller.ts
│   │       ├── user.service.ts
│   │       ├── user-profile.entity.ts
│   │       └── address.entity.ts
│   │
│   ├── order/                   # Order Service
│   │   └── src/
│   │       ├── main.ts
│   │       ├── order.module.ts
│   │       ├── order.controller.ts
│   │       ├── order.service.ts
│   │       ├── order.entity.ts
│   │       ├── order-item.entity.ts
│   │       └── dto/
│   │           └── create-order.dto.ts
│   │
│   └── notification/            # Notification Service
│       └── src/
│           ├── main.ts          # (microservice, no HTTP)
│           ├── notification.module.ts
│           ├── notification.controller.ts
│           └── notification.service.ts
│
└── libs/
    └── common/                  # Shared code
        ├── tsconfig.lib.json
        └── src/
            ├── index.ts
            ├── constants.ts
            └── interfaces.ts
```

### What is a Monorepo?

A **monorepo** means multiple applications live in one repository. Here, all 4 services are in the `apps/` folder and share the same `node_modules`, `package.json`, and TypeScript config. The `nest-cli.json` file tells NestJS which apps exist.

### package.json — The Master Config

This file defines:
- **Scripts** — commands like `npm run dev` that start everything
- **Dependencies** — external packages each service needs
- **Dev dependencies** — packages only needed for development

Key scripts:
```json
"dev": "concurrently -n auth,user,order,notif -c blue,green,yellow,magenta \"npm run start:dev auth\" \"npm run start:dev user\" \"npm run start:dev order\" \"npm run start:dev notification\""
```

This runs all 4 services **at the same time** using `concurrently`. The `-n` flag names each terminal tab (auth, user, order, notif) and `-c` colors them.

---

## 4. Docker Setup

`docker-compose.yml` creates 3 containers:

### PostgreSQL (port 5433 → container port 5432)
- Stores all data (users, profiles, orders, etc.)
- `POSTGRES_HOST_AUTH_METHOD: trust` means no password required (dev only)
- Data persists in Docker volume `postgres_data`

**Why port 5433?** Your Windows machine may already have PostgreSQL running on 5432. We use 5433 to avoid conflicts.

### Redis (port 6379)
- In-memory cache
- Used for caching user profiles
- Used for rate limiting

### RabbitMQ (ports 5672 + 15672)
- Message broker for event-driven communication
- Port 5672: messaging protocol
- Port 15672: management UI (http://localhost:15672, login: food_delivery / food_delivery_pass)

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

---

## 5. Auth Service

**Port:** 3001
**Purpose:** Handles user registration, login, and JWT token generation.
**Database tables:** `user`

### How Authentication Works

```
Login/Register
     │
     ▼
AuthController ──► validates email/password format (DTOs)
     │
     ▼
AuthService:
  Register: hash password → save to DB → generate JWT → return token
  Login: fetch user → compare password → generate JWT → return token
     │
     ▼
Client stores JWT token and sends it in future requests
     │
     ▼
Protected routes use JwtAuthGuard to verify the token
```

### main.ts — Entry Point

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AuthModule } from './auth.module';

async function bootstrap() {
  const app = await NestFactory.create(AuthModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3001);
  console.log('Auth Service running on http://localhost:3001');
}
bootstrap();
```

**What it does:**
1. `NestFactory.create(AuthModule)` — creates a NestJS application from the Auth module
2. `useGlobalPipes(new ValidationPipe({ whitelist: true }))` — automatically validates all incoming requests. `whitelist: true` strips any fields that aren't defined in the DTO
3. `app.listen(3001)` — starts the HTTP server on port 3001

### auth.module.ts — The Container

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),          // Reads .env file
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]), // Rate limiting
    TypeOrmModule.forRootAsync({ ... }),               // Database connection
    TypeOrmModule.forFeature([User]),                   // This service uses User entity
    PassportModule,                                     // Authentication library
    JwtModule.registerAsync({ ... }),                   // JWT signing
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
```

**Imports explained:**
- **ConfigModule** — reads `.env` file so services can use `ConfigService`
- **ThrottlerModule** — limits requests to 100 per minute per IP
- **TypeOrmModule** — connects to PostgreSQL. `forRootAsync` means we configure it asynchronously (wait for env variables). `forFeature` registers specific entities
- **PassportModule** — the standard Node.js authentication library
- **JwtModule** — creates and verifies JWT tokens. `expiresIn: '1d'` means tokens expire after 24 hours

### auth.controller.ts — Route Handlers

```typescript
@Controller('auth')           // All routes start with /auth
export class AuthController {
  constructor(private readonly authService: AuthService) {}  // DI: NestJS injects AuthService

  @Post('register')           // POST /auth/register
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')              // POST /auth/login
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)    // Requires valid JWT token
  @Get('profile')             // GET /auth/profile
  getProfile(@Request() req) {
    return this.authService.findById(req.user.userId);
  }
}
```

**What happens on each route:**

**POST /auth/register:**
1. NestJS sees `@Body()` and extracts the JSON body
2. The `ValidationPipe` checks the body against `RegisterDto` rules
3. If validation passes, `register()` in AuthService is called
4. If validation fails (e.g., missing email), NestJS returns a 400 error automatically

**POST /auth/login:**
1. Same validation flow
2. AuthService checks email + password against the database

**GET /auth/profile:**
1. `@UseGuards(JwtAuthGuard)` — first checks for a valid JWT in the `Authorization: Bearer <token>` header
2. If valid, the guard puts `{ userId, email, role }` on the request object
3. `@Request() req` extracts the request
4. `req.user.userId` comes from the JWT payload (set by JwtStrategy)

### auth.service.ts — Business Logic

```typescript
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)              // Inject the User repository (database access)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,  // For creating JWT tokens
  ) {}
```

**register() method:**
```typescript
async register(dto: RegisterDto) {
  // 1. Check if email already exists
  const existing = await this.userRepo.findOne({ where: { email: dto.email } });
  if (existing) throw new ConflictException('Email already registered');

  // 2. Hash password (bcrypt with 10 salt rounds)
  const hashedPassword = await bcrypt.hash(dto.password, 10);
  const user = this.userRepo.create({ ...dto, password: hashedPassword });
  await this.userRepo.save(user);

  // 3. Generate JWT and return (without password)
  const token = this.generateToken(user);
  return { user: this.sanitizeUser(user), token };
}
```

**login() method:**
```typescript
async login(dto: LoginDto) {
  // 1. Find user by email
  const user = await this.userRepo.findOne({ where: { email: dto.email } });
  if (!user) throw new UnauthorizedException('Invalid credentials');

  // 2. Compare password with hashed version in database
  const isMatch = await bcrypt.compare(dto.password, user.password);
  if (!isMatch) throw new UnauthorizedException('Invalid credentials');

  // 3. Generate JWT and return
  const token = this.generateToken(user);
  return { user: this.sanitizeUser(user), token };
}
```

**JWT Token generation:**
```typescript
private generateToken(user: User) {
  return this.jwtService.sign({
    sub: user.id,       // subject = user ID (standard JWT field)
    email: user.email,  // custom field
    role: user.role,    // custom field (customer, driver, admin)
  });
}
```

**sanitizeUser() — removes password from response:**
```typescript
private sanitizeUser(user: User) {
  const { password, ...safe } = user;  // Destructure: take password out, keep everything else
  return safe;
}
```

### user.entity.ts — Database Model

```typescript
@Entity()                    // This class = a table in PostgreSQL
export class User {
  @PrimaryGeneratedColumn()  // Auto-incrementing ID
  id: number;

  @Column({ unique: true })  // Can't have two users with same email
  email: string;

  @Column()                  // Regular column
  password: string;          // Contains bcrypt hash, NOT plain text

  @Column()
  name: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CUSTOMER })
  role: UserRole;           // 'customer' | 'driver' | 'admin'

  @CreateDateColumn()        // Automatically set on insert
  createdAt: Date;

  @UpdateDateColumn()        // Automatically set on update
  updatedAt: Date;
}

export enum UserRole {
  CUSTOMER = 'customer',
  DRIVER = 'driver',
  ADMIN = 'admin',
}
```

**TypeORM (the ORM):** An ORM (Object-Relational Mapping) lets you interact with the database using TypeScript classes instead of writing SQL. When you call `userRepo.save(user)`, TypeORM generates the SQL for you.

### jwt.strategy.ts — How JWT Tokens Are Verified

```typescript
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Get token from header
      ignoreExpiration: false,                                    // Reject expired tokens
      secretOrKey: process.env.JWT_SECRET || 'super-secret-key',  // Verify signature
    });
  }

  // Called when token is valid. Return value becomes req.user
  async validate(payload: { sub: number; email: string; role: string }) {
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
```

**Flow:**
1. User sends `Authorization: Bearer eyJhbGciOiJIUzI1NiIs...`
2. Passport extracts the token from the header
3. It verifies the signature using the secret key
4. It checks if the token is expired
5. If valid, it calls `validate()` with the decoded payload
6. Whatever `validate()` returns gets attached to `req.user`

### jwt-auth.guard.ts — Route Protector

```typescript
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

**What it does:** This is a simple guard that wraps Passport's JWT authentication. Adding `@UseGuards(JwtAuthGuard)` to a route means:
- If no token → 401 Unauthorized
- If invalid/expired token → 401 Unauthorized
- If valid token → proceed to the route handler

### DTO Files — Input Validation

**register.dto.ts:**
```typescript
export class RegisterDto {
  @IsEmail()                    // Must be a valid email format
  email: string;

  @IsString()                   // Must be a string
  @MinLength(6)                 // At least 6 characters
  password: string;

  @IsString()
  name: string;

  @IsOptional()                 // Not required
  @IsEnum(UserRole)             // If provided, must be customer | driver | admin
  role?: UserRole;
}
```

**login.dto.ts:**
```typescript
export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
```

**How validation works:**
1. Request comes in with JSON body
2. `ValidationPipe` (registered globally in main.ts) checks the body against these rules
3. If `email` is missing → returns 400 with `{ "message": ["email must be an email"], "error": "Bad Request" }`
4. If `password` is too short → returns 400 with `{ "message": ["password must be longer than or equal to 6 characters"] }`

---

## 6. User Service

**Port:** 3002
**Purpose:** Manages user profiles and saved addresses.
**Database tables:** `user_profile`, `address`
**Extra:** Redis caching for profile lookups

### user.module.ts

```typescript
@Global()                                    // Makes this module's providers available everywhere
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TypeOrmModule.forRootAsync({ ... }),
    TypeOrmModule.forFeature([UserProfile, Address]),
  ],
  controllers: [UserController],
  providers: [
    UserService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: 'REDIS_CLIENT',               // Custom provider for Redis connection
      useFactory: () => {
        const redis = new Redis({ host: '127.0.0.1', port: 6379 });
        return redis;
      },
    },
  ],
  exports: ['REDIS_CLIENT'],                // Other services can inject Redis if needed
})
```

**Custom Provider (`REDIS_CLIENT`):** NestJS allows creating custom providers. Here, we create a Redis client using the `ioredis` library. Any service in this module can inject it with `@Inject('REDIS_CLIENT')`.

### user-profile.entity.ts

```typescript
@Entity()
export class UserProfile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  userId: number;              // Links to the User in Auth service

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  avatarUrl: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => Address, (address) => address.userProfile, { cascade: true })
  addresses: Address[];        // One profile has many addresses

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

**Relationships:** `@OneToMany` means one UserProfile can have multiple Address records. When you delete a profile, `cascade: true` means all related addresses are deleted too.

### address.entity.ts

```typescript
@Entity()
export class Address {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  label: string;          // "Home", "Work", etc.

  @Column()
  street: string;

  @Column()
  city: string;

  @Column()
  state: string;

  @Column()
  zipCode: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: number;       // GPS coordinates for delivery

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: number;      // GPS coordinates for delivery

  @Column({ default: false })
  isDefault: boolean;     // Primary delivery address

  @ManyToOne(() => UserProfile, (profile) => profile.addresses)
  userProfile: UserProfile;  // Which profile this address belongs to

  @CreateDateColumn()
  createdAt: Date;
}
```

### user.service.ts — With Redis Caching

```typescript
const CACHE_TTL = 300;  // 5 minutes in seconds

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(UserProfile)
    private readonly profileRepo: Repository<UserProfile>,
    @InjectRepository(Address)
    private readonly addressRepo: Repository<Address>,
    @Inject('REDIS_CLIENT')          // Inject our custom Redis provider
    private readonly redis: Redis,
  ) {}
```

**getProfile() — with caching:**
```typescript
async getProfile(userId: number) {
  // 1. Try Redis first
  const cached = await this.cacheGet(`profile:${userId}`);
  if (cached) {
    this.logger.log(`Cache HIT for profile:${userId}`);
    return cached;
  }

  // 2. Cache miss — query database
  this.logger.log(`Cache MISS for profile:${userId}, querying DB`);
  const profile = await this.profileRepo.findOne({
    where: { userId },
    relations: ['addresses'],
  });
  if (!profile) throw new NotFoundException('Profile not found');

  // 3. Store in Redis for next time
  await this.cacheSet(`profile:${userId}`, profile);
  return profile;
}
```

**Cache-aside pattern:**
```
1. Check Redis for key "profile:1"
2. If found (HIT) → return cached data (fast, ~1ms)
3. If not found (MISS) → query PostgreSQL (~10-50ms)
4. Store result in Redis with TTL of 300 seconds
5. Return result
```

**Cache invalidation:** When a profile is updated or a new address is added, we either update the cache or delete it so it gets refreshed on the next read:

```typescript
async updateProfile(userId: number, data: Partial<UserProfile>) {
  // ... update database ...
  await this.cacheSet(`profile:${userId}`, saved);  // Update cache
}

async addAddress(userId: number, addressData: Partial<Address>) {
  // ... save address ...
  await this.redis.del(`profile:${userId}`);  // Delete stale cache
}
```

**Private helper methods:**
```typescript
private async cacheGet(key: string): Promise<any | null> {
  try {
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;  // If Redis is down, fall through to database
  }
}

private async cacheSet(key: string, value: any): Promise<void> {
  try {
    await this.redis.setex(key, CACHE_TTL, JSON.stringify(value));
  } catch (e) {
    this.logger.warn(`Redis set failed: ${e.message}`);
  }
}
```

**Why TTL 300 (5 minutes)?** User profiles don't change often. 5 minutes is a good balance between freshness and performance. If a user updates their profile, we invalidate the cache immediately anyway.

---

## 7. Order Service

**Port:** 3003
**Purpose:** Creates and tracks orders, communicates with other services.
**Database tables:** `order`, `order_item`
**Communication:** HTTP to User Service, RabbitMQ events

### order.module.ts

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    HttpModule.register({ timeout: 5000 }),     // For HTTP calls to User service
    TypeOrmModule.forRootAsync({ ... }),
    TypeOrmModule.forFeature([Order, OrderItem]),
    ClientsModule.register([{                    // RabbitMQ client
      name: 'RABBITMQ_SERVICE',
      transport: Transport.RMQ,
      options: {
        urls: ['amqp://food_delivery:food_delivery_pass@localhost:5672'],
        queue: 'order.events',
        queueOptions: { durable: true },         // Survives RabbitMQ restarts
      },
    }]),
  ],
  providers: [OrderService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
```

**HttpModule** — allows making HTTP requests to other services. Used here to call the User Service.

**ClientsModule** — creates a RabbitMQ client. We'll use it to emit events. The client connects to RabbitMQ at `localhost:5672` and uses the queue `order.events`.

### order.entity.ts

```typescript
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PREPARING = 'preparing',
  DELIVERING = 'delivering',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity()
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;           // Links to user (foreign key, but no constraint)

  @Column()
  restaurantId: number;     // Links to restaurant (Stage 2)

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number;      // Calculated from items

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];       // One order has many items

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

### order-item.entity.ts

```typescript
@Entity()
export class OrderItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  menuItemId: number;       // Links to menu item (Stage 2)

  @Column()
  name: string;             // Snapshot of item name at time of order

  @Column()
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;            // Snapshot of item price at time of order

  @ManyToOne(() => Order, (order) => order.items)
  order: Order;
}
```

**Why snapshot name and price?** If the restaurant changes the menu item name or price later, existing orders should still show what was ordered at that time. That's why we store `name` and `price` directly on the order item.

### order.service.ts

```typescript
@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
    @Inject('RABBITMQ_SERVICE')
    private readonly client: ClientProxy,
    private readonly httpService: HttpService,   // For calling User service
  ) {}
```

**create() — The Main Flow:**
```typescript
async create(dto: CreateOrderDto) {
  // STEP 1: Validate user exists (calls User Service via HTTP)
  try {
    await firstValueFrom(
      this.httpService.get(`http://localhost:3002/users/${dto.userId}/profile`),
    );
  } catch {
    throw new BadRequestException(`User ${dto.userId} not found`);
  }

  // STEP 2: Calculate total
  const totalAmount = dto.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // STEP 3: Create order in database
  const order = this.orderRepo.create({
    userId: dto.userId,
    restaurantId: dto.restaurantId,
    totalAmount,
    status: OrderStatus.PENDING,
  });
  const savedOrder = await this.orderRepo.save(order);

  // STEP 4: Create order items
  const items = dto.items.map((item) =>
    this.orderItemRepo.create({ ...item, order: savedOrder }),
  );
  savedOrder.items = await this.orderItemRepo.save(items);

  // STEP 5: Emit RabbitMQ event
  this.client.emit('order.created', {
    orderId: savedOrder.id,
    userId: savedOrder.userId,
    totalAmount: savedOrder.totalAmount,
    timestamp: new Date(),
  });

  return savedOrder;
}
```

**Service-to-Service Communication Flow:**

```
Client (Postman)
    │
    ▼
Order Service (POST /orders)
    │
    ├──► HTTP GET http://localhost:3002/users/1/profile
    │       │
    │       └──► If 404 → reject with "User not found"
    │
    ├──► Save order to PostgreSQL
    │
    └──► RabbitMQ: emit "order.created" event
            │
            ▼
        Notification Service (consumer)
            │
            └──► Log "[EMAIL] Order #1 confirmed"
```

### create-order.dto.ts — Nested Validation

```typescript
class CreateOrderItemDto {
  @IsNumber()
  menuItemId: number;

  @IsString()
  name: string;

  @IsNumber()
  @Min(1)
  quantity: number;        // Minimum 1 item

  @IsNumber()
  price: number;
}

export class CreateOrderDto {
  @IsNumber()
  userId: number;

  @IsNumber()
  restaurantId: number;

  @IsArray()                                   // Must be an array
  @ValidateNested({ each: true })              // Validate each item in the array
  @Type(() => CreateOrderItemDto)              // Tell class-transformer the type
  items: CreateOrderItemDto[];
}
```

This validates nested JSON like:
```json
{
  "userId": 1,
  "restaurantId": 1,
  "items": [
    {
      "menuItemId": 1,
      "name": "Burger",
      "quantity": 2,
      "price": 250
    }
  ]
}
```

If any item is missing `name` or has `quantity: 0`, the validation will reject the whole request.

---

## 8. Notification Service

**Port:** None (it's a microservice, not HTTP)
**Purpose:** Listens for RabbitMQ events and sends notifications (mocked as console logs)

### main.ts — Microservice Setup

```typescript
async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    NotificationModule,
    {
      transport: Transport.RMQ,                // Use RabbitMQ transport
      options: {
        urls: ['amqp://food_delivery:food_delivery_pass@localhost:5672'],
        queue: 'order.events',                 // Listen on this queue
        queueOptions: { durable: true },
      },
    },
  );

  await app.listen();
  console.log('Notification Service is listening for RabbitMQ events...');
}
```

**Difference from HTTP services:** Instead of `NestFactory.create()`, we use `NestFactory.createMicroservice()`. This doesn't start an HTTP server. It connects to RabbitMQ and waits for messages.

### notification.controller.ts

```typescript
@Controller()
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @EventPattern('order.created')       // Listen for "order.created" events
  handleOrderCreated(@Payload() data: any) {
    this.notificationService.sendOrderConfirmation(data);
  }
}
```

**How it works:**
1. When Order Service emits `order.created`, RabbitMQ delivers the message to this queue
2. NestJS calls `handleOrderCreated()` with the event data
3. The `@Payload()` decorator extracts the message body

### notification.service.ts

```typescript
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  async sendOrderConfirmation(data: { orderId: number; userId: number; totalAmount: number }) {
    // In production, this would send a real email
    this.logger.log(`[EMAIL] Order #${data.orderId} confirmed for user #${data.userId}. Total: $${data.totalAmount}`);
  }
}
```

For now, it just logs. In production, you'd integrate with SendGrid, AWS SES, or another email provider.

---

## 9. Shared Library

Located at `libs/common/`, this contains code shared across all services.

**constants.ts:**
```typescript
export const RABBITMQ_QUEUES = {
  ORDER_CREATED: 'order.created',
  PAYMENT_PROCESSED: 'payment.processed',
  DELIVERY_ASSIGNED: 'delivery.assigned',
  ORDER_DELIVERED: 'order.delivered',
};
```

**interfaces.ts** — TypeScript interfaces for shared data structures:
```typescript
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
```

---

## 10. How Services Communicate

### 1. Synchronous (HTTP/REST) — Order → User

The Order service calls the User service directly over HTTP to validate the user exists:

```
Order Service ──HTTP GET──► User Service
                             "http://localhost:3002/users/1/profile"
```

**When to use:** When you need an immediate answer (e.g., "does this user exist?").

### 2. Asynchronous (RabbitMQ) — Order → Notification

The Order service publishes an event and doesn't wait for a response:

```
Order Service ──RabbitMQ──► Notification Service
                    │
                    "order.created" event
```

**When to use:** When the notification doesn't need to block the order creation. The order is saved immediately, and the email is sent whenever the notification service gets to it.

### Why Both Patterns?

- **REST** for validation (we can't create an order without knowing the user exists)
- **Events** for side-effects (we don't need the email to be sent before the order is confirmed)

---

## 11. Rate Limiting

Each HTTP service has:
```typescript
ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])
```

This means:
- **ttl: 60000** — time window in milliseconds (60 seconds)
- **limit: 100** — maximum 100 requests per window

**Result:** Max 100 requests per minute per IP. After that, the service returns:
```json
{
  "statusCode": 429,
  "message": "ThrottlerException: Too Many Requests"
}
```

The `{ provide: APP_GUARD, useClass: ThrottlerGuard }` applies this to ALL routes in the service.

---

## 12. Redis Caching

### How Caching Works

The User service uses a **cache-aside** pattern:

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

### Cache Invalidation

The cache is updated or cleared when data changes:

| Action | What happens to cache |
|--------|---------------------|
| `GET /users/:id/profile` | Read from cache if available, else DB |
| `PATCH /users/:id/profile` | Update cache with new data |
| `POST /users/:id/addresses` | Delete cache (profile data changed) |

### Why Redis Instead of In-Memory?

- **Persistence** — Redis survives service restarts
- **Shared across instances** — if you run multiple User service instances, they share the same cache
- **TTL** — automatic expiration built in

---

## 13. Complete API Reference

### Auth Service (port 3001)

#### POST /auth/register

Create a new user account.

**Request body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "customer"
}
```

`role` is optional (defaults to "customer").

**Response (201 Created):**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "role": "customer",
    "createdAt": "2026-06-29T08:53:04.850Z",
    "updatedAt": "2026-06-29T08:53:04.850Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
- `409 Conflict` — Email already registered
- `400 Bad Request` — Validation error (missing fields, invalid email, short password)

---

#### POST /auth/login

Authenticate and get a JWT token.

**Request body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (201 Created):**
```json
{
  "user": { "id": 1, "email": "user@example.com", "name": "John Doe", "role": "customer" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
- `401 Unauthorized` — Wrong email or password

---

#### GET /auth/profile

Get the currently authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "John Doe",
  "role": "customer",
  "createdAt": "2026-06-29T08:53:04.850Z",
  "updatedAt": "2026-06-29T08:53:04.850Z"
}
```

**Errors:**
- `401 Unauthorized` — No token or invalid token

---

### User Service (port 3002)

#### POST /users/:userId/profile

Create a profile for a user.

**URL:** `POST http://localhost:3002/users/1/profile`

**Response (201 Created):**
```json
{
  "userId": 1,
  "id": 1,
  "phone": null,
  "avatarUrl": null,
  "isActive": true,
  "createdAt": "2026-06-29T10:11:45.543Z",
  "updatedAt": "2026-06-29T10:11:45.543Z"
}
```

---

#### GET /users/:userId/profile

Get a user's profile (with Redis caching).

**URL:** `GET http://localhost:3002/users/1/profile`

**Response (200 OK):** Same as create, but includes `addresses` array.

---

#### PATCH /users/:userId/profile

Update a user's profile.

**URL:** `PATCH http://localhost:3002/users/1/profile`

**Request body:** (partial update, only send what you want to change)
```json
{
  "phone": "+1234567890",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

**Response (200 OK):** Updated profile object.

---

#### POST /users/:userId/addresses

Add a delivery address.

**URL:** `POST http://localhost:3002/users/1/addresses`

**Request body:**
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

**Response (201 Created):** The address object.

---

#### GET /users/:userId/addresses

Get all addresses for a user.

**URL:** `GET http://localhost:3002/users/1/addresses`

**Response (200 OK):** Array of address objects.

---

### Order Service (port 3003)

#### POST /orders

Create a new order.

**Request body:**
```json
{
  "userId": 1,
  "restaurantId": 1,
  "items": [
    {
      "menuItemId": 1,
      "name": "Cheeseburger",
      "quantity": 2,
      "price": 250
    },
    {
      "menuItemId": 2,
      "name": "Fries",
      "quantity": 1,
      "price": 120
    }
  ]
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "userId": 1,
  "restaurantId": 1,
  "status": "pending",
  "totalAmount": 620,
  "items": [
    { "id": 1, "menuItemId": 1, "name": "Cheeseburger", "quantity": 2, "price": 250 },
    { "id": 2, "menuItemId": 2, "name": "Fries", "quantity": 1, "price": 120 }
  ],
  "createdAt": "2026-06-29T10:11:46.084Z",
  "updatedAt": "2026-06-29T10:11:46.084Z"
}
```

**Errors:**
- `400 Bad Request` — User doesn't exist, or validation error

---

#### GET /orders/:id

Get order details.

**URL:** `GET http://localhost:3003/orders/1`

**Response (200 OK):** Order object with items.

---

#### GET /orders/user/:userId

Get all orders for a user.

**URL:** `GET http://localhost:3003/orders/user/1`

**Response (200 OK):** Array of order objects (newest first).

---

#### PATCH /orders/:id/status

Update order status.

**URL:** `PATCH http://localhost:3003/orders/1/status`

**Request body:**
```json
{
  "status": "confirmed"
}
```

**Valid statuses:** `pending`, `confirmed`, `preparing`, `delivering`, `delivered`, `cancelled`

**Response (200 OK):** Updated order object.

---

## 14. How to Run Everything

### First Time Setup

```powershell
# 1. Navigate to project
cd "C:\Users\yoseph\Documents\Food Deilvery Platform"

# 2. Start Docker containers (PostgreSQL, Redis, RabbitMQ)
docker compose up -d

# 3. Install dependencies
npm install

# 4. Build all services
npx nest build auth && npx nest build user && npx nest build order && npx nest build notification

# 5. Start everything
npm run dev
```

### Every Time After

```powershell
# 1. Start Docker (if not already running)
docker compose up -d

# 2. Start all services
npm run dev
```

### Running Individual Services

```powershell
npm run start:dev auth
npm run start:dev user
npm run start:dev order
npm run start:dev notification
```

### Check If Services Are Running

```powershell
netstat -ano | Select-String ":3001 |:3002 |:3003 "
```

### Check Docker Containers

```powershell
docker ps
```

### Quick Test

```powershell
# Register a user
Invoke-WebRequest -Uri "http://localhost:3001/auth/register" -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"test@test.com","password":"password123","name":"Test User"}' `
  -UseBasicParsing

# Create an order (after registering)
Invoke-WebRequest -Uri "http://localhost:3003/orders" -Method POST `
  -ContentType "application/json" `
  -Body '{"userId":1,"restaurantId":1,"items":[{"menuItemId":1,"name":"Burger","quantity":1,"price":250}]}' `
  -UseBasicParsing
```

---

## 15. Troubleshooting

### Port Already In Use (EADDRINUSE)

```
Error: listen EADDRINUSE: address already in use :::3001
```

Old processes are still holding the ports.

**Fix:**
```powershell
# Kill all Node.js processes
taskkill /F /IM node.exe

# Or find specific PIDs
netstat -ano | Select-String ":3001 "
taskkill /F /PID <PID>
```

### RabbitMQ Connection Refused

```
Error: connect ECONNREFUSED 127.0.0.1:5672
```

Docker containers aren't running.

**Fix:**
```powershell
docker compose up -d
```

### Database Connection Refused

```
Error: connect ECONNREFUSED 127.0.0.1:5433
```

PostgreSQL container isn't running or started on a different port.

**Fix:**
- Check `docker ps` — is postgres running?
- Check your `.env` — `DB_PORT` should be `5433` (not 5432)
- Your local PostgreSQL may be using 5432. Use 5433 for Docker.

### Redis Connection Failed

```
Redis set failed: connect ECONNREFUSED 127.0.0.1:6379
```

Redis container isn't running, or caching falls through to database (gracefully handled).

**Fix:** `docker compose up -d`

### Build Errors After Changes

```powershell
npx nest build <service-name>
```

Shows TypeScript errors. The most common issue is forgetting to import something.

### npm run dev Hangs

Sometimes the first build takes long. Wait 30-60 seconds. If it hangs indefinitely, press Ctrl+C and try again after checking Docker containers are up.
