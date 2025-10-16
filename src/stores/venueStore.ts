import { create } from "zustand";
import { venueService } from "@/services/venueService";
import type { Client, Venue } from "@/types";

export interface VenueStore {
  clients: Client[];
  venues: Venue[];
  activeVenue: Venue | null;
  loading: boolean;
  error: string | null;
  fetchClients: () => Promise<void>;
  fetchVenues: (tenantId: string) => Promise<void>;
  fetchVenuesByClient: (clientId: string) => Promise<void>;
  subscribeToClients: () => () => void;
  subscribeToVenues: (tenantId: string) => () => void;
  setActiveVenue: (venue: Venue | null) => void;
}

export const useVenueStore = create<VenueStore>((set, get) => ({
  clients: [],
  venues: [],
  activeVenue: null,
  loading: false,
  error: null,
  
  fetchClients: async () => {
    set({ loading: true, error: null });
    try {
      const clients = await venueService.getClients();
      set({ clients, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  
  fetchVenues: async (tenantId: string) => {
    try {
      set({ loading: true, error: null });
      const venues = await venueService.getVenues(tenantId);
      console.log("fetchVenues: Loaded venues", venues.length);
      set({ venues, loading: false });
    } catch (err) {
      console.error("Error fetching venues:", err);
      set({ venues: [], loading: false, error: "Failed to fetch venues" });
    }
  },
  
  fetchVenuesByClient: async (clientId: string) => {
    set({ loading: true, error: null });
    try {
      const venues = await venueService.getVenuesByClient(clientId);
      console.log("fetchVenuesByClient: Loaded client venues", venues.length);
      // Only update venues for this specific client, keep others
      set(state => {
        const otherVenues = state.venues.filter(v => v.client_id !== clientId);
        const updatedVenues = [...otherVenues, ...venues];
        console.log("fetchVenuesByClient: Total venues after merge", updatedVenues.length);
        return { venues: updatedVenues, loading: false };
      });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  
  subscribeToClients: () => {
    const unsubscribe = venueService.subscribeToClients((clients) => {
      console.log("subscribeToClients: Received update", clients.length);
      set({ clients });
    });
    return unsubscribe;
  },
  
  subscribeToVenues: (tenantId: string) => {
    const unsubscribe = venueService.subscribeToVenues((venues) => {
      console.log("subscribeToVenues: Received update", venues.length);
      set({ venues });
    });
    return unsubscribe;
  },

  setActiveVenue: (venue: Venue | null) => {
    set({ activeVenue: venue });
  }
}));
