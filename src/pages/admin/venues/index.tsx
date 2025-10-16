import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Venue } from "@/types";
import { Plus, Edit, Trash2, Tag, Percent, Key, Globe, LayoutGrid } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FloorPlan } from "@/types";
import { useVenueStore } from "@/stores";
import { venueService } from "@/services/venueService";
import { useToast } from "@/hooks/use-toast";
import { useUserStore } from "@/stores/userStore";
import { supabase } from "@/integrations/supabase/client";

const FloorPlanEditor = dynamic(
  () => import("@/components/venue/FloorPlanEditor").then((mod) => ({ default: mod.FloorPlanEditor })),
  {
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-[600px]">Loading floor plan editor...</div>
  }
);

export default function VenuesPage() {
  const { clients, venues, fetchClients, fetchVenues } = useVenueStore();
  const { currentUser } = useUserStore();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [currentFloorPlan, setCurrentFloorPlan] = useState<FloorPlan | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    client_id: "",
    timezone: "Asia/Makassar",
    tax_rate: 0,
    service_charge_rate: 0,
    kiosk_mode_enabled: false,
    xendit_api_key: "",
  });

  useEffect(() => {
    fetchClients();
    if (currentUser?.tenant_id) {
      fetchVenues(currentUser.tenant_id);
    }
  }, [fetchClients, fetchVenues, currentUser?.tenant_id]);

  const openForm = async (venue: Venue | null = null) => {
    setSelectedVenue(venue);
    setCurrentFloorPlan(venue?.floor_plan || null);
    if (venue) {
      setFormData({
        name: venue.name,
        client_id: venue.client_id,
        timezone: venue.timezone,
        tax_rate: venue.tax_rate,
        service_charge_rate: venue.service_charge_rate,
        kiosk_mode_enabled: venue.kiosk_mode_enabled,
        xendit_api_key: venue.xendit_api_key || "",
      });
    } else {
      setFormData({
        name: "",
        client_id: "",
        timezone: "Asia/Makassar",
        tax_rate: 0,
        service_charge_rate: 0,
        kiosk_mode_enabled: false,
        xendit_api_key: "",
      });
    }
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setSelectedVenue(null);
    setCurrentFloorPlan(null);
  };
  
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (selectedVenue) {
        // Update existing venue
        await venueService.updateVenue(selectedVenue.id, {
          ...formData,
          floor_plan: currentFloorPlan || undefined,
        });
        toast({
          title: "Success",
          description: "Venue updated successfully",
        });
      } else {
        // Create new venue
        console.log("🔍 Current user tenant_id:", currentUser?.tenant_id);
        
        if (!currentUser?.tenant_id) {
          // Try to get tenant_id from auth metadata as fallback
          const { data: { user: authUser } } = await supabase.auth.getUser();
          const fallbackTenantId = authUser?.user_metadata?.tenant_id;
          
          console.log("🔍 Fallback tenant_id from auth metadata:", fallbackTenantId);
          
          if (!fallbackTenantId) {
            toast({
              title: "Configuration Error",
              description: "Your user account is not properly configured with a tenant. Please contact your system administrator to update your user profile.",
              variant: "destructive",
            });
            return;
          }
          
          // Use fallback tenant_id
          await venueService.createVenue({
            ...formData,
            tenant_id: fallbackTenantId,
            floor_plan: currentFloorPlan || undefined,
          });
          
          toast({
            title: "Success",
            description: "Venue created successfully (using fallback tenant configuration)",
          });
        } else {
          // Normal creation with currentUser.tenant_id
          await venueService.createVenue({
            ...formData,
            tenant_id: currentUser.tenant_id,
            floor_plan: currentFloorPlan || undefined,
          });
          
          toast({
            title: "Success",
            description: "Venue created successfully",
          });
        }
      }
      
      // Refresh venues list
      if (currentUser?.tenant_id) {
        await fetchVenues(currentUser.tenant_id);
      }
      
      closeForm();
    } catch (error) {
      console.error("Error saving venue:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save venue",
        variant: "destructive",
      });
    }
  };

  const handleSaveFloorPlan = async (floorPlan: FloorPlan) => {
    if (!selectedVenue) {
      toast({
        title: "Error",
        description: "Please save the venue details first before editing the floor plan",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log("Saving floor plan to database:", floorPlan);
      
      await venueService.updateVenue(selectedVenue.id, {
        floor_plan: floorPlan,
      });
      
      setCurrentFloorPlan(floorPlan);
      
      if (currentUser?.tenant_id) {
        await fetchVenues(currentUser.tenant_id);
      }
      
      toast({
        title: "Success",
        description: "Floor plan saved successfully",
      });
    } catch (error) {
      console.error("Error saving floor plan:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save floor plan",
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
                <CardTitle>Manage Venues</CardTitle>
                <CardDescription>Setup locations, tax profiles, and integrations for each venue</CardDescription>
              </div>
              <Button onClick={() => openForm()}>
                <Plus className="w-4 h-4 mr-2" />
                Add Venue
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Timezone</TableHead>
                  <TableHead>Tax</TableHead>
                  <TableHead>Service Charge</TableHead>
                  <TableHead>Kiosk Mode</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {venues.map((venue) => {
                  const client = clients.find(c => c.id === venue.client_id);
                  return (
                    <TableRow key={venue.id}>
                      <TableCell className="font-medium">{venue.name}</TableCell>
                      <TableCell>{clients.find(c => c.id === venue.client_id)?.name || 'N/A'}</TableCell>
                      <TableCell>{venue.timezone}</TableCell>
                      <TableCell>{venue.tax_rate}%</TableCell>
                      <TableCell>{venue.service_charge_rate}%</TableCell>
                      <TableCell>
                         <Switch checked={venue.kiosk_mode_enabled} disabled/>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => openForm(venue)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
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
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedVenue ? "Edit Venue" : "Add New Venue"}</DialogTitle>
            <DialogDescription>
              Configure the venue details, settings, and floor plan.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Venue Details</TabsTrigger>
              <TabsTrigger value="floorplan">
                <LayoutGrid className="w-4 h-4 mr-2" />
                Floor Plan
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details">
              <form onSubmit={handleSave}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
                  <div className="space-y-2">
                    <Label htmlFor="client_id">Client</Label>
                    <Select 
                      value={formData.client_id} 
                      onValueChange={(value) => setFormData({ ...formData, client_id: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Assign to a client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map(client => (
                          <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Venue Name</Label>
                    <Input 
                      id="name" 
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Bukito Coffee Bar" 
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input 
                        id="timezone" 
                        value={formData.timezone}
                        onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                        placeholder="e.g., Asia/Makassar" 
                        required 
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="xendit_api_key">Xendit API Key</Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input 
                        id="xendit_api_key" 
                        type="password" 
                        value={formData.xendit_api_key}
                        onChange={(e) => setFormData({ ...formData, xendit_api_key: e.target.value })}
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tax_rate">Tax Rate (%)</Label>
                    <Input 
                      id="tax_rate" 
                      type="number" 
                      value={formData.tax_rate} 
                      onChange={(e) => setFormData({ ...formData, tax_rate: parseFloat(e.target.value) || 0 })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="service_charge_rate">Service Charge Rate (%)</Label>
                    <Input 
                      id="service_charge_rate" 
                      type="number" 
                      value={formData.service_charge_rate} 
                      onChange={(e) => setFormData({ ...formData, service_charge_rate: parseFloat(e.target.value) || 0 })} 
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="kiosk_mode_enabled" 
                      checked={formData.kiosk_mode_enabled} 
                      onCheckedChange={(checked) => setFormData({ ...formData, kiosk_mode_enabled: checked })}
                    />
                    <Label htmlFor="kiosk_mode_enabled">Enable Kiosk Mode</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
                  <Button type="submit">Save Venue</Button>
                </DialogFooter>
              </form>
            </TabsContent>

            <TabsContent value="floorplan" className="py-4">
              <FloorPlanEditor 
                floorPlan={currentFloorPlan} 
                onSave={handleSaveFloorPlan}
              />
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
