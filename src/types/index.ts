import type { Database } from "@/integrations/supabase/types";

export const PURCHASE_ORDER_STATUSES = ["DRAFT", "SUBMITTED", "CONFIRMED", "RECEIVED", "CANCELLED"] as const;
export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUSES)[number];

export type UserRole = 
  | "TENANT_ADMIN"
  | "CLIENT_ADMIN"
  | "VENUE_MANAGER"
  | "USER"
  | "STATION"
  | "HEAD_CHEF"
  | "SOUS_CHEF"
  | "LINE_COOK"
  | "PREP_COOK"
  | "PASTRY_CHEF"
  | "BARTENDER"
  | "HEAD_BARTENDER"
  | "BARISTA"
  | "WAITER"
  | "HEAD_WAITER"
  | "RUNNER"
  | "BUSSER"
  | "HOST"
  | "CASHIER"
  | "CLEANER"
  | "DRIVER";

export type TimesheetStatus = "PENDING" | "APPROVED" | "REJECTED";
export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";
export type AllocationRuleType = "TIME" | "REVENUE";
export type SupplierAssignmentLevel = "TENANT" | "CLIENT" | "VENUE";
export type PaymentMethod = "CASH" | "CARD" | "QRIS" | "BITCOIN" | "BANK_TRANSFER";
export type OrderStatus = "OPEN" | "SUBMITTED" | "IN_PROGRESS" | "READY" | "SERVED" | "PAID" | "CANCELLED";
export type KitchenStation = "KITCHEN" | "BAR" | "COFFEE";
export type KDSDeviceType = "MOBILE" | "MONITOR";
export type KDSDisplayLayout = "COMPACT" | "GRID" | "LIST";

export type MessageType = "ORDER_ISSUE" | "GENERAL" | "SYSTEM";
export type MessagePriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type MessageStatus = "UNREAD" | "READ" | "ARCHIVED";

export type OrderType = "DINE_IN" | "TAKEOUT" | "DELIVERY";
export type TableLocation = { x: number; y: number; table_number: string };

export interface KDSConfiguration {
  device_type: KDSDeviceType;
  display_layout: KDSDisplayLayout;
  show_timer: boolean;
  auto_advance: boolean;
  sound_alerts: boolean;
  columns?: number;
}

export interface User {
  id: string;
  tenant_id: string;
  auth_user_id?: string | null;
  name: string;
  email?: string | null;
  role: UserRole;
  phone?: string | null;
  hire_date?: string | null;
  hourly_rate?: number;
  assigned_venues: string[];
  default_venue_id?: string | null;
  pin?: string | null;
  active: boolean;
  is_station: boolean;
  hospitality_role?: string | null;
  station_type?: KitchenStation | null;
  kds_config?: KDSConfiguration;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  resource: string;
  actions: ("view" | "create" | "edit" | "delete" | "approve")[];
}

export interface RolePermissions {
  role: UserRole;
  permissions: Permission[];
  description: string;
  access_level: "SYSTEM" | "CLIENT" | "VENUE" | "SELF";
}

export type FloorPlanElementType = "table" | "seat" | "wall" | "door" | "bar" | "kitchen" | "counter";

export interface FloorPlanBaseElement {
  id: string;
  type: FloorPlanElementType;
  x: number;
  y: number;
}

export interface FloorPlanTable extends FloorPlanBaseElement {
  type: "table";
  width: number;
  height: number;
  rotation: number;
  label: string;
  seats: number;
  color?: string;
}

export interface FloorPlanSeat extends FloorPlanBaseElement {
  type: "seat";
  radius: number;
  label: string;
}

export interface FloorPlanWall extends FloorPlanBaseElement {
    type: "wall";
    width: number;
    height: number;
}

export interface FloorPlanDoor extends FloorPlanBaseElement {
    type: "door";
    width: number;
    height: number;
}

export interface FloorPlanBar extends FloorPlanBaseElement {
    type: "bar";
    width: number;
    height: number;
}

