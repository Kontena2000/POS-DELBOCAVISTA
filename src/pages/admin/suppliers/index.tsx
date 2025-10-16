import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Edit, Trash2, Phone, Mail, MapPin, FileText, Package, ExternalLink } from "lucide-react";
import { Supplier, SupplierAssignmentLevel } from "@/types";
import { getSupplierAssignmentLabel, filterSuppliersByContext } from "@/lib/supplierHelpers";
import { useVenueStore, useSupplierStore, useUserStore } from "@/stores";
import { useDebounce } from "use-debounce";
import { useApp } from "@/contexts/AppContext";
import { useRouter } from "next/router";

export default function SuppliersPage() {
  const router = useRouter();
  const { activeClient } = useApp();
  const { currentUser } = useUserStore();
  const { clients, venues, fetchClients, fetchVenues } = useVenueStore();
  const { suppliers, fetchSuppliers, createSupplier, updateSupplier, deleteSupplier } = useSupplierStore();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterLevel, setFilterLevel] = useState<"ALL" | SupplierAssignmentLevel>("ALL");

  useEffect(() => {
    fetchClients();
    if (currentUser?.tenant_id) {
      fetchVenues(currentUser.tenant_id);
      fetchSuppliers(currentUser.tenant_id);
    }
  }, [fetchClients, fetchVenues, fetchSuppliers, currentUser?.tenant_id]);

  const [formData, setFormData] = useState<Omit<Supplier, "id" | "created_at" | "updated_at">>({
    tenant_id: "",
    name: "",
    contact_name: "",
    email: "",
    phone: "",
    address: "",
    payment_terms: "",
    tax_id: "",
    notes: "",
    assignment_level: "CLIENT" as SupplierAssignmentLevel,
    client_id: "",
    venue_id: "",
    active: true,
    auto_order_enabled: false,
    auto_order_threshold: undefined,
    auto_order_day: undefined,
  });

  const handleOpenDialog = (supplier?: Supplier) => {
    if (supplier) {
      setEditingSupplier(supplier);
      setFormData({
        name: supplier.name,
        contact_name: supplier.contact_name || "",
        email: supplier.email || "",
        phone: supplier.phone || "",
        address: supplier.address || "",
        payment_terms: supplier.payment_terms || "",
        tax_id: supplier.tax_id || "",
        notes: supplier.notes || "",
        assignment_level: supplier.assignment_level,
        client_id: supplier.client_id || "",
        venue_id: supplier.venue_id || "",
        active: supplier.active,
        tenant_id: supplier.tenant_id,
        auto_order_enabled: supplier.auto_order_enabled || false,
        auto_order_threshold: supplier.auto_order_threshold,
        auto_order_day: supplier.auto_order_day,
      });
    } else {
      setEditingSupplier(null);
      setFormData({
        name: "",
        contact_name: "",
        email: "",
        phone: "",
        address: "",
        payment_terms: "",
        tax_id: "",
        notes: "",
        assignment_level: "CLIENT",
        client_id: activeClient?.id || "",
        venue_id: "",
        active: true,
        tenant_id: currentUser?.tenant_id || '',
        auto_order_enabled: false,
        auto_order_threshold: undefined,
        auto_order_day: undefined,
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.tenant_id) return;

    const supplierData: Omit<Supplier, "id" | "created_at" | "updated_at"> = {
      ...formData,
      tenant_id: currentUser.tenant_id,
      client_id: formData.assignment_level === 'CLIENT' ? (formData.client_id || activeClient?.id) : undefined,
      venue_id: formData.assignment_level === 'VENUE' ? formData.venue_id : undefined,
    };

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, supplierData);
    } else {
      createSupplier(supplierData);
    }
    setIsDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this supplier?")) {
      deleteSupplier(id);
    }
  };

  const filteredSuppliers = filterSuppliersByContext(
    suppliers,
    searchTerm,
    filterLevel,
    activeClient,
    clients,
    venues
  );

  const getAssignmentLabel = (supplier: Supplier) => {
    return getSupplierAssignmentLabel(supplier, clients, venues);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Suppliers</h1>
            <p className="text-muted-foreground">Manage your supplier network and contacts</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="w-4 h-4 mr-2" />
                Add Supplier
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingSupplier ? "Edit Supplier" : "Add New Supplier"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Supplier Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact_name">Contact Person</Label>
                    <Input
                      id="contact_name"
                      value={formData.contact_name || ''}
                      onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="payment_terms">Payment Terms</Label>
                    <Input
                      id="payment_terms"
                      placeholder="e.g., Net 30, COD"
                      value={formData.payment_terms || ''}
                      onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tax_id">Tax ID / NPWP</Label>
                    <Input
                      id="tax_id"
                      value={formData.tax_id || ''}
                      onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assignment_level">Assignment Level *</Label>
                  <Select
                    value={formData.assignment_level}
                    onValueChange={(value: SupplierAssignmentLevel) => setFormData({ ...formData, assignment_level: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CLIENT">Client Level</SelectItem>
                      <SelectItem value="VENUE">Venue Level</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.assignment_level === "CLIENT" && (
                  <div className="space-y-2">
                    <Label htmlFor="client_id">Select Client *</Label>
                    <Select
                      value={formData.client_id || ''}
                      onValueChange={(value) => setFormData({ ...formData, client_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map(client => (
                          <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {formData.assignment_level === "VENUE" && (
                  <div className="space-y-2">
                    <Label htmlFor="venue_id">Select Venue *</Label>
                    <Select
                      value={formData.venue_id || ''}
                      onValueChange={(value) => setFormData({ ...formData, venue_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose venue" />
                      </SelectTrigger>
                      <SelectContent>
                        {venues.map(venue => (
                          <SelectItem key={venue.id} value={venue.id}>{venue.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">{editingSupplier ? "Update" : "Create"} Supplier</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Supplier Directory</CardTitle>
            <div className="flex gap-4 mt-4">
              <div className="flex-1">
                <Input
                  placeholder="Search suppliers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={filterLevel} onValueChange={(value: "ALL" | SupplierAssignmentLevel) => setFilterLevel(value)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Levels</SelectItem>
                  <SelectItem value="CLIENT">Client Level</SelectItem>
                  <SelectItem value="VENUE">Venue Level</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Payment Terms</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSuppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell>
                      <div 
                        className="cursor-pointer hover:text-primary transition-colors"
                        onClick={() => router.push(`/admin/suppliers/${supplier.id}`)}
                      >
                        <div className="font-medium flex items-center gap-2">
                          {supplier.name}
                          <ExternalLink className="w-3 h-3 opacity-50" />
                        </div>
                        {supplier.contact_name && (
                          <div className="text-sm text-muted-foreground">{supplier.contact_name}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-sm">
                        {supplier.email && (
                          <div className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <span>{supplier.email}</span>
                          </div>
                        )}
                        {supplier.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            <span>{supplier.phone}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{getAssignmentLabel(supplier)}</Badge>
                    </TableCell>
                    <TableCell>{supplier.payment_terms || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={supplier.active ? "default" : "secondary"}>
                        {supplier.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => router.push(`/admin/suppliers/${supplier.id}`)}
                          title="View Details & Price List"
                        >
                          <Package className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(supplier)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(supplier.id)}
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
    </AdminLayout>
  );
}
