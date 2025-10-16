# API Documentation

This document describes the API layer structure, usage, and best practices.

## Overview

The API follows RESTful principles with:
- **Standardized responses** - Consistent success/error format
- **Input validation** - Zod schema validation
- **Error handling** - Comprehensive error codes and messages
- **Type safety** - Full TypeScript support

## Base URL

```
Development: http://localhost:3000/api
Production: https://your-domain.com/api
```

## Response Format

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2025-01-15T10:30:00Z",
    "page": 1,
    "limit": 20,
    "total": 100,
    "hasMore": true
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "field": "email",
    "details": { ... }
  }
}
```

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Input validation failed |
| `INVALID_INPUT` | 400 | Invalid request data |
| `UNAUTHORIZED` | 401 | Authentication required |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource already exists |
| `BUSINESS_LOGIC_ERROR` | 422 | Business rule violation |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

## API Endpoints

### Orders

#### List Orders

```http
GET /api/orders
```

**Query Parameters:**
- `venue_id` (string, optional) - Filter by venue
- `status` (string, optional) - Filter by status
- `order_type` (string, optional) - DINE_IN, TAKEOUT, or DELIVERY
- `page` (number, optional) - Page number (default: 1)
- `limit` (number, optional) - Items per page (default: 20)

**Example:**

```bash
curl -X GET "http://localhost:3000/api/orders?venue_id=123&status=OPEN&page=1&limit=10"
```

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "order-123",
      "venue_id": "venue-456",
      "order_type": "DINE_IN",
      "table_number": "T5",
      "status": "OPEN",
      "guest_count": 4,
      "items": [...],
      "subtotal": 150000,
      "tax": 15000,
      "service_charge": 7500,
      "total": 172500,
      "created_at": "2025-01-15T10:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "hasMore": true
  }
}
```

#### Create Order

```http
POST /api/orders
```

**Request Body:**

```json
{
  "venue_id": "venue-123",
  "order_type": "DINE_IN",
  "table_number": "T5",
  "guest_count": 4,
  "items": [
    {
      "menu_product_id": "prod-1",
      "name": "Nasi Goreng",
      "quantity": 2,
      "unit_price": 45000,
      "total_price": 90000,
      "notes": "No chili",
      "station": "KITCHEN"
    }
  ],
  "subtotal": 90000,
  "tax": 9000,
  "service_charge": 4500,
  "total": 103500
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "order-new-123",
    "venue_id": "venue-123",
    "order_type": "DINE_IN",
    ...
  }
}
```

#### Get Order

```http
GET /api/orders/:id
```

#### Update Order

```http
PATCH /api/orders/:id
```

**Request Body (all fields optional):**

```json
{
  "status": "SUBMITTED",
  "guest_count": 5,
  "items": [...]
}
```

#### Delete Order

```http
DELETE /api/orders/:id
```

### Payments

#### List Payments

```http
GET /api/payments
```

**Query Parameters:**
- `order_id` (string, optional)
- `venue_id` (string, optional)
- `payment_method` (string, optional)
- `page`, `limit` (pagination)

#### Create Payment

```http
POST /api/payments
```

**Request Body:**

```json
{
  "order_id": "order-123",
  "venue_id": "venue-456",
  "amount": 172500,
  "payment_method": "CARD",
  "reference_number": "TXN-12345",
  "tip_amount": 10000,
  "notes": "Visa ending in 1234"
}
```

## Using the API

### From Frontend (Client-Side)

```typescript
import type { ApiResponse } from '@/lib/api/types';
import type { Order } from '@/types';

async function createOrder(orderData: CreateOrderInput) {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderData),
  });

  const result: ApiResponse<Order> = await response.json();

  if (!result.success) {
    throw new Error(result.error?.message || 'Failed to create order');
  }

  return result.data;
}
```

### With Error Handling

```typescript
import { ApiErrorCode } from '@/lib/api/types';

try {
  const order = await createOrder(orderData);
  console.log('Order created:', order);
} catch (error) {
  const apiError = error as ApiResponse;
  
  switch (apiError.error?.code) {
    case ApiErrorCode.VALIDATION_ERROR:
      alert(`Validation error: ${apiError.error.message}`);
      break;
    case ApiErrorCode.INSUFFICIENT_INVENTORY:
      alert('Item out of stock');
      break;
    default:
      alert('An error occurred');
  }
}
```

