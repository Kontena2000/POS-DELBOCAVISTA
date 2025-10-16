/**
 * Zod validation schemas for API requests
 */

import { z } from 'zod';

// ==================== ORDERS ====================

export const createOrderSchema = z.object({
  venue_id: z.string().uuid(),
  order_type: z.enum(['DINE_IN', 'TAKEOUT', 'DELIVERY']),
  table_number: z.string().optional(),
  guest_count: z.number().int().min(1).max(100).optional(),
  items: z.array(
    z.object({
      menu_product_id: z.string().uuid(),
      name: z.string().min(1),
      quantity: z.number().int().min(1),
      unit_price: z.number().min(0),
      total_price: z.number().min(0),
      notes: z.string().optional(),
      station: z.enum(['KITCHEN', 'BAR', 'COFFEE']).optional(),
    })
  ).min(1, 'Order must have at least one item'),
  subtotal: z.number().min(0),
  tax: z.number().min(0),
  service_charge: z.number().min(0),
  total: z.number().min(0),
  table_location: z.object({
    x: z.number(),
    y: z.number(),
    table_number: z.string(),
  }).optional(),
});

export const updateOrderSchema = z.object({
  status: z.enum(['OPEN', 'SUBMITTED', 'IN_PROGRESS', 'READY', 'SERVED', 'PAID', 'CANCELLED']).optional(),
  guest_count: z.number().int().min(1).max(100).optional(),
  items: z.array(
    z.object({
      menu_product_id: z.string().uuid(),
      name: z.string().min(1),
      quantity: z.number().int().min(1),
      unit_price: z.number().min(0),
      total_price: z.number().min(0),
      notes: z.string().optional(),
      station: z.enum(['KITCHEN', 'BAR', 'COFFEE']).optional(),
    })
  ).optional(),
  subtotal: z.number().min(0).optional(),
  tax: z.number().min(0).optional(),
  service_charge: z.number().min(0).optional(),
  total: z.number().min(0).optional(),
});

// ==================== PAYMENTS ====================

export const createPaymentSchema = z.object({
  order_id: z.string().uuid(),
  venue_id: z.string().uuid(),
  amount: z.number().min(0.01),
  payment_method: z.enum(['CASH', 'CARD', 'QRIS', 'BITCOIN', 'BANK_TRANSFER']),
  reference_number: z.string().optional(),
  notes: z.string().optional(),
  tip_amount: z.number().min(0).optional(),
});

// ==================== MENU PRODUCTS ====================

export const createMenuProductSchema = z.object({
  venue_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  price: z.number().min(0),
  category: z.string().optional(),
  image_url: z.string().url().optional(),
  available: z.boolean().default(true),
  station: z.enum(['KITCHEN', 'BAR', 'COFFEE']).optional(),
  prep_time_minutes: z.number().int().min(0).optional(),
});

export const updateMenuProductSchema = createMenuProductSchema.partial().omit({ venue_id: true });

// ==================== INVENTORY ====================

export const createInventoryItemSchema = z.object({
  venue_id: z.string().uuid(),
  supplier_product_id: z.string().uuid(),
  quantity: z.number().min(0),
  unit: z.string().min(1),
  min_quantity: z.number().min(0).optional(),
  max_quantity: z.number().min(0).optional(),
  location: z.string().optional(),
});

export const updateInventoryQuantitySchema = z.object({
  quantity: z.number(),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

// ==================== SUPPLIERS ====================

export const createSupplierSchema = z.object({
  tenant_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  contact_name: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  payment_terms: z.string().optional(),
  tax_id: z.string().optional(),
  notes: z.string().optional(),
  assignment_level: z.enum(['TENANT', 'CLIENT', 'VENUE']),
  client_id: z.string().uuid().optional(),
  venue_id: z.string().uuid().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial().omit({ tenant_id: true });

// ==================== PURCHASE ORDERS ====================

export const createPurchaseOrderSchema = z.object({
  venue_id: z.string().uuid(),
  supplier_id: z.string().uuid(),
  expected_delivery_date: z.string().datetime().optional(),
  notes: z.string().optional(),
  items: z.array(
    z.object({
      supplier_product_id: z.string().uuid(),
      quantity: z.number().min(0.01),
      unit_price: z.number().min(0),
    })
  ).min(1, 'Purchase order must have at least one item'),
});

export const updatePurchaseOrderStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SUBMITTED', 'CONFIRMED', 'RECEIVED', 'CANCELLED']),
  notes: z.string().optional(),
});

// ==================== USERS ====================

export const createUserSchema = z.object({
  tenant_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  email: z.string().email().optional(),
  role: z.enum([
    'TENANT_ADMIN',
    'CLIENT_ADMIN',
    'VENUE_MANAGER',
    'USER',
    'STATION',
    'HEAD_CHEF',
    'SOUS_CHEF',
    'LINE_COOK',
    'PREP_COOK',
    'PASTRY_CHEF',
    'BARTENDER',
    'HEAD_BARTENDER',
    'BARISTA',
    'WAITER',
    'HEAD_WAITER',
    'RUNNER',
    'BUSSER',
    'HOST',
    'CASHIER',
    'CLEANER',
    'DRIVER',
  ]),
  phone: z.string().optional(),
  hourly_rate: z.number().min(0).optional(),
  assigned_venues: z.array(z.string().uuid()),
  pin: z.string().length(4).regex(/^\d+$/).optional(),
  is_station: z.boolean().default(false),
  station_type: z.enum(['KITCHEN', 'BAR', 'COFFEE']).optional(),
});

export const updateUserSchema = createUserSchema.partial().omit({ tenant_id: true });

// ==================== VENUES ====================

export const createVenueSchema = z.object({
  tenant_id: z.string().uuid(),
  client_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  timezone: z.string(),
  tax_rate: z.number().min(0).max(100),
  service_charge_rate: z.number().min(0).max(100),
  kiosk_mode_enabled: z.boolean().default(false),
});

export const updateVenueSchema = createVenueSchema.partial().omit({ tenant_id: true });

// ==================== MESSAGES ====================

export const createMessageSchema = z.object({
  venue_id: z.string().uuid(),
  type: z.enum(['ORDER_ISSUE', 'GENERAL', 'SYSTEM']),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
  order_id: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  station: z.enum(['KITCHEN', 'BAR', 'COFFEE']).optional(),
});

// ==================== COMMON ====================

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

// Type inference helpers
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type CreateMenuProductInput = z.infer<typeof createMenuProductSchema>;
export type UpdateMenuProductInput = z.infer<typeof updateMenuProductSchema>;
export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;
export type UpdateInventoryQuantityInput = z.infer<typeof updateInventoryQuantitySchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePurchaseOrderStatusInput = z.infer<typeof updatePurchaseOrderStatusSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateVenueInput = z.infer<typeof createVenueSchema>;
export type UpdateVenueInput = z.infer<typeof updateVenueSchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

