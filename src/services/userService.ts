import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import type { User, Shift, Timesheet, UserRole, KDSConfiguration } from "@/types";

type UserRow = Database["public"]["Tables"]["users"]["Row"];
type ShiftRow = Database["public"]["Tables"]["shifts"]["Row"];
type TimesheetRow = Database["public"]["Tables"]["timesheets"]["Row"];
type UserInsert = Database["public"]["Tables"]["users"]["Insert"];
type UserUpdate = Database["public"]["Tables"]["users"]["Update"];

const mapUserFromDb = (dbUser: any): User => {
  return {
    id: dbUser.id,
    tenant_id: dbUser.tenant_id,
    auth_user_id: dbUser.auth_user_id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role as UserRole,
    phone: dbUser.phone,
    hire_date: dbUser.hire_date,
    hourly_rate: dbUser.hourly_rate,
    assigned_venues: dbUser.assigned_venues || [],
    default_venue_id: dbUser.default_venue_id,
    pin: dbUser.pin,
    active: dbUser.active,
    is_station: dbUser.is_station,
    hospitality_role: dbUser.hospitality_role,
    station_type: dbUser.station_type,
    kds_config: dbUser.kds_config as KDSConfiguration,
    created_at: dbUser.created_at,
    updated_at: dbUser.updated_at,
  };
};

