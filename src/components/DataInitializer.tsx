import { useEffect, useRef } from "react";
import { useApp } from "@/contexts/AppContext";
import { 
  useVenueStore, 
  useOrderStore, 
  useUserStore, 
  useInventoryStore, 
  useSupplierStore, 
  useMessageStore 
} from "@/stores";

// This component centralizes data fetching and subscriptions
export function DataInitializer() {
  const { activeClient, activeVenue, setActiveClient, setActiveVenue, setCurrentUser } = useApp();
  const { clients, venues, fetchClients, fetchVenues, subscribeToVenues } = useVenueStore();
  const { fetchOrders, subscribeToOrders } = useOrderStore();
  const { fetchUsers, fetchCurrentUser, subscribeToTimesheets, currentUser: storeCurrentUser } = useUserStore();
  const { fetchInventoryItems, subscribeToInventory } = useInventoryStore();
  const { fetchSuppliers } = useSupplierStore();
  const { fetchMessages, subscribeToMessages } = useMessageStore();
  
  const initialFetchDone = useRef(false);

  // 1. Initial data fetch and setup venue subscription
  useEffect(() => {
    if (initialFetchDone.current) return;
    
    console.log("DataInitializer: Starting initial data fetch");
    initialFetchDone.current = true;
    
    fetchClients();
    fetchCurrentUser().then(() => {
      const tenantId = useUserStore.getState().currentUser?.tenant_id;
      if (tenantId) {
        console.log("DataInitializer: Fetching users and venues for tenant", tenantId);
        fetchUsers();
        fetchVenues(tenantId);
      }
    });
  }, [fetchClients, fetchUsers, fetchCurrentUser, fetchVenues]);

  // 2. Setup venue subscription once we have tenant ID
  useEffect(() => {
    if (!storeCurrentUser?.tenant_id) return;
    
    console.log("DataInitializer: Setting up venue subscription");
    const unsubscribe = subscribeToVenues(storeCurrentUser.tenant_id);
    
    return () => {
      console.log("DataInitializer: Cleaning up venue subscription");
      unsubscribe();
    };
  }, [storeCurrentUser?.tenant_id, subscribeToVenues]);

  // 3. Sync current user from store to AppContext
  useEffect(() => {
    if (storeCurrentUser) {
      console.log("DataInitializer: Syncing currentUser to AppContext", storeCurrentUser.name);
      setCurrentUser(storeCurrentUser);
    }
  }, [storeCurrentUser, setCurrentUser]);

  // 4. Set active client once clients are loaded
  useEffect(() => {
    if (clients.length > 0 && !activeClient) {
      console.log("DataInitializer: Setting first client as active", clients[0].name);
      setActiveClient(clients[0]);
    }
  }, [clients, activeClient, setActiveClient]);

  // 5. Set active venue once venues for the client are available
  useEffect(() => {
    if (activeClient && venues.length > 0) {
      const clientVenues = venues.filter(v => v.client_id === activeClient.id);
      console.log("DataInitializer: Found client venues", clientVenues.length);
      
      if (clientVenues.length > 0 && (!activeVenue || activeVenue.client_id !== activeClient.id)) {
        console.log("DataInitializer: Setting first client venue as active", clientVenues[0].name);
        setActiveVenue(clientVenues[0]);
      }
    }
  }, [activeClient, venues, activeVenue, setActiveVenue]);

  // 6. Fetch data and create subscriptions based on the active venue
  useEffect(() => {
    if (activeVenue?.id) {
      const venueId = activeVenue.id;
      const clientId = activeVenue.client_id;
      
      console.log("DataInitializer: Setting up data for active venue", activeVenue.name);
      
      // Fetch data for the active venue
      fetchOrders(venueId);
      fetchInventoryItems(venueId);
      fetchSuppliers(clientId, venueId);
      fetchMessages(venueId);
      
      // Set up real-time subscriptions
      const unsubOrders = subscribeToOrders(venueId);
      const unsubMessages = subscribeToMessages(venueId);
      const unsubTimesheets = subscribeToTimesheets(venueId);
      const unsubInventory = subscribeToInventory(venueId);

      // Cleanup on component unmount or when venue changes
      return () => {
        console.log("DataInitializer: Cleaning up venue subscriptions");
        unsubOrders();
        unsubMessages();
        unsubTimesheets();
        unsubInventory();
      };
    }
  }, [
    activeVenue, 
    fetchOrders, 
    fetchInventoryItems, 
    fetchSuppliers, 
    fetchMessages,
    subscribeToOrders,
    subscribeToMessages,
    subscribeToTimesheets,
    subscribeToInventory,
  ]);

  return null;
}
