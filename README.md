# E-Commerce API — Bun + Elysia

Production-ready REST API built with **Bun** runtime and **Elysia** framework using a modular MVC + Service + Repository architecture.

## Stack

| Layer | Tech |
|---|---|
| Runtime | Bun 1.x |
| Framework | Elysia 1.x |
| Database | SQLite via `bun:sqlite` |
| Auth | JWT via `@elysiajs/jwt` |
| Docs | Swagger via `@elysiajs/swagger` |
| Validation | Elysia `t` (TypeBox) |
| Testing | `bun:test` (Jest-compatible) |

## Project structure

```
src/
├── index.ts                          # App entry, plugin registration
├── config/
│   ├── database.ts                   # SQLite connection + migrations
│   ├── env.ts                        # Typed config from Bun.env
│   └── seed.ts                       # Dev seed data
├── common/
│   ├── middleware/
│   │   └── auth.middleware.ts        # JWT + role guards (Elysia plugins)
│   ├── plugins/
│   │   ├── error-handler.plugin.ts   # Global error handling
│   │   └── logger.plugin.ts          # Request/response logging
│   ├── types/
│   │   └── api.types.ts              # Shared types, pagination helpers
│   └── utils/
│       ├── base.repository.ts        # Generic CRUD base class
│       └── errors.ts                 # AppError with status codes
└── modules/
    ├── users/
    │   ├── model/user.model.ts
    │   ├── dto/user.dto.ts           # Elysia t schemas (validation + Swagger)
    │   ├── repository/user.repository.ts
    │   ├── service/user.service.ts
    │   └── controller/user.controller.ts
    ├── products/          # Same structure
    ├── orders/            # Same structure
    └── cart/              # Same structure (in-memory store)

tests/
├── unit/
│   ├── user.service.test.ts
│   ├── product.service.test.ts
│   └── cart.service.test.ts
└── integration/
    └── api.test.ts                   # Uses app.handle() — no network needed
```

## Quick start

```bash
# 1. Install deps (10-25x faster than npm)
bun install

# 2. Configure environment
cp .env .env.local
# Edit .env.local as needed

# 3. Seed test data
bun run db:seed

# 4. Start dev server with hot reload
bun run dev
```

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /health | — | Health check |
| **Users** |
| POST | /api/users/register | — | Register |
| POST | /api/users/login | — | Login → JWT |
| GET | /api/users/me | JWT | My profile |
| PATCH | /api/users/me | JWT | Update profile |
| GET | /api/users | JWT+Admin | List all users |
| DELETE | /api/users/:id | JWT+Admin | Delete user |
| **Products** |
| GET | /api/products | — | List + filter |
| GET | /api/products/categories | — | Category list |
| GET | /api/products/:id | — | Get product |
| POST | /api/products | JWT+Admin | Create product |
| PATCH | /api/products/:id | JWT+Admin | Update product |
| DELETE | /api/products/:id | JWT+Admin | Soft delete |
| **Cart** |
| GET | /api/cart | JWT | Get my cart |
| POST | /api/cart/items | JWT | Add item |
| PATCH | /api/cart/items/:productId | JWT | Update quantity |
| DELETE | /api/cart/items/:productId | JWT | Remove item |
| DELETE | /api/cart | JWT | Clear cart |
| **Orders** |
| POST | /api/orders | JWT | Place order |
| GET | /api/orders/my | JWT | My orders |
| GET | /api/orders/:id | JWT | Get order |
| DELETE | /api/orders/:id/cancel | JWT | Cancel order |
| GET | /api/orders | JWT+Admin | All orders |
| PATCH | /api/orders/:id/status | JWT+Admin | Update status |

## Testing

```bash
bun test                  # all tests
bun test --watch          # watch mode
bun test --coverage       # coverage
bun test tests/unit       # unit only
bun test tests/integration # integration only
```

Integration tests use `app.handle(request)` — no server needed, no ports.

## Key patterns

### Module anatomy
Each module is fully self-contained: `model → dto → repository → service → controller`

### Repository
Extends `BaseRepository<T>` for free `findById`, `findAll`, `delete`, `exists`.
Module repos add domain-specific queries.

### Service
Pure business logic. No Elysia, no HTTP. Throws `AppError` with status codes.
Easily unit-testable with mocked repositories.

### Controller
Elysia plugin (`new Elysia({ prefix, tags })`). Composes guards, validates I/O with `t` schemas,
calls service, returns `ok()` wrapper. Swagger docs inline via `detail:`.

### Auth guards
Three composable Elysia plugins:
- `jwtPlugin` — signs/verifies tokens
- `authGuard` — requires valid JWT, injects `user` into context
- `adminGuard` — additionally checks `role === 'admin'`

## Test accounts (after seed)
| Role | Email | Password |
|---|---|---|
| Admin | admin@ecom.dev | admin123 |
| Customer | customer@ecom.dev | customer123 |
