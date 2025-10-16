import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Phone, Lock, Mail } from "lucide-react";
import { User, UserRole, Venue, KitchenStation, KDSDeviceType, KDSDisplayLayout } from "@/types";
import { ROLE_PERMISSIONS, getRoleDisplayName } from "@/lib/permissions";

interface UserFormData {
  name: string;
  email: string;
  role: UserRole;
  hourly_rate: string;
  phone: string;
  hire_date: string;
  assigned_venues: string[];
  default_venue_id: string;
  pin: string;
  is_station: boolean;
  station_type: KitchenStation;
  kds_device_type: KDSDeviceType;
  kds_display_layout: KDSDisplayLayout;
  kds_show_timer: boolean;
  kds_auto_advance: boolean;
  kds_sound_alerts: boolean;
  kds_columns: number;
}

interface UserFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser: User | null;
  formData: UserFormData;
  setFormData: (data: UserFormData) => void;
  venues: Venue[];
  onSave: () => void;
  onOpenDialog: (user?: User) => void;
}

export function UserFormDialog({
  isOpen,
  onOpenChange,
  editingUser,
  formData,
  setFormData,
  venues,
  onSave,
  onOpenDialog,
}: UserFormDialogProps) {
  const allRoles = Object.keys(ROLE_PERMISSIONS) as UserRole[];

  // Check if current role requires email for admin panel access
  const requiresEmail = ["TENANT_ADMIN", "CLIENT_ADMIN", "VENUE_MANAGER"].includes(formData.role);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button onClick={() => onOpenDialog()}>
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingUser ? "Edit User" : "Add New User"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address {requiresEmail && "*"}
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="user@example.com"
                required={requiresEmail}
              />
              {requiresEmail && (
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  ✅ Required for admin panel login
                </p>
              )}
              {!requiresEmail && (
                <p className="text-xs text-muted-foreground">
                  Optional - for admin panel access
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              value={formData.role}
              onValueChange={(value) => setFormData({ ...formData, role: value as UserRole })}
            >
              <SelectTrigger id="role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[400px]">
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">System Level (Highest Access)</div>
                <SelectItem value="TENANT_ADMIN">
                  <div className="flex flex-col">
                    <span className="font-semibold">Tenant Admin</span>
                    <span className="text-xs text-muted-foreground">Full system access - Your admin role</span>
                  </div>
                </SelectItem>
                <SelectItem value="CLIENT_ADMIN">
                  <div className="flex flex-col">
                    <span className="font-semibold">Client Admin</span>
                    <span className="text-xs text-muted-foreground">Business owner with venue access</span>
                  </div>
                </SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Venue Management</div>
                <SelectItem value="VENUE_MANAGER">
                  <div className="flex flex-col">
                    <span>Venue Manager</span>
                    <span className="text-xs text-muted-foreground">Full control of location</span>
                  </div>
                </SelectItem>
                <SelectItem value="HEAD_CHEF">Head Chef</SelectItem>
                <SelectItem value="HEAD_BARTENDER">Head Bartender</SelectItem>
                <SelectItem value="HEAD_WAITER">Head Waiter</SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Kitchen Staff</div>
                <SelectItem value="SOUS_CHEF">Sous Chef</SelectItem>
                <SelectItem value="LINE_COOK">Line Cook</SelectItem>
                <SelectItem value="PREP_COOK">Prep Cook</SelectItem>
                <SelectItem value="PASTRY_CHEF">Pastry Chef</SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Bar Staff</div>
                <SelectItem value="BARTENDER">Bartender</SelectItem>
                <SelectItem value="BARISTA">Barista</SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Service Staff</div>
                <SelectItem value="WAITER">Waiter</SelectItem>
                <SelectItem value="RUNNER">Runner</SelectItem>
                <SelectItem value="HOST">Host</SelectItem>
                <SelectItem value="CASHIER">Cashier</SelectItem>
                <SelectItem value="BUSSER">Busser</SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Support Staff</div>
                <SelectItem value="CLEANER">Cleaner</SelectItem>
                <SelectItem value="DRIVER">Driver</SelectItem>
                
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">System Only</div>
                <SelectItem value="STATION">
                  <div className="flex flex-col">
                    <span>Station (KDS Display)</span>
                    <span className="text-xs text-muted-foreground">For kitchen/bar displays only</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {formData.role === "TENANT_ADMIN" && "✅ This is the admin role with full system access"}
              {formData.role === "CLIENT_ADMIN" && "✅ Business owner role with access to all their venues"}
              {formData.role === "VENUE_MANAGER" && "✅ Manager role with full control of one location"}
            </p>
          </div>

          {formData.role !== "STATION" && (
            <div className="border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-semibold">
                <Phone className="w-5 h-5" />
                <span>POS Authentication (Required)</span>
              </div>
              <p className="text-sm text-blue-600 dark:text-blue-400">
                Staff will use their phone number and PIN to login to the POS kiosk system
              </p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+62 812 3456 7890"
                    required
                  />
                  <p className="text-xs text-muted-foreground">Primary contact and POS login ID</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pin" className="flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    PIN Code *
                  </Label>
                  <Input
                    id="pin"
                    type="password"
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    placeholder="4-6 digits"
                    maxLength={6}
                    required
                  />
                  <p className="text-xs text-muted-foreground">4-6 digit secure PIN</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hourly_rate">Hourly Rate (IDR)</Label>
              <Input
                id="hourly_rate"
                type="number"
                value={formData.hourly_rate}
                onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
                placeholder="75000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hire_date">Hire Date</Label>
              <Input
                id="hire_date"
                type="date"
                value={formData.hire_date}
                onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assigned Venues</Label>
            <div className="space-y-2 border rounded-lg p-3 max-h-48 overflow-y-auto">
              {venues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No venues available</p>
              ) : (
                venues.map((venue) => (
                  <label key={venue.id} className="flex items-center gap-2 cursor-pointer hover:bg-accent p-2 rounded">
                    <input
                      type="checkbox"
                      checked={formData.assigned_venues.includes(venue.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            assigned_venues: [...formData.assigned_venues, venue.id],
                          });
                        } else {
                          setFormData({
                            ...formData,
                            assigned_venues: formData.assigned_venues.filter(v => v !== venue.id),
                          });
                        }
                      }}
                      className="rounded"
                    />
                    <span className="text-sm">{venue.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {formData.assigned_venues.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="default_venue">Default Venue</Label>
              <Select
                value={formData.default_venue_id}
                onValueChange={(value) => setFormData({ ...formData, default_venue_id: value })}
              >
                <SelectTrigger id="default_venue">
                  <SelectValue placeholder="Select default venue" />
                </SelectTrigger>
                <SelectContent>
                  {formData.assigned_venues.map((venueId) => {
                    const venue = venues.find(v => v.id === venueId);
                    return venue ? (
                      <SelectItem key={venue.id} value={venue.id}>
                        {venue.name}
                      </SelectItem>
                    ) : null;
                  })}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Default venue for quick clock-in</p>
            </div>
          )}

          {formData.role === "STATION" && (
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">KDS Station Configuration</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="station_type">Station Type *</Label>
                  <Select
                    value={formData.station_type}
                    onValueChange={(value) => setFormData({ ...formData, station_type: value as KitchenStation })}
                  >
                    <SelectTrigger id="station_type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="KITCHEN">Kitchen</SelectItem>
                      <SelectItem value="BAR">Bar</SelectItem>
                      <SelectItem value="COFFEE">Coffee Station</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="kds_device_type">Device Type *</Label>
                  <Select
                    value={formData.kds_device_type}
                    onValueChange={(value) => setFormData({ ...formData, kds_device_type: value as KDSDeviceType })}
                  >
                    <SelectTrigger id="kds_device_type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MONITOR">Monitor / Desktop</SelectItem>
                      <SelectItem value="MOBILE">Mobile / Tablet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="kds_display_layout">Display Layout</Label>
                <Select
                  value={formData.kds_display_layout}
                  onValueChange={(value) => setFormData({ ...formData, kds_display_layout: value as KDSDisplayLayout })}
                >
                  <SelectTrigger id="kds_display_layout">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GRID">Grid (Multiple columns)</SelectItem>
                    <SelectItem value="LIST">List (Single column)</SelectItem>
                    <SelectItem value="COMPACT">Compact (Dense view)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.kds_display_layout === "GRID" && (
                <div className="space-y-2">
                  <Label htmlFor="kds_columns">Number of Columns</Label>
                  <Select
                    value={formData.kds_columns.toString()}
                    onValueChange={(value) => setFormData({ ...formData, kds_columns: parseInt(value) })}
                  >
                    <SelectTrigger id="kds_columns">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2 Columns</SelectItem>
                      <SelectItem value="3">3 Columns</SelectItem>
                      <SelectItem value="4">4 Columns</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-3">
                <Label>Display Options</Label>
                <div className="space-y-2 border rounded-lg p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.kds_show_timer}
                      onChange={(e) => setFormData({ ...formData, kds_show_timer: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Show order timer</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.kds_auto_advance}
                      onChange={(e) => setFormData({ ...formData, kds_auto_advance: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Auto-advance completed orders</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.kds_sound_alerts}
                      onChange={(e) => setFormData({ ...formData, kds_sound_alerts: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Sound alerts for new orders</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={onSave}>
              {editingUser ? "Save Changes" : "Create User"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
