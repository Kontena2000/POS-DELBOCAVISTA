import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVenueStore } from "@/stores";
import { Client } from "@/types";
import { Plus, Edit, Trash2, Building, Mail, Briefcase, Percent, VenetianMask } from "lucide-react";
import { venueService } from "@/services/venueService";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";

function CurrencyDisplay({ amount }: { amount: number }) {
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
        currency: "IDR", 
        minimumFractionDigits: 0 
      }).format(amount)}
    </span>
  );
}

export default function ClientsPage() {
  const { clients, fetchClients } = useVenueStore();
  const { currentUser } = useApp();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const openForm = (client: Client | null = null) => {
    setSelectedClient(client);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setSelectedClient(null);
  };
  
  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const formData = new FormData(e.currentTarget);
      
      if (!currentUser?.tenant_id) {
        throw new Error("User tenant information is missing");
      }
      
      const data = {
        tenant_id: currentUser.tenant_id,
        name: formData.get("name") as string,
        legal_name: formData.get("legal_name") as string || undefined,
        npwp: formData.get("npwp") as string || undefined,
        billing_email: formData.get("billing_email") as string,
        currency: "IDR",
        management_fee_percentage: formData.get("management_fee_percentage") 
          ? parseFloat(formData.get("management_fee_percentage") as string) 
          : undefined,
        fixed_fee: formData.get("fixed_fee")
          ? parseFloat(formData.get("fixed_fee") as string)
          : undefined,
      };

      if (selectedClient) {
        // Update existing client
        await venueService.updateClient(selectedClient.id, data);
        toast({
          title: "Client Updated",
          description: `${data.name} has been updated successfully.`,
        });
      } else {
        // Create new client
        await venueService.createClient(data);
        toast({
          title: "Client Created",
          description: `${data.name} has been added successfully.`,
        });
      }

      // Refresh the clients list
      await fetchClients();
      closeForm();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save client",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (clientId: string, clientName: string) => {
    if (!confirm(`Are you sure you want to delete ${clientName}? This action cannot be undone.`)) {
      return;
    }

    try {
      await venueService.deleteClient(clientId);
      toast({
        title: "Client Deleted",
        description: `${clientName} has been removed successfully.`,
      });
      await fetchClients();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete client",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Manage Clients</CardTitle>
                <CardDescription>Onboard new clients and manage their details</CardDescription>
              </div>
              <Button onClick={() => openForm()}>
                <Plus className="w-4 h-4 mr-2" />
                Add Client
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Billing Email</TableHead>
                  <TableHead>Fee Model</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-medium">{client.name}</TableCell>
                    <TableCell>{client.billing_email}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                        {client.management_fee_percentage ? (
                          <span className="flex items-center gap-1">
                            <Percent className="w-3 h-3 text-muted-foreground" />
                            {client.management_fee_percentage}%
                          </span>
                        ) : null}
                        {client.management_fee_percentage && client.fixed_fee ? "+" : ""}
                        {client.fixed_fee ? (
                           <span className="flex items-center gap-1">
                            <Briefcase className="w-3 h-3 text-muted-foreground" />
                            <CurrencyDisplay amount={client.fixed_fee} />
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openForm(client)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(client.id, client.name)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{selectedClient ? "Edit Client" : "Add New Client"}</DialogTitle>
              <DialogDescription>
                Fill in the details for the client. Click save when you are done.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-2">
                <Label htmlFor="name">Client Name</Label>
                <div className="relative">
                   <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                   <Input id="name" name="name" placeholder="e.g., Bukit Jaya Group" defaultValue={selectedClient?.name} required className="pl-9"/>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="legal_name">Legal Name</Label>
                 <div className="relative">
                   <VenetianMask className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="legal_name" name="legal_name" placeholder="e.g., PT Bukit Jaya Abadi" defaultValue={selectedClient?.legal_name} className="pl-9"/>
                </div>
              </div>
               <div className="space-y-2">
                <Label htmlFor="billing_email">Billing Email</Label>
                <div className="relative">
                   <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="billing_email" name="billing_email" type="email" placeholder="accounts@company.com" defaultValue={selectedClient?.billing_email} required className="pl-9"/>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="npwp">NPWP (Tax ID)</Label>
                <Input id="npwp" name="npwp" placeholder="XX.XXX.XXX.X-XXX.XXX" defaultValue={selectedClient?.npwp}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="management_fee_percentage">Management Fee (%)</Label>
                 <div className="relative">
                  <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="management_fee_percentage" name="management_fee_percentage" type="number" placeholder="e.g., 5" defaultValue={selectedClient?.management_fee_percentage} step="0.1" className="pl-9"/>
                 </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="fixed_fee">Fixed Fee (IDR)</Label>
                 <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="fixed_fee" name="fixed_fee" type="number" placeholder="e.g., 5000000" defaultValue={selectedClient?.fixed_fee} step="1000" className="pl-9"/>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeForm} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Client"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
