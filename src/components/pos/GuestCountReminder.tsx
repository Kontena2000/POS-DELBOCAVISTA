
import { AlertCircle, CheckCircle, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface GuestCountReminderProps {
  guestCount: number;
  itemCount: number;
}

export function GuestCountReminder({ guestCount, itemCount }: GuestCountReminderProps) {
  const difference = guestCount - itemCount;
  
  if (difference === 0) {
    return (
      <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertTitle className="text-green-900 dark:text-green-100">Perfect Match!</AlertTitle>
        <AlertDescription className="text-green-800 dark:text-green-200">
          You have {itemCount} items for {guestCount} guests
        </AlertDescription>
      </Alert>
    );
  }

  if (difference > 0) {
    return (
      <Alert className="bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
        <AlertCircle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-900 dark:text-amber-100 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Missing Items?
        </AlertTitle>
        <AlertDescription className="text-amber-800 dark:text-amber-200">
          You have {itemCount} items but {guestCount} guests. {difference === 1 ? "1 guest" : `${difference} guests`} might be missing their order.
        </AlertDescription>
      </Alert>
    );
  }

  if (difference < 0) {
    return (
      <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertTitle className="text-blue-900 dark:text-blue-100">Extra Items</AlertTitle>
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          You have {itemCount} items for {guestCount} guests (sharing or multiple items per person)
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
