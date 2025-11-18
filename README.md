# Telecom Cart Experience API - README

A thin, non-persistent RESTful API for managing telecom shopping carts, powered by a mock Salesforce backend. Built with NestJS, TypeScript, and in-memory storage for MVP correctness and clarity.

## Overview

This project implements a scalable, well-architected cart service for a telecom company. It demonstrates best practices in domain-driven design, dependency injection, and error handling—without the complexity of a real database or external service calls.

**Key Features:**
- Full cart lifecycle management (create, add items, apply promotions, checkout)
- Realistic Salesforce context integration (mocked with 30-minute TTL)
- Comprehensive error handling and request validation
- Domain-driven design with pure business logic
- Extensive unit tests covering critical paths
- Clean, layered architecture for easy maintenance and testing

## Architecture

See [SPEC-A-architecture.md](./SPEC-A-architecture.md) for detailed architectural design.

### Layers

```
HTTP Requests
    ↓
Controllers (Routing, Validation)
    ↓
Services (Orchestration, Business Logic)
    ↓
Domain Models (Pure Business Rules)
    ↓
Repositories (Persistence Abstraction)
    ↓
Infrastructure (External Clients)
```

### Key Abstractions

- **Cart**: Aggregate root managing items, pricing, and promotions
- **Money**: Immutable value object for monetary calculations (in cents)
- **CartItem**: Entity representing a product line in cart
- **CartService**: Primary service coordinating all cart operations
- **SalesforceCartClient**: Test double simulating Salesforce API

## API Endpoints

See [SPEC-B-api.md](./SPEC-B-api.md) for full endpoint specifications.

### Quick Reference

```
POST   /api/v1/carts                           Create cart
GET    /api/v1/carts/:cartId                   Get cart
POST   /api/v1/carts/:cartId/items             Add item
DELETE /api/v1/carts/:cartId/items/:itemId     Remove item
GET    /api/v1/carts/:cartId/items             List items
POST   /api/v1/carts/:cartId/promotions        Apply promotion
POST   /api/v1/carts/:cartId/checkout          Checkout
```

All amounts are in **cents** (100 = $1.00).

## Setup

### Prerequisites

- Node.js 20+
- npm 10+

### Installation

```bash
# Clone repository
git clone <repo-url>
cd TelecomApi

# Install dependencies
npm install
```

### Environment

Create `.env` file (optional):
```bash
PORT=3000
```

## Running the Application

### Development Mode (with hot reload)

```bash
npm run start:dev
```

Server runs on `http://localhost:3000`

### Production Mode

```bash
npm run build
npm run start:prod
```

### Debug Mode

```bash
npm run start:debug
```

Debugger listens on port 9229.

## Testing

### Run All Tests

```bash
npm test
```

### Watch Mode (re-run on changes)

```bash
npm run test:watch
```

### Coverage Report

```bash
npm run test:cov
```

Reports coverage to `./coverage` directory.

### Test Suites

- **Money.spec.ts**: Value object arithmetic operations
- **CartItem.spec.ts**: Entity lifecycle and discount logic
- **Cart.spec.ts**: Aggregate root totals and promotions
- **SalesforceCartClient.spec.ts**: Context creation and expiry
- **CartService.spec.ts**: Integration tests for all operations

## Project Structure

```
src/
├── app.module.ts                 Main NestJS module
├── main.ts                       Application bootstrap
├── cart/
│   ├── cart.module.ts           Cart feature module
│   ├── cart.controller.ts        HTTP endpoints
│   ├── services/
│   │   ├── cart.service.ts      Main orchestrator
│   │   ├── product-catalog.service.ts
│   │   └── promotion.service.ts
│   ├── repositories/
│   │   └── cart.repository.ts   In-memory store
│   └── dto/
│       └── cart.dto.ts          Request/response schemas
├── salesforce/
│   ├── salesforce.module.ts
│   ├── clients/
│   │   └── salesforce-cart.client.ts  Mock implementation
│   └── interfaces/
│       └── salesforce-cart.interface.ts
└── common/
    ├── domain/
    │   ├── cart.ts              Cart aggregate
    │   ├── cart-item.ts         Item entity
    │   ├── money.ts             Money value object
    │   └── salesforce-context.ts
    ├── exceptions/
    │   └── index.ts             Custom error types
    └── filters/
        └── global-exception.filter.ts

test/
├── common/domain/               Domain model tests
├── cart/                         Service integration tests
└── salesforce/                   Salesforce client tests
```

## Design Decisions

### 1. **In-Memory Storage**

**Decision**: Use `Map` data structures instead of a database.

**Rationale**:
- MVP focus on correctness, not persistence
- Eliminates database complexity
- All tests run instantly
- Easy to reset between requests
- O(1) lookups by cartId

**Tradeoff**: No persistence across server restarts.

### 2. **Money Value Object**

**Decision**: Represent all monetary amounts as immutable `Money` objects.