### From External Services

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "venue_id": "venue-123",
    "order_type": "DINE_IN",
    "table_number": "T5",
    "items": [...]
  }'
```

## Creating New API Routes

### Step 1: Define Validation Schema

In `src/lib/api/validations.ts`:

```typescript
export const createWidgetSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  price: z.number().min(0),
  active: z.boolean().default(true),
});

export type CreateWidgetInput = z.infer<typeof createWidgetSchema>;
```

### Step 2: Create API Route

In `src/pages/api/widgets/index.ts`:

```typescript
import type { NextApiRequest, NextApiResponse } from 'next';
import {
  withApiHandler,
  successResponse,
  checkMethod,
  validateRequestBody,
  handleValidationError,
} from '@/lib/api/utils';
import { createWidgetSchema } from '@/lib/api/validations';
import { HttpStatus } from '@/lib/api/types';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    // Validate input
    const validation = validateRequestBody(createWidgetSchema, req.body);
    
    if (!validation.success) {
      handleValidationError(res, validation.errors);
      return;
    }

    const widgetData = validation.data;

    // Your business logic here
    const widget = await createWidget(widgetData);

    successResponse(res, widget, HttpStatus.CREATED);
    return;
  }

  checkMethod(req, res, ['POST']);
}

export default withApiHandler(handler);
```

### Step 3: Add Types

In `src/types/index.ts`:

```typescript
export interface Widget {
  id: string;
  name: string;
  description?: string;
  price: number;
  active: boolean;
  created_at: string;
}
```

## Validation

All request bodies are validated using Zod schemas. Common validations:

```typescript
// Required string
name: z.string().min(1)

// Optional string
description: z.string().optional()

// Email
email: z.string().email()

// UUID
id: z.string().uuid()

// Number with constraints
price: z.number().min(0).max(1000000)

// Integer
quantity: z.number().int().min(1)

// Enum
status: z.enum(['ACTIVE', 'INACTIVE'])

// Date
date: z.string().datetime()

// Array
items: z.array(z.object({...})).min(1)

// Nested object
address: z.object({
  street: z.string(),
  city: z.string(),
})

// Default value
active: z.boolean().default(true)
```

## Error Handling

### Automatic Error Handling

All routes wrapped with `withApiHandler` automatically catch errors:

```typescript
export default withApiHandler(handler);
```

### Manual Error Responses

```typescript
import { errorResponse, createApiError, ApiErrorCode, HttpStatus } from '@/lib/api/utils';

errorResponse(
  res,
  createApiError(
    ApiErrorCode.NOT_FOUND,
    'Widget not found',
    { widget_id: id }
  ),
  HttpStatus.NOT_FOUND
);
```

### Business Logic Errors

```typescript
if (!isInStock(product)) {
  errorResponse(
    res,
    createApiError(
      ApiErrorCode.INSUFFICIENT_INVENTORY,
      'Product is out of stock',
      { product_id: product.id }
    ),
    HttpStatus.UNPROCESSABLE_ENTITY
  );
  return;
}
```

## Pagination

### Request

```typescript
GET /api/orders?page=2&limit=50
```

### Implementation

```typescript
import { getPaginationParams } from '@/lib/api/utils';

const { page, limit, offset } = getPaginationParams(req);

const query = supabase
  .from('orders')
  .select('*', { count: 'exact' })
  .range(offset, offset + limit - 1);
```

### Response

```typescript
successResponse(res, data, HttpStatus.OK, {
  page,
  limit,
  total: count || 0,
  hasMore: count ? offset + limit < count : false,
});
```

## Filtering

### Query Parameters

```typescript
GET /api/orders?venue_id=123&status=OPEN&order_type=DINE_IN
```

### Implementation

```typescript
const { venue_id, status, order_type } = req.query;

let query = supabase.from('orders').select('*');

