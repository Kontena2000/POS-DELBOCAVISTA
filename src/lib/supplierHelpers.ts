import {
  PurchaseOrder,
  Supplier,
  SupplierProduct,
  PURCHASE_ORDER_STATUSES,
  type PurchaseOrderStatus,
} from '@/types';

export interface PurchaseOrderStatusConfig {
  variant: "secondary" | "default" | "destructive";
  icon: string;
  label: string;
  className?: string;
}

export const validPurchaseOrderStatuses = PURCHASE_ORDER_STATUSES;

export function isPurchaseOrderStatus(status: any): status is PurchaseOrderStatus {
    return validPurchaseOrderStatuses.includes(status);
}

export const getPOStatusConfig = (status: PurchaseOrderStatus): PurchaseOrderStatusConfig => {
  switch (status) {
    case 'DRAFT':
      return { variant: "secondary", icon: "Clock", label: "Draft" };
    case 'SUBMITTED':
      return { variant: "default", icon: "Send", label: "Sent" };
    case 'CONFIRMED':
      return {
        variant: "default",
        icon: "CheckCircle",
        label: "Confirmed",
        className: "bg-blue-500",
      };
    case 'RECEIVED':
      return {
        variant: "default",
        icon: "CheckCircle",
        label: "Received",
        className: "bg-green-500",
      };
    case 'CANCELLED':
      return { variant: "destructive", icon: "XCircle", label: "Cancelled" };
    default:
      return { variant: "secondary", icon: "Clock", label: "Draft" };
  }
};

export const getSupplierAssignmentLabel = (
  supplier: Supplier,
  clients: any[],
  venues: any[]
): string => {
  if (supplier.assignment_level === "CLIENT") {
    const client = clients.find((c) => c.id === supplier.client_id);
    return client ? `Client: ${client.name}` : "Unknown Client";
  } else if (supplier.assignment_level === "VENUE") {
    const venue = venues.find((v) => v.id === supplier.venue_id);
    return venue ? `Venue: ${venue.name}` : "Unknown Venue";
  }
  return "Tenant Level";
};

export const filterSuppliersByContext = (
  suppliers: Supplier[],
  searchTerm: string,
  filterLevel: string,
  activeClient: any,
  clients: any[],
  venues: any[]
): Supplier[] => {
  const lowerCaseSearchTerm = searchTerm.toLowerCase();
  return suppliers.filter((supplier) => {
    const searchMatch =
      supplier.name.toLowerCase().includes(lowerCaseSearchTerm) ||
      (supplier.contact_name && supplier.contact_name.toLowerCase().includes(lowerCaseSearchTerm)) ||
      (supplier.email && supplier.email.toLowerCase().includes(lowerCaseSearchTerm));

    if (filterLevel !== "ALL" && supplier.assignment_level !== filterLevel) {
      return false;
    }

    const matchesClient =
      !activeClient ||
      supplier.client_id === activeClient.id ||
      (supplier.assignment_level === "VENUE" &&
        venues.find((v) => v.id === supplier.venue_id)?.client_id ===
          activeClient.id);

    return searchMatch && matchesClient;
  });
};