export interface FloorPlanKitchen extends FloorPlanBaseElement {
    type: "kitchen";
    width: number;
    height: number;
}

export interface FloorPlanCounter extends FloorPlanBaseElement {
    type: "counter";
    width: number;
    height: number;
}

export type FloorPlanElement = FloorPlanTable | FloorPlanSeat | FloorPlanWall | FloorPlanDoor | FloorPlanBar | FloorPlanKitchen | FloorPlanCounter;

export interface FloorPlan {
  id: string;
  venue_id: string;
  name: string;
  width_meters: number;
  height_meters: number;
  background_image_url?: string;
  elements: FloorPlanElement[];
  canvas_width: number;
  canvas_height: number;
  created_at?: string;
  updated_at?: string;
}

export interface Client {
  id: string;
  tenant_id: string;
  name: string;
  legal_name?: string;
  npwp?: string;
  billing_email: string;
  currency: string;
  management_fee_percentage: number;
  fixed_fee?: number;
  created_at: string;
  updated_at: string;
}

export interface Venue {
  id: string;
  tenant_id: string;
  client_id: string;
  name: string;
  timezone: string;
  tax_rate: number;
  service_charge_rate: number;
  kiosk_mode_enabled: boolean;
  floor_plan?: FloorPlan;
  xendit_api_key?: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  default_rate: number;
  created_at: string;
}

export interface EmployeeVenue {
  id: string;
  employee_id: string;
  venue_id: string;
  default_allocation_pct?: number;
}

export interface Shift {
  id: string;
  venue_id: string;
  employee_id: string;
  role: string;
  planned_start: string;
  planned_end: string;
}

export interface TimesheetAllocation {
  venue_id: string;
  percentage: number;
}

export interface Timesheet {
  id: string;
  user_id: string;
  venue_id: string;
  client_id: string;
  clock_in: string;
  clock_out?: string;
  breaks_min: number;
  role: string;
  hourly_rate: number;
  status: TimesheetStatus;
  approved_by?: string;
  approved_at?: string;
  allocations: TimesheetAllocation[];
  created_at: string;
  updated_at: string;
  user?: { name: string };
}

export type SupplierProduct = Database["public"]["Tables"]["supplier_products"]["Row"] & {
  supplier_name?: string;
};

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  contact_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  payment_terms?: string | null;
  tax_id?: string | null;
  notes?: string | null;
  assignment_level: SupplierAssignmentLevel;
  client_id?: string | null;
  venue_id?: string | null;
  created_at: string;
  updated_at: string;
  active: boolean;
  auto_order_enabled: boolean;
  auto_order_threshold?: number | null;
  auto_order_day?: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY' | null;
}

export interface AutoReorderRule {
  id: string;
  venue_id: string;
  product_id: string;
  supplier_id: string;
  reorder_threshold: number;
  reorder_quantity: number;
  enabled: boolean;
  schedule_enabled?: boolean;
  schedule_day?: "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
  schedule_time?: string;
  created_at: string;
}

export type PurchaseOrderItem = Database["public"]["Tables"]["purchase_order_items"]["Row"] & {
  product_name?: string;
  unit?: string;
  cost_price?: number;
  total_price?: number;
};

export type PurchaseOrder = Omit<Database["public"]["Tables"]["purchase_orders"]["Row"], "created_by" | "items"> & {
  purchase_order_items: PurchaseOrderItem[];
  supplier?: {
    name: string;
  };
  created_by: string;
};

export interface IngredientType {
  id: string;
  tenant_id: string;
  name: string;
  category: string;
  default_unit: string;
  description?: string;
}

export type InventoryItem = Database["public"]["Tables"]["inventory_items"]["Row"];

export interface RecipeComponent {
  menu_product_id: string;
  supplier_product_id: string;
  quantity_used: number;
}

export interface Recipe {
  components: RecipeComponent[];
  total_cost?: number;
  instructions?: string;
}

