import { create } from "zustand";
import { userService } from "@/services/userService";
import type { User, Shift, Timesheet } from "@/types";
import { authService } from "@/services/authService";

interface UserState {
  users: User[];
  currentUser: User | null;
  shifts: Shift[];
  timesheets: Timesheet[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchUsers: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  createUser: (user: Omit<User, "id" | "created_at" | "updated_at">) => Promise<User>;
  updateUser: (id: string, updates: Partial<User>) => Promise<User>;
  deleteUser: (id: string) => Promise<void>;
  fetchShifts: (venueId?: string) => Promise<void>;
  createShift: (shift: Omit<Shift, "id" | "created_at" | "updated_at" | "user">) => Promise<Shift>;
  updateShift: (id: string, updates: Partial<Omit<Shift, "user">>) => Promise<Shift>;
  deleteShift: (id: string) => Promise<void>;
  fetchTimesheets: (venueId?: string, userId?: string) => Promise<void>;
  createTimesheet: (timesheet: Omit<Timesheet, "id" | "created_at" | "updated_at" | "user">) => Promise<Timesheet>;
  updateTimesheet: (id: string, updates: Partial<Omit<Timesheet, "user">>) => Promise<Timesheet>;
  clockIn: (userId: string, venueId: string, clientId: string, role: string, hourlyRate: number) => Promise<Timesheet>;
  clockOut: (timesheetId: string) => Promise<Timesheet>;
  subscribeToUsers: () => () => void;
  subscribeToTimesheets: (venueId: string) => () => void;
  setCurrentUser: (user: User | null) => void;
  logout: () => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  users: [],
  currentUser: null,
  shifts: [],
  timesheets: [],
  loading: true,
  error: null,

  fetchUsers: async () => {
    const { currentUser } = get();
    if (!currentUser?.tenant_id) {
      set({ error: "Cannot fetch users without a tenant context.", loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const users = await userService.getUsers(currentUser.tenant_id);
      set({ users, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchCurrentUser: async () => {
    set({ loading: true, error: null });
    try {
      console.log("Fetching current user...");
      const user = await userService.getCurrentUser();
      console.log("Current user fetched:", user);
      
      if (!user) {
        console.warn("No current user found in database");
        set({ currentUser: null, loading: false, error: "No user found" });
        return;
      }
      
      set({ currentUser: user, loading: false });
    } catch (error) {
      console.error("Error fetching current user:", error);
      set({ error: (error as Error).message, loading: false, currentUser: null });
    }
  },

  createUser: async (userData) => {
    set({ loading: true, error: null });
    try {
      const user = await userService.createUser(userData);
      set((state) => ({
        users: [...state.users, user],
        loading: false
      }));
      return user;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updateUser: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const user = await userService.updateUser(id, updates);
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? user : u)),
        currentUser: state.currentUser?.id === id ? user : state.currentUser,
        loading: false
      }));
      return user;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deleteUser: async (id) => {
    set({ loading: true, error: null });
    try {
      await userService.deleteUser(id);
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  fetchShifts: async (venueId) => {
    set({ loading: true, error: null });
    try {
      const shifts = await userService.getShifts(venueId);
      set({ shifts, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createShift: async (shiftData) => {
    set({ loading: true, error: null });
    try {
      const shift = await userService.createShift(shiftData);
      set((state) => ({
        shifts: [...state.shifts, shift],
        loading: false
      }));
      return shift;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updateShift: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const shift = await userService.updateShift(id, updates);
      set((state) => ({
        shifts: state.shifts.map((s) => (s.id === id ? shift : s)),
        loading: false
      }));
      return shift;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deleteShift: async (id) => {
    set({ loading: true, error: null });
    try {
      await userService.deleteShift(id);
      set((state) => ({
        shifts: state.shifts.filter((s) => s.id !== id),
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  fetchTimesheets: async (venueId, userId) => {
    set({ loading: true, error: null });
    try {
      const timesheets = await userService.getTimesheets(venueId, userId);
      set({ timesheets, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createTimesheet: async (timesheetData) => {
    set({ loading: true, error: null });
    try {
      const timesheet = await userService.createTimesheet(timesheetData);
      set((state) => ({
        timesheets: [timesheet, ...state.timesheets],
        loading: false
      }));
      return timesheet;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updateTimesheet: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const timesheet = await userService.updateTimesheet(id, updates);
      set((state) => ({
        timesheets: state.timesheets.map((t) => (t.id === id ? timesheet : t)),
        loading: false
      }));
      return timesheet;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  clockIn: async (userId, venueId, clientId, role, hourlyRate) => {
    set({ loading: true, error: null });
    try {
      const timesheet = await userService.clockIn(userId, venueId, clientId, role, hourlyRate);
      set((state) => ({
        timesheets: [timesheet, ...state.timesheets],
        loading: false
      }));
      return timesheet;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  clockOut: async (timesheetId) => {
    set({ loading: true, error: null });
    try {
      const timesheet = await userService.clockOut(timesheetId);
      set((state) => ({
        timesheets: state.timesheets.map((t) => (t.id === timesheetId ? timesheet : t)),
        loading: false
      }));
      return timesheet;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  subscribeToUsers: () => {
    return userService.subscribeToUsers((users) => {
      set({ users });
    });
  },

  subscribeToTimesheets: (venueId) => {
    return userService.subscribeToTimesheets(venueId, (timesheets) => {
      set({ timesheets });
    });
  },

  setCurrentUser: (user) => {
    set({ currentUser: user });
  },

  logout: async () => {
    try {
      await authService.signOut();
      set({ currentUser: null });
    } catch (error) {
      console.error("Error logging out", error);
    }
  },
}));
