import { createContext, useContext, useState, ReactNode, useMemo, useCallback } from "react";
import type { Client, Venue, User } from "@/types";

interface AppContextType {
  activeClient: Client | null;
  activeVenue: Venue | null;
  currentUser: User | null;
  setActiveClient: (client: Client | null) => void;
  setActiveVenue: (venue: Venue | null) => void;
  setCurrentUser: (user: User | null) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeClient, setActiveClientState] = useState<Client | null>(null);
  const [activeVenue, setActiveVenueState] = useState<Venue | null>(null);
  const [currentUser, setCurrentUserState] = useState<User | null>(null);

  const setActiveClient = (client: Client | null) => {
    console.log("AppContext: Setting active client", client?.name);
    setActiveClientState(client);
  };

  const setActiveVenue = (venue: Venue | null) => {
    console.log("AppContext: Setting active venue", venue?.name);
    setActiveVenueState(venue);
  };

  const setCurrentUser = (user: User | null) => {
    console.log("AppContext: Setting current user", user?.name);
    setCurrentUserState(user);
  };

  const value = useMemo(() => ({
    activeClient,
    activeVenue,
    currentUser,
    setActiveClient,
    setActiveVenue,
    setCurrentUser,
  }), [
    activeClient,
    activeVenue,
    currentUser,
    setActiveClient,
    setActiveVenue,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
