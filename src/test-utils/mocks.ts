import { vi } from 'vitest';
import type { User, Venue, Client, Order, OrderItem } from '@/types';

// Mock data factories
export const createMockUser = (overrides?: Partial<User>): User => ({
  id: 'user-1',
  tenant_id: 'tenant-1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'USER',
  assigned_venues: ['venue-1'],
  active: true,
  is_station: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockVenue = (overrides?: Partial<Venue>): Venue => ({
  id: 'venue-1',
  tenant_id: 'tenant-1',
  client_id: 'client-1',
  name: 'Test Venue',
  timezone: 'Asia/Jakarta',
  tax_rate: 10,
  service_charge_rate: 5,
  kiosk_mode_enabled: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockClient = (overrides?: Partial<Client>): Client => ({
  id: 'client-1',
  tenant_id: 'tenant-1',
  name: 'Test Client',
  billing_email: 'billing@example.com',
  currency: 'IDR',
  management_fee_percentage: 10,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockOrderItem = (overrides?: Partial<OrderItem>): OrderItem => ({
  id: 'item-1',
  order_id: 'order-1',
  menu_product_id: 'product-1',
  name: 'Test Item',
  quantity: 1,
  unit_price: 50000,
  total_price: 50000,
  notes: '',
  created_at: new Date().toISOString(),
  ...overrides,
});

export const createMockOrder = (overrides?: Partial<Order>): Order => ({
  id: 'order-1',
  venue_id: 'venue-1',
  order_number: 'ORD-001',
  order_type: 'DINE_IN',
  table_number: 'T1',
  status: 'OPEN',
  guest_count: 2,
  items: [],
  subtotal: 100000,
  tax: 10000,
  service_charge: 5000,
  total: 115000,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

// Mock Supabase client
export const createMockSupabaseClient = () => ({
  from: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    like: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
  })),
  auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    signIn: vi.fn().mockResolvedValue({ data: null, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ data: null, error: null }),
  },
  channel: vi.fn(() => ({
    on: vi.fn().mockReturnThis(),
    subscribe: vi.fn(),
  })),
  removeChannel: vi.fn(),
});

// Helper to wait for async operations
export const waitForAsync = () => new Promise((resolve) => setTimeout(resolve, 0));

