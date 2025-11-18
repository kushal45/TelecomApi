# SPEC-B: Telecom Cart Experience API - Endpoint Contracts

## Base Path
```
/api/v1
```

## Core Endpoints

### 1. Create Cart
Create a new shopping cart with Salesforce context.

**Endpoint:**
```
POST /api/v1/carts
```

**Request Body:**
```json
{
  "userId": "user123",
  "marketCode": "US",
  "accountId": "acc456"
}
```

**Response (201 Created):**
```json
{
  "id": "cart_abc123",
  "userId": "user123",
  "contextId": "sfdc_ctx_xyz",
  "items": [],
  "subtotal": {
    "amount": 0,
    "currency": "USD"
  },
  "tax": {
    "amount": 0,
    "currency": "USD"
  },
  "total": {
    "amount": 0,
    "currency": "USD"
  },
  "status": "ACTIVE",
  "createdAt": "2025-11-17T10:00:00Z",
  "expiresAt": "2025-11-17T10:30:00Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid marketCode or accountId
- `502 Bad Gateway`: Salesforce context creation failed

---

### 2. Get Cart
Retrieve cart details with current state.

**Endpoint:**
```
GET /api/v1/carts/:cartId
```

**Response (200 OK):**
```json
{
  "id": "cart_abc123",
  "userId": "user123",
  "contextId": "sfdc_ctx_xyz",
  "items": [
    {
      "id": "item_001",
      "productId": "prod_fiber_100",
      "productName": "Fiber 100 Mbps",
      "sku": "FIBER-100-M",
      "quantity": 1,
      "unitPrice": {
        "amount": 4999,
        "currency": "USD"
      },
      "discount": {
        "amount": 0,
        "currency": "USD"
      },
      "lineTotal": {
        "amount": 4999,
        "currency": "USD"
      }
    }
  ],
  "subtotal": {
    "amount": 4999,
    "currency": "USD"
  },
  "tax": {
    "amount": 425,
    "currency": "USD"
  },
  "total": {
    "amount": 5424,
    "currency": "USD"
  },
  "status": "ACTIVE",
  "createdAt": "2025-11-17T10:00:00Z",
  "expiresAt": "2025-11-17T10:30:00Z"
}
```

**Error Responses:**
- `404 Not Found`: Cart doesn't exist
- `410 Gone`: Cart context expired

---

### 3. Add Item to Cart
Add a product to cart or increase quantity.

**Endpoint:**
```
POST /api/v1/carts/:cartId/items
```

**Request Body:**
```json
{
  "productId": "prod_fiber_100",
  "quantity": 1,
  "metadata": {
    "billingAddress": "123 Main St",
    "serviceType": "RESIDENTIAL"
  }
}
```

**Response (200 OK):**
```json
{
  "id": "item_001",
  "productId": "prod_fiber_100",
  "productName": "Fiber 100 Mbps",
  "sku": "FIBER-100-M",
  "quantity": 1,
  "unitPrice": {
    "amount": 4999,
    "currency": "USD"
  },
  "discount": {
    "amount": 0,
    "currency": "USD"
  },
  "lineTotal": {
    "amount": 4999,
    "currency": "USD"
  }
}
```

**Updated Cart (in response):**
```json
{
  "cartId": "cart_abc123",
  "subtotal": { "amount": 4999, "currency": "USD" },
  "tax": { "amount": 425, "currency": "USD" },
  "total": { "amount": 5424, "currency": "USD" }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid productId or quantity
- `404 Not Found`: Cart doesn't exist
- `410 Gone`: Cart context expired
- `409 Conflict`: Cart exceeded max items (50)
- `502 Bad Gateway`: Product lookup failed

---

### 4. Remove Item from Cart
Remove item or decrease quantity.

**Endpoint:**
```
DELETE /api/v1/carts/:cartId/items/:itemId
```

**Query Parameters:**
- `quantity` (optional): If provided, decreases by this amount; otherwise removes entirely

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Item removed from cart",
  "cartId": "cart_abc123",
  "subtotal": { "amount": 0, "currency": "USD" },
  "tax": { "amount": 0, "currency": "USD" },
  "total": { "amount": 0, "currency": "USD" }
}
```

**Error Responses:**
- `404 Not Found`: Cart or item doesn't exist
- `410 Gone`: Cart context expired
- `400 Bad Request`: Invalid quantity

---

### 5. List Cart Items
Get paginated list of items in cart.

**Endpoint:**
```
GET /api/v1/carts/:cartId/items
```

**Query Parameters:**
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "items": [
    {
      "id": "item_001",
      "productId": "prod_fiber_100",
      "productName": "Fiber 100 Mbps",
      "sku": "FIBER-100-M",
      "quantity": 1,
      "unitPrice": { "amount": 4999, "currency": "USD" },
      "discount": { "amount": 0, "currency": "USD" },
      "lineTotal": { "amount": 4999, "currency": "USD" }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

**Error Responses:**
- `404 Not Found`: Cart doesn't exist
- `410 Gone`: Cart context expired

---

### 6. Apply Promotion Code
Apply a discount promotion to cart.

**Endpoint:**
```
POST /api/v1/carts/:cartId/promotions
```

**Request Body:**
```json
{
  "code": "SUMMER25",
  "tier": "STANDARD"
}
```

**Response (200 OK):**
```json
{
  "promotionCode": "SUMMER25",
  "description": "25% off fiber plans",
  "discountAmount": { "amount": 1250, "currency": "USD" },
  "discountType": "PERCENTAGE",
  "discountValue": 25,
  "cartId": "cart_abc123",
  "subtotal": { "amount": 4999, "currency": "USD" },
  "discountedSubtotal": { "amount": 3749, "currency": "USD" },
  "tax": { "amount": 318, "currency": "USD" },
  "total": { "amount": 4067, "currency": "USD" }
}
```

**Error Responses:**
- `404 Not Found`: Cart doesn't exist or promotion code invalid
- `410 Gone`: Cart context expired
- `409 Conflict`: Promotion already applied or incompatible with cart

---

### 7. Checkout Cart
Finalize cart and prepare for order.

**Endpoint:**
```
POST /api/v1/carts/:cartId/checkout
```

**Request Body:**
```json
{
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
}
```

**Response (200 OK):**
```json
{
  "cartId": "cart_abc123",
  "orderId": "order_20251117_001",
  "status": "CHECKED_OUT",
  "subtotal": { "amount": 4999, "currency": "USD" },
  "tax": { "amount": 425, "currency": "USD" },
  "total": { "amount": 5424, "currency": "USD" },
  "items": 1,
  "checkoutTimestamp": "2025-11-17T10:15:00Z",
  "contextId": "sfdc_ctx_xyz"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid address or missing required fields
- `404 Not Found`: Cart doesn't exist
- `410 Gone`: Cart context expired
- `409 Conflict`: Cart is empty or already checked out

---

## Error Response Format

All error responses follow this format:

```json
{
  "statusCode": 400,
  "timestamp": "2025-11-17T10:00:00Z",
  "path": "/api/v1/carts/invalid/items",
  "message": "Cart not found",
  "error": "CartNotFoundError",
  "correlationId": "req_12345"
}
```

## Status Codes Reference

| Code | Meaning |
|------|---------|
| 200  | OK - Request succeeded |
| 201  | Created - Resource created |
| 400  | Bad Request - Invalid input |
| 404  | Not Found - Resource doesn't exist |
| 409  | Conflict - Business logic violation |
| 410  | Gone - Cart context expired |
| 502  | Bad Gateway - Salesforce service error |

## Data Models

### Money
```json
{
  "amount": 5424,
  "currency": "USD"
}
```
Note: All amounts in cents (100 = $1.00)

### CartStatus
- `ACTIVE`: Cart can be modified
- `EXPIRED`: Salesforce context expired
- `CHECKED_OUT`: Cart finalized, ready for order

### Pagination
```json
{
  "page": 1,
  "limit": 20,
  "total": 50
}
```

## Rate Limits
- No explicit rate limiting in MVP
- Salesforce context enforces 30-minute TTL

## Authentication
- Not specified in MVP; assume request context provides userId
- Future: Bearer token with JWT claim for userId
