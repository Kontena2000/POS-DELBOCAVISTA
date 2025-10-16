// Re-export formatCurrency from centralized formatter for backward compatibility
export { formatCurrency } from "./formatters";

export function getOrderAge(orderDate: string): number {
  const minutes = Math.floor((Date.now() - new Date(orderDate).getTime()) / 60000);
  return minutes;
}

export function getStatusBadge(status: string) {
  switch (status) {
    case "SUBMITTED":
      return { variant: "secondary" as const, label: "Waiting", color: "text-orange-600" };
    case "IN_PROGRESS":
      return { variant: "default" as const, label: "Cooking", color: "text-yellow-600" };
    case "READY":
      return { variant: "default" as const, label: "Ready", color: "text-green-600" };
    default:
      return { variant: "secondary" as const, label: status, color: "text-gray-600" };
  }
}
