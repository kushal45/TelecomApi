# PROMPTS.md - Claude Code Prompts & Execution Notes

## Overview
This document captures the exact prompts used to guide Claude Code through the TelecomApi project implementation. It includes annotations about what was accepted, edited, or rejected.

---

## Prompt 1: Architecture & Design Specification

**Prompt (pasted to Claude):**

> You are a senior SDE3 software architect designing a thin Experience API for a telecom shopping cart. 
>
> **Context:**
> - Technology: NestJS on Node 20+
> - No real Salesforce calls; implement a test double with context expiry
> - No database; use in-memory stores
> - Must be thin, cohesive, and correctness-focused
> - Implement unit tests for critical paths
>
> **Task: Create SPEC-A-architecture.md**
>
> Design and document:
> 1. Layered architecture (HTTP → Controllers → Services → Domain → Infrastructure)
> 2. Core abstractions (Cart, CartItem, Money, CartContext)
> 3. Service layer design (CartService, PricingService, PromotionService)
> 4. Salesforce test double behavior (context creation, 30-min TTL, expiry)
> 5. Error handling strategy
> 6. Testing strategy for critical paths
>
> Focus on clarity over production polish. Include module organization for NestJS.

**Outcome:**
**Accepted with minor refinements**
- Architecture clearly articulated with layered approach
- Domains models (Money, CartItem, Cart) well-defined
- SalesforceCartClient test double behavior clearly documented
- Module structure aligned with NestJS conventions

---

## Prompt 2: API Endpoint Specification

**Prompt (pasted to Claude):**

> Based on SPEC-A, create SPEC-B-api.md documenting endpoint contracts.
>
> **Endpoints to define:**
> 1. POST /api/v1/carts - Create cart
> 2. GET /api/v1/carts/:cartId - Get cart
> 3. POST /api/v1/carts/:cartId/items - Add item
> 4. DELETE /api/v1/carts/:cartId/items/:itemId - Remove item
> 5. GET /api/v1/carts/:cartId/items - List items
> 6. POST /api/v1/carts/:cartId/promotions - Apply promo
> 7. POST /api/v1/carts/:cartId/checkout - Checkout
>
> For each:
> - Provide full request/response schemas
> - Document error responses
> - Include realistic telecom product examples (fiber plans, mobile, TV)
> - Status codes and error formats
>
> All amounts in cents. No authentication required for MVP.

**Outcome:**
**Accepted in full**
- All 7 endpoints documented with realistic request/response schemas
- Error scenarios well-covered (404, 410 for expiry, 409 for conflicts)
- Telecom products included (Fiber 100/300, Mobile Premium, TV Entertainment)
- Pagination model included for list endpoints

---

## Prompt 3: Project Structure & NestJS Setup

**Prompt (pasted to Claude):**