export const userService = {
  // =====================================================
  // USERS
  // =====================================================

  async getUsers(tenantId?: string): Promise<User[]> {
    let query = supabase.from("users").select("*").order("name");
    
    if (tenantId) {
      query = query.eq("tenant_id", tenantId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching users:", error);
      return [];
    }
    return data.map(mapUserFromDb);
  },

  async getUser(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return mapUserFromDb(data);
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      console.log("Getting auth user...");
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        // Handle auth errors gracefully - user not logged in is expected
        if (authError.message?.includes("session") || authError.name === "AuthSessionMissingError") {
          console.log("No active session - user not logged in");
          return null;
        }
        console.error("Auth error:", authError);
        return null;
      }
      
      if (!authUser) {
        console.log("No auth user found");
        return null;
      }
      
      console.log("Auth user found:", authUser.id);
      
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("auth_user_id", authUser.id)
        .maybeSingle();

      if (error) {
        console.error("Database error fetching user:", error);
        return null;
      }
      
      if (!data) {
        console.warn("No user record found for auth_user_id:", authUser.id);
        return null;
      }
      
      console.log("User record found:", data.id);
      return mapUserFromDb(data);
    } catch (error) {
      // Catch any unexpected errors including AuthSessionMissingError
      console.log("getCurrentUser: No session or error occurred, returning null");
      return null;
    }
  },

  async createUser(user: Omit<User, "id" | "created_at" | "updated_at">): Promise<User | null> {
    // Ensure empty strings are converted to null for optional fields
    const userData: UserInsert = {
      tenant_id: user.tenant_id,
      auth_user_id: user.auth_user_id || null,
      name: user.name,
      email: user.email || null,
      role: user.role,
      hospitality_role: user.hospitality_role || null,
      hourly_rate: user.hourly_rate || null,
      active: user.active !== undefined ? user.active : true,
      assigned_venues: user.assigned_venues || [],
      default_venue_id: user.default_venue_id || null,
      hire_date: user.hire_date || null,
      phone: user.phone || null,
      pin: user.pin || null,
      is_station: user.is_station || false,
      station_type: user.station_type || null,
      kds_config: user.kds_config ? (user.kds_config as any) : null,
    };
    
    const { data, error } = await supabase
      .from("users")
      .insert(userData)
      .select()
      .single();

    if (error) {
      console.error("Error creating user:", error);
      throw error;
    }
    return data ? mapUserFromDb(data) : null;
  },

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    // Ensure empty strings are converted to null for optional fields
    const updateData: UserUpdate = { 
      updated_at: new Date().toISOString(),
    };
    
    // Only include fields that are actually being updated
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.email !== undefined) updateData.email = updates.email || null;
    if (updates.role !== undefined) updateData.role = updates.role;
    if (updates.hospitality_role !== undefined) updateData.hospitality_role = updates.hospitality_role || null;
    if (updates.hourly_rate !== undefined) updateData.hourly_rate = updates.hourly_rate;
    if (updates.active !== undefined) updateData.active = updates.active;
    if (updates.assigned_venues !== undefined) updateData.assigned_venues = updates.assigned_venues;
    if (updates.default_venue_id !== undefined) updateData.default_venue_id = updates.default_venue_id || null;
    if (updates.hire_date !== undefined) updateData.hire_date = updates.hire_date || null;
    if (updates.phone !== undefined) updateData.phone = updates.phone || null;
    if (updates.pin !== undefined) updateData.pin = updates.pin || null;
    if (updates.is_station !== undefined) updateData.is_station = updates.is_station;
    if (updates.station_type !== undefined) updateData.station_type = updates.station_type || null;
    if (updates.kds_config !== undefined) updateData.kds_config = updates.kds_config ? (updates.kds_config as any) : null;
    
    const { data, error } = await supabase
      .from("users")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating user:", error);
      throw error;
    }
    return data ? mapUserFromDb(data) : null;
  },

  async deleteUser(id: string): Promise<boolean> {
    const { error } = await supabase
      .from("users")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  // =====================================================
  // SHIFTS
  // =====================================================

  async getShifts(venue_id?: string): Promise<Shift[]> {
    let query = supabase.from("shifts").select("*, users(name)").order("planned_start");

    if (venue_id) {
      query = query.eq("venue_id", venue_id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(row => this.mapShiftFromDb(row as any));
  },

  async createShift(shift: Omit<Shift, "id" | "created_at" | "updated_at" | "user">): Promise<Shift> {
    const shiftData = {
      venue_id: shift.venue_id,
      user_id: (shift as any).user_id,
      role: shift.role,
      planned_start: shift.planned_start,
      planned_end: shift.planned_end,
    };
    
    const { data, error } = await supabase
      .from("shifts")
      .insert([shiftData])
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return this.mapShiftFromDb(data as any);
  },

  async updateShift(id: string, updates: Partial<Omit<Shift, 'user'>>): Promise<Shift> {
    const { data, error } = await supabase
      .from("shifts")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return this.mapShiftFromDb(data as any);
  },

  async deleteShift(id: string): Promise<void> {
    const { error } = await supabase
      .from("shifts")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  // =====================================================
  // TIMESHEETS
  // =====================================================

  async getTimesheets(venue_id?: string, user_id?: string): Promise<Timesheet[]> {
    let query = supabase.from("timesheets").select("*, users(name)").order("clock_in", { ascending: false });

    if (venue_id) {
      query = query.eq("venue_id", venue_id);
    }
    if (user_id) {
      query = query.eq("user_id", user_id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(row => this.mapTimesheetFromDb(row as any));
  },

  async createTimesheet(timesheet: Omit<Timesheet, "id" | "created_at" | "updated_at" | "user">): Promise<Timesheet> {
    const { data, error } = await supabase
      .from("timesheets")
      .insert([{
        user_id: timesheet.user_id,
        venue_id: timesheet.venue_id,
        client_id: timesheet.client_id,
        clock_in: timesheet.clock_in,
        clock_out: timesheet.clock_out,
        breaks_minutes: timesheet.breaks_min,
        role: timesheet.role,
        hourly_rate: timesheet.hourly_rate,
        status: timesheet.status,
        approved_by: timesheet.approved_by,
        approved_at: timesheet.approved_at,
        allocation_splits: timesheet.allocations as any
      }])
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return this.mapTimesheetFromDb(data as any);
  },

  async updateTimesheet(id: string, updates: Partial<Omit<Timesheet, 'user'>>): Promise<Timesheet> {
    const updateData: { [key: string]: any } = { updated_at: new Date().toISOString() };
    
    if (updates.clock_out !== undefined) updateData.clock_out = updates.clock_out;
    if (updates.breaks_min !== undefined) updateData.breaks_minutes = updates.breaks_min;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.approved_by !== undefined) updateData.approved_by = updates.approved_by;
    if (updates.approved_at !== undefined) updateData.approved_at = updates.approved_at;
    if (updates.allocations !== undefined) updateData.allocation_splits = updates.allocations as any;
    
    const { data, error } = await supabase
      .from("timesheets")
      .update(updateData)
      .eq("id", id)
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return this.mapTimesheetFromDb(data as any);
  },

  async clockIn(user_id: string, venue_id: string, client_id: string, role: string, hourly_rate: number): Promise<Timesheet> {
    const timesheet: Omit<Timesheet, "id" | "created_at" | "updated_at" | "user"> = {
      user_id,
      venue_id,
      client_id,
      clock_in: new Date().toISOString(),
      breaks_min: 0,
      role,
      hourly_rate,
      status: "PENDING",
      allocations: [],
    };

    return this.createTimesheet(timesheet);
  },

  async clockOut(timesheetId: string): Promise<Timesheet> {
    return this.updateTimesheet(timesheetId, {
      clock_out: new Date().toISOString()
    });
  },

  // =====================================================
  // REAL-TIME SUBSCRIPTIONS
  // =====================================================

  subscribeToUsers(callback: (users: User[]) => void) {
    const channel = supabase
      .channel("users-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        async () => {
          const users = await this.getUsers();
          callback(users);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToTimesheets(venueId: string, callback: (timesheets: Timesheet[]) => void) {
    const channel = supabase
      .channel(`timesheets-${venueId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "timesheets",
          filter: `venue_id=eq.${venueId}`
        },
        async () => {
          const timesheets = await this.getTimesheets(venueId);
          callback(timesheets);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  // =====================================================
  // MAPPERS
  // =====================================================

  mapUserFromDb,

  mapShiftFromDb(row: any): Shift {
    return {
      id: row.id,
      venue_id: row.venue_id,
      employee_id: row.user_id,
      role: row.role,
      planned_start: row.planned_start,
      planned_end: row.planned_end,
    };
  },

  mapTimesheetFromDb(row: any): Timesheet {
    return {
      id: row.id,
      user_id: row.user_id,
      venue_id: row.venue_id,
      client_id: row.client_id,
      clock_in: row.clock_in,
      clock_out: row.clock_out || undefined,
      breaks_min: row.breaks_minutes || 0,
      role: row.role,
      hourly_rate: Number(row.hourly_rate),
      status: row.status as Timesheet["status"],
      approved_by: row.approved_by || undefined,
      approved_at: row.approved_at || undefined,
      allocations: (row.allocation_splits as unknown as Timesheet["allocations"]) || [],
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString(),
      user: row.users ? { name: row.users.name } : undefined
    };
  }
};
