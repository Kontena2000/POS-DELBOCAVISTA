import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/contexts/AppContext";
import { FileText, Download, Send, Eye, Plus } from "lucide-react";
import { ManagementInvoice, InvoiceStatus } from "@/types";
import { useVenueStore } from "@/stores";

function CurrencyDisplay({ amount, currency = "IDR" }: { amount: number; currency?: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span>Rp {amount.toLocaleString("id-ID")}</span>;
  }

  return (
    <span>
      {new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0
      }).format(amount)}
    </span>
  );
}

export default function BillingPage() {
  const { activeClient, setActiveClient } = useApp();
  const { clients, fetchClients } = useVenueStore();
  const [selectedPeriod, setSelectedPeriod] = useState<string>("2025-01");
  const [invoices, setInvoices] = useState<ManagementInvoice[]>([
    {
      id: "inv-001",
      client_id: "client-1",
      period: "2025-01",
      status: "PAID",
      total: 45000000,
      currency: "IDR",
      created_at: "2025-01-15T10:00:00Z",
      lines: []
    },
    {
      id: "inv-002",
      client_id: "client-2",
      period: "2025-01",
      status: "SENT",
      total: 78000000,
      currency: "IDR",
      created_at: "2025-01-16T11:00:00Z",
      lines: []
    },
     {
      id: "inv-003",
      client_id: "client-1",
      period: "2024-12",
      status: "OVERDUE",
      total: 42000000,
      currency: "IDR",
      created_at: "2024-12-15T10:00:00Z",
      lines: []
    }
  ]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleGenerateInvoice = () => {
    if (!activeClient) return;
    setInvoices(prev => [...prev, {
      id: `inv-${String(prev.length + 1).padStart(3, '0')}`,
      client_id: activeClient.id,
      period: selectedPeriod,
      status: 'DRAFT',
      total: Math.random() * 100000000,
      currency: 'IDR',
      created_at: new Date().toISOString(),
      lines: []
    }]);
  };

  const getStatusColor = (status: InvoiceStatus): "secondary" | "default" | "destructive" => {
    switch (status) {
      case "DRAFT":
        return "secondary";
      case "SENT":
        return "default";
      case "PAID":
        return "default";
      case "OVERDUE":
        return "destructive";
      default:
        return "secondary";
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generate Management Invoice</CardTitle>
                <CardDescription>Create invoices per client with venue breakdown</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-end">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">Client</label>
                <Select value={activeClient?.id} onValueChange={(id) => setActiveClient(clients.find(c=>c.id===id) || null)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">Period</label>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2025-01">January 2025</SelectItem>
                    <SelectItem value="2024-12">December 2024</SelectItem>
                    <SelectItem value="2024-11">November 2024</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleGenerateInvoice} disabled={!activeClient}>
                <Plus className="w-4 h-4 mr-2" />
                Generate Invoice
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>View and manage client invoices</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => {
                  const client = clients.find(c => c.id === invoice.client_id);
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                          {invoice.id}
                        </div>
                      </TableCell>
                      <TableCell>{client?.name || "-"}</TableCell>
                      <TableCell>{invoice.period}</TableCell>
                      <TableCell className="font-semibold">
                        <CurrencyDisplay amount={invoice.total} currency={invoice.currency} />
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(invoice.status)}>
                          {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1).toLowerCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Send className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invoice Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Management Fee</span>
                  <span className="font-medium">% of revenue</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Staff Hours</span>
                  <span className="font-medium">Approved timesheets</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway Fees</span>
                  <span className="font-medium">Optional pass-through</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Consumables</span>
                  <span className="font-medium">From inventory</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Xero Integration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sync Mode</span>
                  <Badge variant="outline">Summary</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Frequency</span>
                  <Badge variant="outline">Monthly</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Sync</span>
                  <span className="font-medium">2025-01-15</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Draft Invoices</span>
                  <span className="font-medium">3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sent This Month</span>
                  <span className="font-medium">12</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className="font-medium text-amber-600">2</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