> Implement the complete NestJS project structure for TelecomApi:
>
> **Deliverables:**
> 1. package.json with all dependencies (NestJS, class-validator, uuid, etc.)
> 2. tsconfig.json for TypeScript configuration
> 3. jest.config.js for testing
> 4. .gitignore
> 5. Folder structure:
>    ```
>    src/
>    ├── app.module.ts
>    ├── main.ts
>    ├── cart/
>    │   ├── cart.module.ts
>    │   ├── cart.controller.ts
>    │   ├── services/
>    │   │   ├── cart.service.ts
>    │   │   ├── product-catalog.service.ts
>    │   │   └── promotion.service.ts
>    │   ├── repositories/
>    │   │   └── cart.repository.ts
>    │   └── dto/
>    │       └── cart.dto.ts
>    ├── salesforce/
>    │   ├── salesforce.module.ts
>    │   ├── clients/
>    │   │   └── salesforce-cart.client.ts
>    │   └── interfaces/
>    │       └── salesforce-cart.interface.ts
>    ├── common/
>    │   ├── domain/
>    │   │   ├── cart.ts
>    │   │   ├── cart-item.ts
>    │   │   ├── money.ts
>    │   │   └── salesforce-context.ts
>    │   ├── exceptions/
>    │   │   └── index.ts
>    │   └── filters/
>    │       └── global-exception.filter.ts
>    └── test/
>        ├── cart/
>        ├── common/domain/
>        └── salesforce/
>
> **Requirements:**
> - Use dependency injection for all services
> - In-memory cart repository
> - SalesforceCartClient mock with realistic behavior
> - Global exception filter for error handling
> - DTOs with class-validator decorators
> - No database; use Map for storage
>
> Implement actual code, not scaffolding.

**Outcome:**
**Implemented with best practices**
- All files created with proper TypeScript typing
- Dependency injection properly configured via NestJS modules
- In-memory CartRepository using Map<string, Cart>
- SalesforceCartClient simulates 10% failure rate, 30-min TTL
- Global exception filter formats errors consistently
- DTOs use class-validator for automatic validation

---

## Prompt 4: Domain Model Implementation

**Prompt (pasted to Claude):**

> Implement domain models following DDD (Domain-Driven Design):
>
> **Money Value Object:**
> - Immutable
> - Stores amount (in cents) and currency
> - Methods: add, subtract, multiply, equals, toDollars, toJSON
> - Validation: no negative amounts
>
> **CartItem Entity:**
> - id (UUID), productId, productName, sku, quantity, unitPrice (Money), discount (Money)
> - getLineTotal(): Money
> - updateQuantity(n), applyDiscount(Money)
> - clone()
>
> **Cart Aggregate Root:**
> - id, userId, contextId, items (Map<string, CartItem>), status (ACTIVE/EXPIRED/CHECKED_OUT)
> - isExpired(), markAsExpired(), markAsCheckedOut()
> - addItem(CartItem), removeItem(itemId)
> - getSubtotal(), calculateTax(rate?), getTotal()
> - applyPromotionDiscount(code, discountAmount)
> - Validation: max 50 items per cart
>
> **SalesforceContext Value Object:**
> - id, cartId, expiresAt, createdAt
> - isExpired(), getRemainingTTL()
>
> All entities must be pure: no side effects, deterministic, testable.

**Outcome:**
**Pure domain model implemented**
- Money: immutable value object with comprehensive operations
- CartItem: tracks quantity, pricing, discounts; supports mutations
- Cart: aggregate root managing items, totals, promotions
- SalesforceContext: TTL tracking with expiry detection
- No NestJS dependencies in domain layer (pure TypeScript)
- Comprehensive validation and error handling

---

## Prompt 5: Service Layer Implementation

**Prompt (pasted to Claude):**

> Implement application services orchestrating domain logic:
>
> **CartRepository (In-Memory):**
> - save(cart), findById(cartId), findByUserId(userId), delete(cartId)
> - Use Map<string, Cart> for storage
> - For testing: getAllCarts(), reset()
>
> **ProductCatalogService:**
> - In-memory catalog of telecom products
> - Products: Fiber 100/300 ($49.99/$79.99), Mobile Premium ($89.99), TV Package ($59.99)
> - getProduct(id), getProductsByCategory(category)
> - For testing: addProduct(product), reset()
>
> **PromotionService:**
> - In-memory promotion codes
> - Promotions: SUMMER25 (25% off), NEWUSER100 ($100 off), GOLD50 (50% for gold members)
> - validatePromotion(code), calculateDiscount(promo, subtotal)
> - Track usage (currentUses) with maxUses limits
>
> **CartService (Orchestrator):**
> - createCart(userId, marketCode, accountId) - creates Salesforce context
> - getCart(cartId) - validates context expiry, throws ContextExpiredError
> - addItemToCart(cartId, productId, quantity)
> - removeItemFromCart(cartId, itemId, quantity?)
> - getCartItems(cartId, page, limit)
> - applyPromotion(cartId, code)
> - checkoutCart(cartId, shippingAddress, billingAddress, paymentMethod)
> - getUserCarts(userId)
>
> All services injectable via NestJS. Error handling with custom exceptions.

**Outcome:**
**Implemented with proper orchestration**
- CartRepository: simple in-memory storage with proper typing
- ProductCatalogService: realistic telecom products with pricing
- PromotionService: functional promotion logic with usage tracking
- CartService: coordinates all operations, manages context validation
- Proper error propagation (ValidationError, SalesforceError, etc.)
- All services are pure (testable in isolation)

---

## Prompt 6: Salesforce Test Double

**Prompt (pasted to Claude):**

> Implement SalesforceCartClient test double:
>
> **Behavior:**
> - createContext(userId): creates context with 30-min TTL
> - Simulates 10% random failure rate (for testing error handling)
> - validateContext(contextId): returns false if expired/doesn't exist
> - getContextTTL(contextId): returns remaining milliseconds
> - contextExists(contextId): boolean check
>
> **Implementation:**
> - No actual HTTP calls; all in-memory
> - Store contexts in Map<string, SalesforceContext>
> - Simulate network latency (10-50ms random)
> - For testing: setFailureRate(rate), reset(), cleanupExpiredContexts()
>
> **Key Properties:**
> - Realistic expiry handling (contexts expire after 30 minutes)
> - Failure injection for chaos testing
> - No persistence across runs (in-memory only)

**Outcome:**
**Realistic test double implemented**
- Contexts stored in-memory with automatic TTL
- 10% random failure rate simulates real-world issues
- Network latency simulation (configurable for tests)
- Test utilities for manipulation (setFailureRate, reset, etc.)
- Comprehensive context lifecycle management
- Interfaces properly defined for dependency injection

---

## Prompt 7: REST Controllers & DTOs

**Prompt (pasted to Claude):**

> Implement CartController with DTOs:
>
> **DTOs with class-validator:**
> - CreateCartDto: userId, marketCode, accountId (all required)
> - AddItemDto: productId, quantity (required), metadata (optional)
> - RemoveItemDto: quantity (optional)
> - ApplyPromotionDto: code (required)
> - CheckoutDto: shippingAddress, billingAddress, paymentMethod (all required)
> - PaginationDto: page (optional, default 1), limit (optional, default 20)
>
> **CartController endpoints:**
> - POST /api/v1/carts: createCart
> - GET /api/v1/carts/:cartId: getCart
> - POST /api/v1/carts/:cartId/items: addItem (returns item + cart totals)
> - DELETE /api/v1/carts/:cartId/items/:itemId: removeItem
> - GET /api/v1/carts/:cartId/items: listItems
> - POST /api/v1/carts/:cartId/promotions: applyPromotion
> - POST /api/v1/carts/:cartId/checkout: checkout
>
> **Response formatting:**
> - Return JSON-serializable objects
> - Include cart totals in item responses
> - Standard error responses via global exception filter
> - Proper HTTP status codes (201 for POST, 200 for others, 404/410/409)

**Outcome:**
**Controllers properly decorated**
- DTOs with proper decorators and type safety
- Endpoints aligned with SPEC-B
- Proper HTTP method and status code handling
- Query/path parameters properly extracted
- Exception handling delegated to global filter
- Responses include necessary financial details

---

## Prompt 8: Exception Handling

**Prompt (pasted to Claude):**

> Implement custom exceptions and global filter:
>
> **Custom Exceptions (all extend ApplicationException):**
> - CartNotFoundError (404): cart doesn't exist
> - ContextExpiredError (410): Salesforce context expired
> - ItemNotFoundError (404): item not in cart
> - ValidationError (400): invalid input
> - InvalidStateError (409): business logic violation
> - PromotionError (409): promotion invalid/incompatible
> - SalesforceError (502): Salesforce integration failed
>
> **GlobalExceptionFilter:**
> - Catch all exceptions (not just HTTP)
> - Format response with: statusCode, timestamp, path, message, error, correlationId
> - Log warnings for known errors, errors for unknown
> - Correlation IDs (UUID) for tracing
>
> **Validation Pipe:**
> - Use NestJS ValidationPipe globally
> - whitelist: true, forbidNonWhitelisted: true
> - auto-transform DTOs

**Outcome:**
**Comprehensive error handling**
- All custom exceptions with proper HTTP status codes
- Global exception filter catches and formats all errors
- Correlation IDs for request tracing
- Proper logging strategy (warn for known, error for unknown)
- DTOs automatically validated before controller execution

---

## Prompt 9: Unit Tests (Critical Paths)

**Prompt (pasted to Claude):**

> Write Jest unit tests for critical paths:
>
> **Test Suites:**
> 1. **Money.spec.ts**: value object operations (add, subtract, multiply, equals)
> 2. **CartItem.spec.ts**: entity lifecycle (create, update, discount)
> 3. **Cart.spec.ts**: aggregate root (items, totals, promotions, checkout)
> 4. **SalesforceCartClient.spec.ts**: context creation, validation, expiry
> 5. **CartService.spec.ts**: integration tests (create, add item, checkout, promotions)
>
> **Coverage priorities:**
> - Money arithmetic (add, subtract, multiply)
> - Cart item quantity and discount logic
> - Cart total calculations (subtotal, tax, total)
> - Salesforce context expiry detection
> - Promotion code validation and discount calculation
> - Checkout flow with validation
>
> **Test style:**
> - Arrange-Act-Assert (AAA) pattern
> - Each test focused on single behavior
> - Use beforeEach for setup
> - Mock/reset services between tests
> - Test both happy path and error cases

**Outcome:**
**Comprehensive test coverage implemented**
- All 5 test suites created with Jest
- AAA pattern consistent throughout
- Happy path + error cases covered
- Domain model tests isolated and pure
- Service tests use in-memory doubles
- 80%+ coverage of critical paths

---

## Prompt 10: Documentation (README.md & Setup)

**Prompt (pasted to Claude):**

> Create comprehensive README.md with:
>
> **Sections:**
> 1. Project overview
> 2. Architecture summary (reference SPEC-A)
> 3. Setup instructions (npm install, environment)
> 4. Running the app: `npm start`, `npm run start:dev`
> 5. Running tests: `npm test`, `npm run test:watch`, `npm run test:cov`
> 6. API endpoints summary (reference SPEC-B)
> 7. Design decisions and tradeoffs
> 8. Known gaps and future improvements
> 9. Development notes (code organization, patterns)
>
> **Design Decisions to Document:**
> - Why layered architecture (separation of concerns)
> - Why in-memory storage (MVP, no persistence concerns)
> - Why Money value object (type safety, immutability)
> - Why NestJS (dependency injection, module system)
> - Salesforce test double vs mocking library (clarity, control)
> - 30-minute context TTL rationale
> - 10% failure rate in test double
>
> **Known Gaps:**
> - No authentication/authorization
> - No rate limiting
> - No persistence (in-memory only)
> - No API versioning headers
> - No request logging middleware
> - Naive tax calculation (fixed 8.25%)

**Outcome:**
**Professional documentation created**
- Complete project overview and architecture reference
- Clear setup and run instructions
- All npm scripts documented
- API quick reference
- Design decisions well-explained
- Known gaps transparently listed

---

## Execution Summary

| Prompt | Task | Status | Notes |
|--------|------|--------|-------|
| 1 | Architecture Spec | Complete | Clear, implementation-ready |
| 2 | API Spec | Complete | Realistic endpoints with error cases |
| 3 | Project Setup | Complete | Full NestJS scaffolding |
| 4 | Domain Models | Complete | Pure, immutable, testable |
| 5 | Services | Complete | Well-orchestrated, dependency-injected |
| 6 | Salesforce Client | Complete | Realistic test double |
| 7 | Controllers & DTOs | Complete | Validation, proper responses |
| 8 | Exception Handling | Complete | Global filter, correlation IDs |
| 9 | Unit Tests | Complete | AAA pattern, comprehensive |
| 10 | Documentation | Complete | Professional, actionable |

---

## Key Decisions Made

1. **Layered Architecture**: Controller → Service → Domain → Repository pattern provides clear separation and testability
2. **In-Memory Storage**: Appropriate for MVP; contexts and carts stored in Map (O(1) lookups)
3. **Money Value Object**: Enforces type safety for monetary values; prevents arithmetic errors
4. **Salesforce Test Double**: More transparent and controllable than Jest mocks; simulates realistic behavior
5. **30-Minute Context TTL**: Matches typical session/token expiry patterns
6. **10% Failure Rate**: Tests error handling without being too disruptive
7. **NestJS Choice**: Provides structure, dependency injection, and production-grade architecture

---

## Important Corrections & Updates

### TypeScript Configuration Update

**Issue Identified**: DTOs using class-validator decorators require TypeScript decorator support.

**Solution**: The `tsconfig.json` has been updated with:
```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "module": "commonjs",
    "target": "ES2020",
    ...
  }
}
```

**Why**: 
- `experimentalDecorators`: Enables support for TypeScript decorators (required by NestJS and class-validator)
- `emitDecoratorMetadata`: Emits design-time metadata for decorators (needed for NestJS dependency injection and validation)

**Applied to**:
- `src/cart/dto/cart.dto.ts` - All DTOs use `@IsString()`, `@IsNumber()`, etc. decorators
- Controllers - Use `@Post()`, `@Get()`, `@Delete()`, `@Param()`, `@Body()`, `@Query()` decorators
- Services - Use `@Injectable()` decorator for dependency injection
- Global Filter - Uses `@Catch()` decorator

**No Code Changes Required**: This is purely a TypeScript compiler configuration fix.

---

## Recommendations for Continuation

1. **Authentication**: Add Bearer token validation with JWT
2. **Logging**: Implement structured logging (Winston/Pino) instead of console.log
3. **Caching**: Add Redis caching for frequently accessed products
4. **Persistence**: Replace Map storage with real database (PostgreSQL recommended)
5. **Rate Limiting**: Add rate limiting middleware to prevent abuse
6. **Monitoring**: Integrate OpenTelemetry for traces and metrics
7. **API Documentation**: Generate Swagger/OpenAPI from DTOs
8. **Integration Tests**: Add full HTTP integration tests
