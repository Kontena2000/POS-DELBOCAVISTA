import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Client, Venue, FloorPlan } from "@/types";

type ClientRow = Database["public"]["Tables"]["clients"]["Row"];
type VenueRow = Database["public"]["Tables"]["venues"]["Row"];

export const venueService = {
  async getClients(): Promise<Client[]> {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("name");

    if (error) throw error;
    return (data || []).map(row => venueService.mapClientFromDb(row));
  },

  async getClient(id: string): Promise<Client> {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return venueService.mapClientFromDb(data);
  },

  async createClient(client: Omit<Client, "id" | "created_at" | "updated_at">): Promise<Client> {
    const { data, error } = await supabase
      .from("clients")
      .insert([client])
      .select()
      .single();

    if (error) throw error;
    return venueService.mapClientFromDb(data);
  },

  async updateClient(id: string, updates: Partial<Client>): Promise<Client> {
    const { data, error } = await supabase
      .from("clients")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return venueService.mapClientFromDb(data);
  },

  async deleteClient(id: string): Promise<void> {
    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  async getVenues(tenantId?: string): Promise<Venue[]> {
    let query = supabase.from("venues").select("*");
    
    if (tenantId) {
      query = query.eq("tenant_id", tenantId);
    }

    const { data, error } = await query.order("name");

    if (error) {
      console.error("Error fetching venues:", error);
      throw error;
    }
    
    const rows = data as VenueRow[];
    return (rows || []).map(row => venueService.mapVenueFromDb(row));
  },

  async getVenuesByClient(client_id: string): Promise<Venue[]> {
    const response = await supabase
      .from("venues")
      .select("*")
      .eq("client_id", client_id)
      .order("name");

    const { data, error } = response;

    if (error) throw error;
    
    const rows = data as VenueRow[];
    return (rows || []).map(row => venueService.mapVenueFromDb(row));
  },

  async getVenue(id: string): Promise<Venue | null> {
    const { data, error } = await supabase
      .from("venues")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    const row = data as VenueRow;
    return row ? venueService.mapVenueFromDb(row) : null;
  },

  async getVenuesByIds(ids: string[]): Promise<Venue[]> {
    if (!ids || ids.length === 0) {
      return [];
    }
    const { data, error } = await supabase
      .from("venues")
      .select("*")
      .in("id", ids);

    if (error) {
      console.error("Error fetching venues by IDs:", error);
      throw error;
    }

    const rows = data as VenueRow[];
    return (rows || []).map(row => venueService.mapVenueFromDb(row));
  },

  async createVenue(venue: Omit<Venue, "id" | "created_at" | "updated_at">): Promise<Venue> {
    const { floor_plan, ...restOfVenue } = venue;
    const insertData: any = {
      ...restOfVenue,
      floor_plan: floor_plan ? JSON.parse(JSON.stringify(floor_plan)) : null,
    };

    const { data, error } = await supabase
      .from("venues")
      .insert([insertData])
      .select()
      .single();

    if (error) throw error;
    const row = data as VenueRow;
    return venueService.mapVenueFromDb(row);
  },

  async updateVenue(id: string, updates: Partial<Venue>): Promise<Venue> {
    const { floor_plan, ...restOfUpdates } = updates;
    const updateData: any = { 
      ...restOfUpdates, 
      updated_at: new Date().toISOString() 
    };
    
    if (updates.hasOwnProperty('floor_plan')) {
      updateData.floor_plan = floor_plan ? JSON.parse(JSON.stringify(floor_plan)) : null;
    }

    const { data, error } = await supabase
      .from("venues")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    const row = data as VenueRow;
    return venueService.mapVenueFromDb(row);
  },

  async deleteVenue(id: string): Promise<void> {
    const { error } = await supabase
      .from("venues")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  subscribeToClients(callback: (clients: Client[]) => void) {
    const channel = supabase
      .channel("clients-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clients" },
        async () => {
          const clients = await venueService.getClients();
          callback(clients);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToVenues(callback: (venues: Venue[]) => void) {
    const channel = supabase
      .channel("venues-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "venues" },
        async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const tenantId = user.user_metadata?.tenant_id;
            if (tenantId) {
                const venues = await venueService.getVenues(tenantId);
                callback(venues);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  mapClientFromDb(row: ClientRow): Client {
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      name: row.name,
      legal_name: row.legal_name || undefined,
      npwp: row.npwp || undefined,
      billing_email: row.billing_email,
      currency: row.currency,
      management_fee_percentage: Number(row.management_fee_percentage || 0),
      fixed_fee: row.fixed_fee ? Number(row.fixed_fee) : undefined,
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString()
    };
  },

  mapVenueFromDb(row: VenueRow): Venue {
    let floorPlan: FloorPlan | undefined;
    
    if (row.floor_plan && typeof row.floor_plan === 'object') {
      try {
        const parsed = row.floor_plan as any;
        if (parsed.id && parsed.elements && Array.isArray(parsed.elements)) {
          floorPlan = parsed as FloorPlan;
        }
      } catch (e) {
        console.error("Failed to parse floor_plan:", e);
      }
    }

    return {
      id: row.id,
      client_id: row.client_id,
      tenant_id: row.tenant_id || "",
      name: row.name,
      timezone: row.timezone,
      tax_rate: Number(row.tax_rate || 0),
      service_charge_rate: Number(row.service_charge_rate || 0),
      kiosk_mode_enabled: row.kiosk_mode_enabled || false,
      floor_plan: floorPlan,
      xendit_api_key: row.xendit_api_key || undefined,
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString()
    };
  }
};
