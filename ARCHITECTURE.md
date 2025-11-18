# Architecture Visualization

## Request Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        HTTP REQUEST                              │
│        POST /api/v1/carts/{cartId}/items                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │   Validation    │
                    │ (class-validator)
                    └────────┬────────┘
                             │
                             ▼
        ┌────────────────────────────────────────┐
        │      CartController                    │
        │  - Route extraction                    │
        │  - DTO transformation                  │
        │  - HTTP status codes                   │
        └────────────────┬───────────────────────┘
                         │
                         ▼
        ┌─────────────────────────────────────────┐
        │       CartService                       │
        │  - addItemToCart()                      │
        │  - Orchestrate domain operations        │
        │  - Coordinate repositories              │
        │  - Error mapping                        │
        └────────────────┬────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼                                 ▼
┌──────────────────┐          ┌──────────────────────┐
│  CartRepository  │          │ SalesforceCartClient │
│  - get/set/save  │          │  - validateContext   │
│  (in-memory Map) │          │  - getContextTTL     │
└────────┬─────────┘          └──────────┬───────────┘
         │                               │
         ▼                               ▼
    ┌─────────┐                    [Context Check]
    │   Cart  │                    [Expiry Check]
    │ Domain  │
    │ Objects │
    └─────────┘
         │
         ▼
┌──────────────────┐
│  ProductCatalog  │
│  - getProduct()  │
│  (in-memory Map) │
└──────────────────┘
         │
         ▼
    [Create Item]
    [Add to Cart]
    [Calculate Totals]
         │
         ▼
    ┌─────────────────────────┐
    │  GlobalExceptionFilter  │
    │  - Catch errors         │
    │  - Format response      │
    │  - Correlation ID       │
    └────────────┬────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      HTTP RESPONSE 200 OK                        │
│   { item: {...}, cart: { subtotal, tax, total } }               │
└─────────────────────────────────────────────────────────────────┘
```

## Module Dependencies

```
AppModule
├── CartModule
│   ├── CartController
│   ├── CartService
│   │   ├── CartRepository (in-memory)
│   │   ├── SalesforceCartClient (injected from SalesforceModule)
│   │   ├── ProductCatalogService
│   │   └── PromotionService
│   ├── ProductCatalogService
│   ├── PromotionService
│   └── CartRepository
└── SalesforceModule
    ├── SalesforceCartClient
    └── ISalesforceCartClient (interface)
```

## Domain Model Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                        CART (Aggregate Root)                │
│                                                              │
│  - id: string                                               │
│  - userId: string                                           │
│  - contextId: string  ──┐                                   │
│  - items: CartItem[]   │  ┌──────────────────────────────┐ │
│  - status: CartStatus  │  │                              │ │
│  - promotionCode?      │  │  SALESFORCE CONTEXT (Valid  │ │
│  - promotionDiscount   │  │  Object)                     │ │
│                        │  │                              │ │
│  Methods:            │  │  - id: string                │ │
│  + addItem()         │  │  - expiresAt: Date           │ │
│  + removeItem()      │  │  - isExpired(): boolean      │ │
│  + getSubtotal()     │  │  - getRemainingTTL()        │ │
│  + getTotal()        │  │                              │ │
│  + applyPromotion()  │  │                              │ │
│  + isExpired()       │  └──────────────────────────────┘ │
│                        │                                   │
└────────────────────────┼───────────────────────────────────┘
                         │
                         │ contains
                         │ many
                         ▼
        ┌─────────────────────────────────┐
        │        CART ITEM (Entity)        │
        │                                  │
        │  - id: string                    │
        │  - productId: string             │
        │  - quantity: number              │
        │  - unitPrice: Money ─┐           │
        │  - discount: Money  ─┼─┐         │
        │                      │ │         │
        │  Methods:            │ │         │
        │  + getLineTotal()    │ │         │
        │  + updateQuantity()  │ │         │
        │  + applyDiscount()   │ │         │
        └──────────┬───────────┘ │         │
                   │              │         │
                   │ depends on   │         │
                   ▼              │         │
        ┌─────────────────────┐   │         │
        │   MONEY             │   │         │
        │   (Value Object)    │   │         │
        │                     │   │         │
        │ - amount: number    │───┘─────────┘
        │   (cents)           │
        │ - currency: string  │
        │                     │
        │ Methods:            │
        │ + add()             │
        │ + subtract()        │
        │ + multiply()        │
        │ + equals()          │
        │ + toJSON()          │
        └─────────────────────┘
```

## Error Handling Flow

```
┌──────────────────────────────────────────────┐
│         Any Error Occurs in Request          │
└────────────────────┬─────────────────────────┘
                     │
        ┌────────────┴────────────┬──────────────┐
        │                         │              │
        ▼                         ▼              ▼
   Application           HTTP               Unknown
   Exception           Exception           Exception
        │                 │                   │
        │                 │                   │
   ┌────▼─────┐      ┌────▼─────┐       ┌────▼─────┐
   │ Map to   │      │ Extract   │       │ Log &    │
   │ HTTP     │      │ Status    │       │ Wrap     │
   │ Code     │      │ Code      │       │          │
   └────┬─────┘      └────┬─────┘       └────┬─────┘
        │                 │                   │
        └─────────────────┼───────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────┐
        │  GlobalExceptionFilter              │
        │                                     │
        │  1. Generate Correlation ID (UUID)  │
        │  2. Format Error Response           │
        │  3. Set HTTP Status Code            │
        │  4. Log Error                       │
        └─────────────────┬───────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────┐
        │  Standard Error Response            │
        │  {                                  │
        │    statusCode: 404,                 │
        │    timestamp: ISO8601,              │
        │    path: "/api/v1/carts/invalid",   │
        │    message: "Cart not found",       │
        │    error: "CartNotFoundError",      │
        │    correlationId: "uuid-string"     │
        │  }                                  │
        └─────────────────────────────────────┘
```

