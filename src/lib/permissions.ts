import type { UserRole, RolePermissions, PurchaseOrderStatus } from "@/types";

export const ROLE_PERMISSIONS: RolePermissions[] = [
  {
    role: "TENANT_ADMIN",
    description: "Full system administrator with access to all clients, venues, and settings",
    access_level: "SYSTEM",
    permissions: [
      { resource: "clients", actions: ["view", "create", "edit", "delete"] },
      { resource: "venues", actions: ["view", "create", "edit", "delete"] },
      { resource: "users", actions: ["view", "create", "edit", "delete", "approve"] },
      { resource: "inventory", actions: ["view", "create", "edit", "delete"] },
      { resource: "orders", actions: ["view", "create", "edit", "delete"] },
      { resource: "reports", actions: ["view"] },
      { resource: "billing", actions: ["view", "create", "edit"] },
      { resource: "timesheets", actions: ["view", "approve"] },
      { resource: "suppliers", actions: ["view", "create", "edit", "delete"] },
    ],
  },
  {
    role: "CLIENT_ADMIN",
    description: "Client owner with access to all venues under their organization",
    access_level: "CLIENT",
    permissions: [
      { resource: "venues", actions: ["view", "edit"] },
      { resource: "users", actions: ["view", "create", "edit"] },
      { resource: "inventory", actions: ["view"] },
      { resource: "orders", actions: ["view"] },
      { resource: "reports", actions: ["view"] },
      { resource: "billing", actions: ["view"] },
      { resource: "timesheets", actions: ["view", "approve"] },
      { resource: "suppliers", actions: ["view", "create", "edit"] },
    ],
  },
  {
    role: "VENUE_MANAGER",
    description: "Venue manager with full operational control of their location",
    access_level: "VENUE",
    permissions: [
      { resource: "users", actions: ["view"] },
      { resource: "inventory", actions: ["view", "create", "edit"] },
      { resource: "orders", actions: ["view", "create", "edit", "delete"] },
      { resource: "reports", actions: ["view"] },
      { resource: "timesheets", actions: ["view", "approve"] },
      { resource: "suppliers", actions: ["view"] },
    ],
  },
  {
    role: "HEAD_CHEF",
    description: "Kitchen leadership with menu and inventory management",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view", "edit"] },
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
      { resource: "suppliers", actions: ["view"] },
    ],
  },
  {
    role: "STATION",
    description: "KDS Display for Kitchen, Bar, etc. Not a real user.",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view", "edit"] },
    ],
  },
  {
    role: "SOUS_CHEF",
    description: "Senior kitchen staff with inventory access",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view"] },
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "LINE_COOK",
    description: "Kitchen staff focused on food preparation",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "PREP_COOK",
    description: "Kitchen prep staff",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "PASTRY_CHEF",
    description: "Desserts and baking specialist",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view"] },
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "HEAD_BARTENDER",
    description: "Bar operations leadership",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view", "edit"] },
      { resource: "orders", actions: ["view", "create", "edit"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "BARTENDER",
    description: "Bar service staff",
    access_level: "VENUE",
    permissions: [
      { resource: "inventory", actions: ["view"] },
      { resource: "orders", actions: ["view", "create"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "BARISTA",
    description: "Coffee and beverage specialist",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view", "create"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "HEAD_WAITER",
    description: "Front of house service leadership",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view", "create", "edit"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "WAITER",
    description: "Front of house service staff",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view", "create"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "RUNNER",
    description: "Food delivery from kitchen to tables",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "BUSSER",
    description: "Table clearing and setup",
    access_level: "VENUE",
    permissions: [
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "HOST",
    description: "Guest reception and seating",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "CASHIER",
    description: "Payment processing and checkout",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view", "edit"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "CLEANER",
    description: "Facility maintenance and cleaning",
    access_level: "VENUE",
    permissions: [
      { resource: "timesheets", actions: ["view"] },
    ],
  },
  {
    role: "DRIVER",
    description: "Delivery and transportation",
    access_level: "VENUE",
    permissions: [
      { resource: "orders", actions: ["view"] },
      { resource: "timesheets", actions: ["view"] },
    ],
  },
];

export function hasPermission(
  role: UserRole,
  resource: string,
  action: "view" | "create" | "edit" | "delete" | "approve"
): boolean {
  const rolePerms = ROLE_PERMISSIONS.find((rp) => rp.role === role);
  if (!rolePerms) return false;

  const resourcePerm = rolePerms.permissions.find((p) => p.resource === resource);
  if (!resourcePerm) return false;

  return resourcePerm.actions.includes(action);
}

export function getRolesByAccessLevel(level: "SYSTEM" | "CLIENT" | "VENUE" | "SELF"): UserRole[] {
  return ROLE_PERMISSIONS
    .filter((rp) => rp.access_level === level)
    .map((rp) => rp.role);
}

export function getRoleDisplayName(role: UserRole): string {
  return role
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

export const getPOStatusConfig = (status: PurchaseOrderStatus) => {
  switch (status) {
    case 'DRAFT': return { label: 'Draft', variant: 'outline', className: 'text-muted-foreground', icon: 'Clock' };
    case 'SUBMITTED': return { label: 'Submitted', variant: 'secondary', className: 'bg-blue-500/10 text-blue-600', icon: 'Send' };
    case 'CONFIRMED': return { label: 'Confirmed', variant: 'secondary', className: 'bg-yellow-500/10 text-yellow-600', icon: 'Clock' };
    case 'RECEIVED': return { label: 'Received', variant: 'secondary', className: 'bg-green-500/10 text-green-600', icon: 'CheckCircle' };
    case 'CANCELLED': return { label: 'Cancelled', variant: 'destructive', className: '', icon: 'XCircle' };
    default: return { label: 'Unknown', variant: 'outline', className: '', icon: 'Clock' };
  }
};