export type MenuProduct = Database["public"]["Tables"]["menu_products"]["Row"] & {
  recipe?: Recipe;
  total_cost?: number;
  category: string | null;
};

export type Product = MenuProduct;


export interface ManagementInvoiceLine {
  id: string;
  invoice_id: string;
  venue_id: string;
  line_type: "FEE" | "STAFF_HOURS" | "CONSUMABLES" | "GATEWAY_FEES" | "OTHER";
  description: string;
  qty: number;
  rate: number;
  amount: number;
  meta?: Record<string, unknown>;
}

export interface ManagementInvoice {
  id: string;
  client_id: string;
  period: string;
  status: InvoiceStatus;
  total: number;
  currency: string;
  lines: ManagementInvoiceLine[];
  created_at: string;
}

export interface OrderIssue {
  id: string;
  order_id: string;
  reported_by: string;
  reported_at: string;
  issue_type: "OUT_OF_STOCK" | "WRONG_ITEM" | "QUALITY_ISSUE" | "DELAY" | "OTHER";
  description: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
}

export interface Message {
  id: string;
  venue_id: string;
  type: MessageType;
  priority: MessagePriority;
  order_id?: string;
  sender_id: string;
  sender_name?: string; // For display
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  read_by?: string[];
  station?: KitchenStation;
  replies?: Message[]; // For threaded messages
}

export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"] & {
  station?: KitchenStation;
  status?: "PENDING" | "IN_PROGRESS" | "READY";
};

export type Order = Omit<Database["public"]["Tables"]["orders"]["Row"], "items"> & {
  items: OrderItem[];
  issues?: OrderIssue[];
  table_location?: {
    x: number;
    y: number;
    table_number: string;
  } | null;
  station?: KitchenStation;
  submitted_at?: string;
};


export type Payment = Database["public"]["Tables"]["payments"]["Row"];


export interface Bill {
  id: string;
  venue_id: string;
  table_number: string;
  orders: Order[];
  subtotal: number;
  tax: number;
  service_charge: number;
  total: number;
  outstanding_amount: number;
  payments: Payment[];
  status: "OPEN" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";
  created_at: string;
  closed_at?: string;
}

export interface IngredientConsumption {
  id: string;
  venue_id: string;
  ingredient_type_id: string;
  product_id: string;
  quantity_used: number;
  unit: string;
  timestamp: string;
  order_id: string;
}

export interface PendingOrderItem {
  id: string;
  venue_id: string;
  supplier_id: string;
  ingredient_type_id: string;
  supplier_product_id: string;
  product_name: string;
  accumulated_quantity: number;
  unit: string;
  unit_price: number;
  estimated_total: number;
  threshold_triggered: boolean;
  last_updated: string;
}

export interface OrderThreshold {
  id: string;
  venue_id: string;
  supplier_id: string;
  ingredient_type_id: string;
  supplier_product_id: string;
  threshold_quantity: number;
  auto_order_quantity: number;
  enabled: boolean;
  send_day?: "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
  send_time?: string;
}

export interface Tenant {
  id: string;
  name: string;
  created_at: string;
}

export interface Category {
  id: string;
  tenant_id: string;
  name: string;
  color: string;
  description?: string;
  icon?: string;
  display_order?: number;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AppContextType {
  clients: Client[];
  venues: Venue[];
  employees: Employee[];
  timesheets: Timesheet[];
  users: User[];
  bills: Bill[];
  orders: Order[];
  messages: Message[];
  pendingOrders: PendingOrderItem[];
  activeClient: Client | null;
  activeVenue: Venue | null;
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  setActiveClient: (client: Client | null) => void;
  setActiveVenue: (venue: Venue | null) => void;
  getVenuesByClient: (clientId: string) => Venue[];
  addMessage: (message: Omit<Message, "id" | "created_at" | "read_by">) => void;
  markMessageAsRead: (messageId: string, userId: string) => void;
  addOrderIssue: (orderId: string, issue: Omit<OrderIssue, "id" | "reported_at">) => void;
}
