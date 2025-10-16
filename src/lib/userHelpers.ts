import { User, UserRole, KitchenStation, KDSDeviceType, KDSDisplayLayout } from "@/types";

export const formatUserRate = (rate: number | undefined, mounted: boolean): string => {
  if (!rate) return "—";
  if (!mounted) return "Rp —";
  
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(rate);
};

type UserFormData = {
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
};

// Helper to map form role to database role
const mapFormRoleToSystemRole = (formRole: UserRole): UserRole => {
  // System roles that map directly
  const systemRoles: UserRole[] = ["TENANT_ADMIN", "CLIENT_ADMIN", "VENUE_MANAGER"];
  if (systemRoles.includes(formRole)) {
    return formRole;
  }
  
  // All other roles (hospitality roles and STATION) map to USER system role
  return "USER";
};

// Helper to get hospitality role from form role
const getHospitalityRole = (formRole: UserRole): string => {
  // If it's a system admin role, default to WAITER for hospitality
  const systemRoles: UserRole[] = ["TENANT_ADMIN", "CLIENT_ADMIN", "VENUE_MANAGER"];
  if (systemRoles.includes(formRole)) {
    return "WAITER";
  }
  
  // For STATION, use the actual station type for hospitality role
  if (formRole === "STATION") {
    return "KITCHEN"; // Default, will be overridden by station_type if set
  }
  
  // Otherwise use the form role as hospitality role
  return formRole;
};

export const filterUsers = (users: User[], searchQuery: string, selectedRole: string): User[] => {
  return users.filter((user) => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === "ALL" || user.role === selectedRole;
    return matchesSearch && matchesRole;
  });
};

export const createUserFromForm = (formData: UserFormData, tenantId: string): Omit<User, "id" | "created_at" | "updated_at"> => {
    const isStation = formData.role === "STATION";
    
    return {
      tenant_id: tenantId,
      name: formData.name,
      email: formData.email,
      role: mapFormRoleToSystemRole(formData.role),
      hourly_rate: parseFloat(formData.hourly_rate) || 0,
      phone: formData.phone,
      hire_date: formData.hire_date || undefined,
      active: true,
      assigned_venues: formData.assigned_venues,
      default_venue_id: formData.default_venue_id || undefined,
      pin: formData.pin,
      is_station: isStation,
      hospitality_role: isStation && formData.station_type ? formData.station_type : getHospitalityRole(formData.role),
      station_type: isStation ? formData.station_type : undefined,
      kds_config: isStation ? {
        device_type: formData.kds_device_type,
        display_layout: formData.kds_display_layout,
        columns: formData.kds_columns,
        show_timer: formData.kds_show_timer,
        auto_advance: formData.kds_auto_advance,
        sound_alerts: formData.kds_sound_alerts,
      } : undefined,
    };
};

export const updateUserFromForm = (existingUser: User, formData: UserFormData): Partial<User> => {
    const isStation = formData.role === "STATION";
    
    return {
      ...existingUser,
      name: formData.name,
      email: formData.email,
      role: mapFormRoleToSystemRole(formData.role),
      hourly_rate: parseFloat(formData.hourly_rate) || 0,
      phone: formData.phone,
      hire_date: formData.hire_date || undefined,
      assigned_venues: formData.assigned_venues,
      default_venue_id: formData.default_venue_id || undefined,
      pin: formData.pin,
      is_station: isStation,
      hospitality_role: isStation && formData.station_type ? formData.station_type : getHospitalityRole(formData.role),
      station_type: isStation ? formData.station_type : undefined,
      kds_config: isStation ? {
        device_type: formData.kds_device_type,
        display_layout: formData.kds_display_layout,
        columns: formData.kds_columns,
        show_timer: formData.kds_show_timer,
        auto_advance: formData.kds_auto_advance,
        sound_alerts: formData.kds_sound_alerts,
      } : existingUser.kds_config,
    };
};