**Rationale**:
- Prevents arithmetic errors (e.g., $1.50 + $0.01 = $1.51 in cents: 150 + 1 = 151 ✓)
- Type safety (can't accidentally pass a string as price)
- Business logic lives in domain, not controllers
- Reusable across services

**Tradeoff**: Slightly more verbose than raw numbers.

### 3. **Salesforce Test Double**

**Decision**: Implement SalesforceCartClient as an in-memory test double rather than using Jest mocks.

**Rationale**:
- More realistic behavior (context expiry, TTL tracking)
- Configurable failure rate for chaos testing
- Clear separation between real and mock behavior
- Easier to reason about during integration tests

**Tradeoff**: More code, but more confidence in simulation.

### 4. **30-Minute Context TTL**

**Decision**: Salesforce contexts expire after 30 minutes.

**Rationale**:
- Matches typical session/token expiry patterns
- Prevents stale contexts from accumulating
- Realistic for API gateway behavior
- Sufficient for typical shopping sessions

### 5. **10% Salesforce Failure Rate**

**Decision**: SalesforceCartClient randomly fails 10% of create operations.

**Rationale**:
- Tests error handling without being too disruptive
- Simulates real-world service unavailability
- Forces graceful degradation patterns
- Configurable for different test scenarios

### 6. **Layered Architecture**

**Decision**: Separate concerns into Controllers → Services → Domain → Repositories.

**Rationale**:
- **Testability**: Each layer can be tested in isolation
- **Maintainability**: Changes to one layer don't cascade
- **Clarity**: Clear responsibility boundaries
- **Reusability**: Services can be used by different controllers

## Known Gaps & Future Improvements

### Authentication & Authorization
- **Current**: No auth; userId passed in request body
- **Future**: Bearer token with JWT claims
- **Why**: MVP focuses on business logic

### Persistence
- **Current**: In-memory Map storage
- **Future**: PostgreSQL with TypeORM
- **Why**: MVP doesn't require multi-server consistency

### Tax Calculation
- **Current**: Fixed 8.25% rate (California)
- **Future**: Dynamic based on shipping address
- **Why**: MVP simplification

### Rate Limiting
- **Current**: None
- **Future**: Redis-backed rate limiter
- **Why**: Not needed for MVP

### API Logging
- **Current**: Basic console logging
- **Future**: Structured logging (Winston/Pino) with correlation IDs
- **Why**: Console sufficient for development

### Monitoring
- **Current**: None
- **Future**: OpenTelemetry for traces and metrics
- **Why**: Not required for MVP

### API Documentation
- **Current**: Swagger specs in markdown
- **Future**: Auto-generated Swagger/OpenAPI from DTOs
- **Why**: Improves discoverability

### Caching
- **Current**: No caching
- **Future**: Redis for product catalog and promotions
- **Why**: In-memory product catalog sufficient for MVP

## Development Notes

### Code Patterns

#### Pure Domain Logic
All business rules live in domain models and are deterministic:
```typescript
// Good: Pure function
const total = cart.getTotal(); // Always same result given same cart

// Bad: Side effects
await cart.saveToDatabase(); // Mixes logic with persistence
```

#### Dependency Injection
All services are injectable via NestJS:
```typescript
constructor(
  private cartRepository: CartRepository,
  private salesforceClient: SalesforceCartClient,
  private promotionService: PromotionService,
) {}
```

#### Error Handling
Custom exceptions with appropriate HTTP status codes:
```typescript
if (!cart) {
  throw new CartNotFoundError(cartId); // 404
}
if (context.isExpired()) {
  throw new ContextExpiredError(); // 410
}
```

### Testing Conventions

- **AAA Pattern**: Arrange → Act → Assert
- **Single Responsibility**: Each test validates one behavior
- **Setup**: Use `beforeEach` for common setup
- **Isolation**: Tests don't depend on execution order

## Troubleshooting

### Tests Not Running

```bash
# Ensure Node modules installed
npm install

# Check TypeScript compilation
npm run build

# Run tests with verbose output
npm test -- --verbose
```

### Port Already in Use

```bash
# Use different port
PORT=3001 npm run start:dev

# Or find process using port
lsof -i :3000
kill -9 <PID>
```

### Module Not Found Errors

```bash
# Rebuild module map
npm run build

# Clear Jest cache
npm test -- --clearCache
```

## Example Usage

### Create Cart

```bash
curl -X POST http://localhost:3000/api/v1/carts \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_123",
    "marketCode": "US",
    "accountId": "acc_456"
  }'
```

### Add Item

```bash
## {cartId} is the auto generated UUID  from the above create cart post endpoint
curl -X POST http://localhost:3000/api/v1/carts/{cartId}/items \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "prod_fiber_100",
    "quantity": 1
  }'
```

### Apply Promotion

```bash
curl -X POST http://localhost:3000/api/v1/carts/{cartId}/promotions \
  -H "Content-Type: application/json" \
  -d '{
    "code": "SUMMER25"
  }'
```

### Checkout

```bash
curl -X POST http://localhost:3000/api/v1/carts/{cartId}/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "shippingAddress": {
      "street": "123 Main St",
      "city": "San Francisco",
      "state": "CA",
      "zip": "94102",
      "country": "US"
    },
    "billingAddress": {
      "street": "456 Oak Ave",
      "city": "San Francisco",
      "state": "CA",
      "zip": "94103",
      "country": "US"
    },
    "paymentMethod": "CREDIT_CARD"
  }'
```

## Performance Characteristics

- **Cart Creation**: O(1) - single Map insert + Salesforce context creation (10-50ms)
- **Add Item**: O(1) amortized - Map lookup or insert
- **List Items**: O(n) - iterate over items (negligible for <50 items)
- **Checkout**: O(n) - calculate totals
- **Promotion**: O(1) - discount calculation

For typical carts (5-10 items), all operations complete in <10ms.

## Contributing

See [PROMPTS.md](./PROMPTS.md) for architecture and design discussions.

### Code Style

```bash
# Format code
npm run format
```

## License

MIT