if (venue_id) {
  query = query.eq('venue_id', venue_id as string);
}
if (status) {
  query = query.eq('status', status as string);
}
```

## Authentication

To add authentication to routes:

```typescript
import { requireAuth } from '@/lib/api/utils';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Require authentication
  const userId = requireAuth(req, res);
  if (!userId) return; // Response already sent

  // Continue with authenticated user
  // ...
}
```

## Rate Limiting

Basic rate limiting helper:

```typescript
import { rateLimit } from '@/lib/api/utils';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const identifier = req.headers['x-forwarded-for'] || 'unknown';
  
  if (!rateLimit(identifier as string, 100, 60000)) {
    errorResponse(
      res,
      createApiError(ApiErrorCode.FORBIDDEN, 'Rate limit exceeded'),
      HttpStatus.FORBIDDEN
    );
    return;
  }

  // Continue...
}
```

## Testing API Routes

### Unit Tests

```typescript
import { createMocks } from 'node-mocks-http';
import handler from '@/pages/api/orders/index';

describe('POST /api/orders', () => {
  it('should create an order', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        venue_id: 'venue-123',
        order_type: 'DINE_IN',
        items: [...],
        total: 100000,
      },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(201);
    const data = JSON.parse(res._getData());
    expect(data.success).toBe(true);
    expect(data.data.id).toBeDefined();
  });

  it('should return validation error for invalid input', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        // Missing required fields
      },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(400);
    const data = JSON.parse(res._getData());
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });
});
```

### Integration Tests

```bash
# Using curl
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d @test-data/order.json

# Using httpie
http POST localhost:3000/api/orders < test-data/order.json
```

## Best Practices

### 1. Always Validate Input

```typescript
// ✅ Good
const validation = validateRequestBody(schema, req.body);
if (!validation.success) {
  handleValidationError(res, validation.errors);
  return;
}

// ❌ Bad
const data = req.body; // No validation
```

### 2. Use Type-Safe Responses

```typescript
// ✅ Good
successResponse<Order>(res, order, HttpStatus.CREATED);

// ❌ Bad
res.status(201).json(order);
```

### 3. Handle Errors Consistently

```typescript
// ✅ Good - Use error wrapper
export default withApiHandler(handler);

// ❌ Bad - Manual try-catch everywhere
try {
  // ...
} catch (error) {
  res.status(500).json({ error: 'Something went wrong' });
}
```

### 4. Return Proper HTTP Status Codes

```typescript
// Create → 201
successResponse(res, data, HttpStatus.CREATED);

// Update → 200
successResponse(res, data, HttpStatus.OK);

// Delete → 200 or 204
successResponse(res, { deleted: true }, HttpStatus.OK);

// Not Found → 404
errorResponse(res, error, HttpStatus.NOT_FOUND);
```

### 5. Add Meaningful Error Context

```typescript
// ✅ Good
createApiError(
  ApiErrorCode.INSUFFICIENT_INVENTORY,
  'Product is out of stock',
  {
    product_id: product.id,
    requested: quantity,
    available: product.stock,
  }
);

// ❌ Bad
createApiError(ApiErrorCode.BUSINESS_LOGIC_ERROR, 'Error');
```

### 6. Use Transactions for Multi-Step Operations

```typescript
// When creating order with items
const { data: order } = await supabase.from('orders').insert(...);
const { error: itemsError } = await supabase.from('order_items').insert(...);

if (itemsError) {
  // Rollback
  await supabase.from('orders').delete().eq('id', order.id);
  throw itemsError;
}
```

## Performance Tips

1. **Use select() efficiently** - Only fetch fields you need
2. **Add indexes** - For frequently filtered columns
3. **Implement caching** - For expensive queries
4. **Use pagination** - Never fetch all records
5. **Batch operations** - When creating multiple records

## Security

1. **Validate all input** - Never trust client data
2. **Sanitize output** - Prevent XSS
3. **Use parameterized queries** - Prevent SQL injection (Supabase does this)
4. **Implement rate limiting** - Prevent abuse
5. **Log suspicious activity** - Monitor errors and failed auth

## Monitoring

Errors are automatically sent to Sentry. Add custom tracking:

```typescript
import { trackEvent } from '@/lib/sentry';

trackEvent('order_created', {
  order_id: order.id,
  total: order.total,
  venue_id: order.venue_id,
});
```

## Resources

- [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)
- [Zod Documentation](https://zod.dev/)
- [Supabase API](https://supabase.com/docs/reference/javascript/introduction)
- [REST API Best Practices](https://restfulapi.net/)

