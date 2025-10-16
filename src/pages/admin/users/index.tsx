import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Edit, Trash2, UserCheck, UserX, Mail } from "lucide-react";
import { User, UserRole, KitchenStation, KDSDeviceType, KDSDisplayLayout, Venue } from "@/types";
import { ROLE_PERMISSIONS, getRoleDisplayName } from "@/lib/permissions";
import { UserFormDialog } from "@/components/users/UserFormDialog";
import { formatUserRate, filterUsers } from "@/lib/userHelpers";
import { useVenueStore, useUserStore } from "@/stores";
import { useApp } from "@/contexts/AppContext";
import { useToast } from "@/hooks/use-toast";
import { userService } from "@/services/userService";

export default function UsersPage() {
  const { venues, fetchVenues } = useVenueStore();
  const { users, fetchUsers, createUser, updateUser, deleteUser } = useUserStore();
  const { currentUser } = useUserStore();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("ALL");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const initialFormData = {
    name: "",
    email: "",
    role: "WAITER" as UserRole,
    hourly_rate: "",
    phone: "",
    hire_date: "",
    assigned_venues: [] as string[],
    default_venue_id: "",
    pin: "",
    is_station: false,
    station_type: "KITCHEN" as KitchenStation,
    kds_device_type: "MONITOR" as KDSDeviceType,
    kds_display_layout: "GRID" as KDSDisplayLayout,
    kds_show_timer: true,
    kds_auto_advance: false,
    kds_sound_alerts: true,
    kds_columns: 3,
  };

  const [formData, setFormData] = useState(initialFormData);

  const resetForm = () => {
    setEditingUser(null);
    setFormData({
      name: "",
      email: "",
      role: "WAITER",
      hourly_rate: "",
      phone: "",
      hire_date: "",
      assigned_venues: [],
      default_venue_id: "",
      pin: "",
      is_station: false,
      station_type: "KITCHEN",
      kds_device_type: "MONITOR",
      kds_display_layout: "GRID",
      kds_show_timer: true,
      kds_auto_advance: false,
      kds_sound_alerts: true,
      kds_columns: 3,
    });
  };

  useEffect(() => {
    setMounted(true);
    if (currentUser?.tenant_id) {
      fetchVenues(currentUser.tenant_id);
      fetchUsers();
    }
  }, [fetchVenues, fetchUsers, currentUser?.tenant_id]);

  const filteredUsers = filterUsers(users, searchQuery, selectedRole);

  const handleOpenDialog = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name,
        email: user.email || "",
        role: user.role,
        hourly_rate: user.hourly_rate?.toString() || "",
        phone: user.phone || "",
        hire_date: user.hire_date || "",
        assigned_venues: user.assigned_venues || [],
        default_venue_id: user.default_venue_id || "",
        pin: user.pin || "",
        is_station: user.is_station || false,
        station_type: user.station_type || "KITCHEN",
        kds_device_type: user.kds_config?.device_type || "MONITOR",
        kds_display_layout: user.kds_config?.display_layout || "GRID",
        kds_show_timer: user.kds_config?.show_timer ?? true,
        kds_auto_advance: user.kds_config?.auto_advance ?? false,
        kds_sound_alerts: user.kds_config?.sound_alerts ?? true,
        kds_columns: user.kds_config?.columns ?? 3,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSaveUser = async () => {
    try {
      if (!currentUser?.tenant_id) {
        toast({
          title: "Error",
          description: "User tenant information is missing",
          variant: "destructive",
        });
        return;
      }

      if (!formData.name || !formData.role) {
        toast({
          title: "Validation Error",
          description: "Name and Role are required fields",
          variant: "destructive",
        });
        return;
      }

      // Check if email is required for this role
      const requiresEmail = ["TENANT_ADMIN", "CLIENT_ADMIN", "VENUE_MANAGER"].includes(formData.role);
      
      if (requiresEmail && (!formData.email || formData.email.trim() === "")) {
        toast({
          title: "Validation Error",
          description: "Email is required for admin roles to access the admin panel",
          variant: "destructive",
        });
        return;
      }

      // Validate email format if provided
      if (formData.email && formData.email.trim() !== "") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
          toast({
            title: "Validation Error",
            description: "Please enter a valid email address",
            variant: "destructive",
          });
          return;
        }
      }

      // Validate phone and PIN for non-station users
      if (formData.role !== "STATION") {
        if (!formData.phone || formData.phone.trim() === "") {
          toast({
            title: "Validation Error",
            description: "Phone number is required for POS authentication",
            variant: "destructive",
          });
          return;
        }
        if (!formData.pin || formData.pin.trim() === "" || formData.pin.length < 4) {
          toast({
            title: "Validation Error",
            description: "PIN must be 4-6 digits for POS authentication",
            variant: "destructive",
          });
          return;
        }
      }
      
      const userData: Omit<User, "id" | "created_at" | "updated_at"> = {
        tenant_id: currentUser.tenant_id,
        name: formData.name,
        email: formData.email && formData.email.trim() !== "" ? formData.email : undefined,
        role: formData.role,
        hourly_rate: formData.hourly_rate ? parseFloat(formData.hourly_rate) : undefined,
        phone: formData.phone && formData.phone.trim() !== "" ? formData.phone : undefined,
        hire_date: formData.hire_date && formData.hire_date.trim() !== "" ? formData.hire_date : undefined,
        assigned_venues: formData.assigned_venues,
        default_venue_id: formData.default_venue_id && formData.default_venue_id.trim() !== "" ? formData.default_venue_id : undefined,
        pin: formData.pin && formData.pin.trim() !== "" ? formData.pin : undefined,
        active: true,
        is_station: formData.is_station,
        station_type: formData.is_station ? formData.station_type : undefined,
        hospitality_role: formData.role === "USER" ? "SERVER" : undefined,
        kds_config: formData.is_station ? {
          device_type: formData.kds_device_type,
          display_layout: formData.kds_display_layout,
          show_timer: formData.kds_show_timer,
          auto_advance: formData.kds_auto_advance,
          sound_alerts: formData.kds_sound_alerts,
          columns: formData.kds_columns,
        } : undefined,
      };

      if (editingUser) {
        await updateUser(editingUser.id, userData);
        toast({
          title: "Success",
          description: "User updated successfully",
        });
      } else {
        await createUser(userData);
        toast({
          title: "Success",
          description: "User created successfully",
        });
      }

      if (currentUser?.tenant_id) {
        fetchUsers();
      }
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving user:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save user",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      updateUser(userId, { active: !user.active });
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteUser(userId);
    }
  };

  const getVenueName = (venueId: string) => {
    return venues.find(v => v.id === venueId)?.name || venueId;
  };

  const allRoles = Object.keys(ROLE_PERMISSIONS) as UserRole[];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Users</CardTitle>
              <UserFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                editingUser={editingUser}
                formData={formData}
                setFormData={setFormData}
                venues={venues}
                onSave={handleSaveUser}
                onOpenDialog={handleOpenDialog}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Roles</SelectItem>
                  {allRoles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {getRoleDisplayName(role)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Rate/Hour</TableHead>
                  <TableHead>Venues</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {user.name}
                      {user.is_station && user.station_type && (
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {user.station_type}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.email ? (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3 h-3 text-muted-foreground" />
                          <span className="text-sm">{user.email}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>{user.phone || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{getRoleDisplayName(user.role)}</Badge>
                    </TableCell>
                    <TableCell>
                      {formatUserRate(user.hourly_rate, mounted)}
                    </TableCell>
                    <TableCell>
                      {user.assigned_venues && user.assigned_venues.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {user.assigned_venues.map(venueId => (
                            <Badge key={venueId} variant="secondary" className="text-xs">
                              {getVenueName(venueId)}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.active ? "default" : "secondary"}>
                        {user.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleToggleActive(user.id)}
                          title={user.active ? "Deactivate" : "Activate"}
                        >
                          {user.active ? (
                            <UserX className="w-4 h-4" />
                          ) : (
                            <UserCheck className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(user)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(user.id)}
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
