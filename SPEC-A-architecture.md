# SPEC-A: Telecom Cart Experience API - Architecture & Abstractions

## Overview
A thin, non-persistent Experience API layered on top of a mock Salesforce cart context. The API handles telecom product cart operations (add, remove, list items, apply promotions) while delegating cart persistence concerns to a simulated Salesforce backend.

## Core Principles
- **Layered Architecture**: HTTP → Controllers → Services → Domain Models → Infrastructure
- **Dependency Injection**: NestJS IoC container manages all service dependencies
- **Pure Functions**: Business logic separates concerns; cart operations are deterministic
- **In-Memory State**: No database; cart contexts stored in memory with realistic expiry
- **Test Doubles**: SalesforceCartClient mocks realistic Salesforce behavior (auth, expiry, limits)

## Architectural Layers

### 1. Presentation Layer (HTTP/Controllers)
- **Responsibility**: HTTP routing, request/response marshaling, validation
- **Technology**: NestJS Controllers, Guards, Pipes
- **Concerns**:
  - Input validation (DTOs with class-validator)
  - Error response formatting
  - HTTP status codes
  - Request context extraction (cartId, userId)

### 2. Application/Use Case Layer (Services)
- **Responsibility**: Orchestrate domain operations; manage cross-cutting concerns
- **Key Services**:
  - `CartService`: Orchestrate cart operations (add item, remove, list, checkout)
  - `CartItemService`: Manage cart items independently
  - `PricingService`: Calculate totals, taxes, promotions
  - `SalesforceCartClient`: Abstract Salesforce integration (test double)

- **Concerns**:
  - Request validation and authorization
  - Business logic orchestration
  - Error mapping
  - Transaction-like consistency

### 3. Domain Model Layer (Entities & Value Objects)
```typescript
// Cart Aggregate Root
Cart {
  id: string (cartId)
  contextId: string (Salesforce context reference)
  userId: string
  items: CartItem[]
  subtotal: Money
  tax: Money
  total: Money
  createdAt: Date
  expiresAt: Date
  status: 'ACTIVE' | 'EXPIRED' | 'CHECKED_OUT'
}

// Item in cart
CartItem {
  id: string
  productId: string
  productName: string
  sku: string
  quantity: number
  unitPrice: Money
  discount: Money
  lineTotal: Money
}

// Value Objects
Money {
  amount: number (in cents)
  currency: 'USD' | 'EUR'
}

CartContext {
  id: string
  cartId: string
  expiresAt: Date
  isExpired(): boolean
}
```

### 4. Infrastructure Layer (Stores & External Clients)
- **CartStore**: In-memory map of carts indexed by cartId
- **SalesforceCartClient (Test Double)**:
  - Simulates Salesforce API behavior
  - Manages context lifecycle (creation, expiry)
  - Enforces realistic limits (max items, context TTL: 30 min)
  - Returns realistic error codes (401, 403, 404, 409)
  - No actual HTTP calls; all in-memory

## Data Flow

```
HTTP Request
    ↓
Controller (Route + Validate)
    ↓
Service (Orchestrate)
    ↓
Domain Model (Business Logic)
    ↓
Repository/Store (Persist)
    ↓
SalesforceCartClient (External Boundary)
    ↓
Response
```

## Key Abstractions

### CartRepository
```typescript
interface CartRepository {
  save(cart: Cart): Promise<Cart>;
  findById(cartId: string): Promise<Cart | null>;
  delete(cartId: string): Promise<void>;
  findByUserId(userId: string): Promise<Cart[]>;
}
```

### SalesforceCartClient Interface
```typescript
interface ISalesforceCartClient {
  createContext(userId: string): Promise<CartContext>;
  validateContext(contextId: string): Promise<boolean>;
  getContextTTL(contextId: string): Promise<number>;
}
```

## Error Handling Strategy
- **ValidationError**: Input validation fails (HTTP 400)
- **ContextExpiredError**: Salesforce context expired (HTTP 410)
- **CartNotFoundError**: Cart doesn't exist (HTTP 404)
- **InvalidStateError**: Operation violates business rules (HTTP 409)
- **SalesforceError**: Mock client simulation errors (HTTP 502)

## Modules Organization (NestJS)
```
src/
├── cart/
│   ├── cart.module.ts
│   ├── cart.controller.ts
│   ├── services/
│   │   ├── cart.service.ts
│   │   ├── cart-item.service.ts
│   │   └── pricing.service.ts
│   ├── repositories/
│   │   └── cart.repository.ts
│   └── entities/
│       ├── cart.entity.ts
│       └── cart-item.entity.ts
├── salesforce/
│   ├── salesforce.module.ts
│   ├── clients/
│   │   └── salesforce-cart.client.ts
│   └── interfaces/
│       └── salesforce-cart.interface.ts
├── common/
│   ├── dto/
│   ├── exceptions/
│   ├── filters/
│   └── pipes/
└── app.module.ts
```

## Testing Strategy
- **Unit Tests**: Services, use cases, domain models (Jest)
- **Critical Paths**:
  - Add item to cart (with Salesforce context validation)
  - Remove item from cart (quantity logic)
  - Calculate total (pricing, tax, promotions)
  - Cart expiry detection
  - Salesforce context expiry simulation

## Non-Functional Requirements
- **Concurrency**: In-memory stores handle basic concurrent access (JavaScript single-threaded)
- **Performance**: O(n) lookups acceptable for MVP; consider indexing for scale
- **Reliability**: Error boundaries prevent cascade failures
- **Testability**: All services dependency-injected; no global state
