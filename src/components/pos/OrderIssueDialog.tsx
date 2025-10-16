import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import { Order, Message } from "@/types";
import { useUserStore, useMessageStore } from "@/stores";

interface OrderIssueDialogProps {
  order: Order;
  open: boolean;
  onClose: () => void;
}

export function OrderIssueDialog({ order, open, onClose }: OrderIssueDialogProps) {
  const { currentUser } = useUserStore();
  const { createMessage } = useMessageStore();
  const [issueType, setIssueType] = useState<string>("");
  const [description, setDescription] = useState<string>("");

  const issueTypes = [
    { value: "OUT_OF_STOCK", label: "Out of Stock" },
    { value: "WRONG_ITEM", label: "Wrong Item" },
    { value: "QUALITY_ISSUE", label: "Quality Issue" },
    { value: "DELAY", label: "Taking Too Long" },
    { value: "OTHER", label: "Other Issue" },
  ];

  const handleSubmit = () => {
    if (order && issueType && description && currentUser && order.venue_id) {
      const title = `Issue with Order: ${issueType}`;
      createMessage({
        venue_id: order.venue_id,
        order_id: order.id,
        sender_id: currentUser.id,
        title: title,
        content: description,
        priority: 'HIGH',
        station: order.station || 'KITCHEN',
        type: 'ORDER_ISSUE',
        read_by: []
      });
      onClose();
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-600" />
            Report Issue - {order.table_location?.table_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Issue Type</Label>
            <Select value={issueType} onValueChange={setIssueType}>
              <SelectTrigger>
                <SelectValue placeholder="Select issue type" />
              </SelectTrigger>
              <SelectContent>
                {issueTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              placeholder="Describe the issue in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This will notify the waiter who took the order
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!issueType || !description.trim()}
            className="gap-2"
          >
            <AlertCircle className="w-4 h-4" />
            Report Issue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