## Data Storage Architecture

```
┌──────────────────────────────────────────────────┐
│            SalesforceCartClient                  │
│         In-Memory Context Store                  │
│                                                   │
│  contexts: Map<contextId, SalesforceContext>     │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ sfdc_ctx_uuid1: SalesforceContext       │     │
│  │ - id: "sfdc_ctx_uuid1"                  │     │
│  │ - cartId: "cart_abc123"                 │     │
│  │ - expiresAt: 2025-11-17T10:30:00Z       │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ sfdc_ctx_uuid2: SalesforceContext       │     │
│  │ - id: "sfdc_ctx_uuid2"                  │     │
│  │ - cartId: "cart_def456"                 │     │
│  │ - expiresAt: 2025-11-17T10:35:00Z       │     │
│  └─────────────────────────────────────────┘     │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│           CartRepository                         │
│         In-Memory Cart Store                     │
│                                                   │
│  carts: Map<cartId, Cart>                        │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ cart_abc123: Cart                       │     │
│  │ - id: "cart_abc123"                     │     │
│  │ - userId: "user_123"                    │     │
│  │ - contextId: "sfdc_ctx_uuid1"           │     │
│  │ - items: [CartItem, CartItem]           │     │
│  │ - status: "ACTIVE"                      │     │
│  │ - subtotal: Money(4999, "USD")          │     │
│  │ - tax: Money(425, "USD")                │     │
│  │ - total: Money(5424, "USD")             │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ cart_def456: Cart                       │     │
│  │ - id: "cart_def456"                     │     │
│  │ - userId: "user_456"                    │     │
│  │ - contextId: "sfdc_ctx_uuid2"           │     │
│  │ - items: []                             │     │
│  │ - status: "ACTIVE"                      │     │
│  └─────────────────────────────────────────┘     │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│        ProductCatalogService                     │
│      In-Memory Product Store                     │
│                                                   │
│  products: Map<productId, Product>               │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ prod_fiber_100: Product                 │     │
│  │ - id: "prod_fiber_100"                  │     │
│  │ - name: "Fiber 100 Mbps"                │     │
│  │ - price: Money(4999, "USD")             │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ prod_fiber_300: Product                 │     │
│  │ - id: "prod_fiber_300"                  │     │
│  │ - name: "Fiber 300 Mbps"                │     │
│  │ - price: Money(7999, "USD")             │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ... and more                                    │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│        PromotionService                          │
│      In-Memory Promotion Store                   │
│                                                   │
│  promotions: Map<code, Promotion>                │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ SUMMER25: Promotion                     │     │
│  │ - code: "SUMMER25"                      │     │
│  │ - discountType: "PERCENTAGE"            │     │
│  │ - discountValue: 25                     │     │
│  │ - currentUses: 127                      │     │
│  │ - maxUses: 1000                         │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ NEWUSER100: Promotion                   │     │
│  │ - code: "NEWUSER100"                    │     │
│  │ - discountType: "FIXED"                 │     │
│  │ - discountValue: 10000 (cents)          │     │
│  │ - currentUses: 234                      │     │
│  │ - maxUses: 5000                         │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
│  ... and more                                    │
└──────────────────────────────────────────────────┘
```

## Operation Timeline

```
Time  Operation                      State Changes
────  ──────────────────────────     ──────────────────────────────
 0    POST /carts (create)           ✓ Cart created (ACTIVE)
                                     ✓ Context created (30-min TTL)
                                     ✓ Empty items[]

 1    POST /carts/{id}/items         ✓ Item added to cart
 (add fiber 100)                    ✓ Subtotal calculated: $49.99
                                    ✓ Tax calculated: $4.25
                                    ✓ Total: $54.24

 2    POST /carts/{id}/items         ✓ Second item added
 (add mobile plan)                  ✓ Subtotal: $139.98
                                    ✓ Tax: $11.54
                                    ✓ Total: $151.52

 3    POST /carts/{id}/promotions    ✓ Promotion applied (SUMMER25)
 (apply SUMMER25)                   ✓ Discount: $35.00
                                    ✓ New Total: $116.52

 5    GET /carts/{id}                ✓ Context validated (not expired)
                                    ✓ All data returned

10    POST /carts/{id}/checkout      ✓ Cart marked CHECKED_OUT
                                    ✓ Order ID generated
                                    ✓ Final total locked: $116.52

20    GET /carts/{id}                ✗ Cart status: CHECKED_OUT
                                    ✗ No modifications allowed

30    Context expires                ✗ Salesforce context TTL reached
                                    ✓ Cart marked EXPIRED on next access
```

## Promotion Calculation Example

```
Initial Cart:
  Item 1: Fiber 100 Mbps × 1 @ $49.99 = $49.99
  Item 2: Mobile Premium × 1 @ $89.99 = $89.99
  ─────────────────────────────────────────────
  Subtotal: $139.98

Apply SUMMER25 (25% off):
  Discount = $139.98 × 0.25 = $34.995 ≈ $35.00
  Discounted Subtotal: $139.98 - $35.00 = $104.98

Calculate Tax:
  Tax = $104.98 × 0.0825 = $8.66
  ─────────────────────────────────────────────

Final Total:
  $104.98 (discounted subtotal)
  +   $8.66 (tax on discounted amount)
  ─────────────────────────────────────────────
  = $113.64

Savings:
  Original: $154.62 (with tax)
  Final:    $113.64 (with promotion + tax)
  Saved:    $40.98 (26%)
```
