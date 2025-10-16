import { supabase } from "@/integrations/supabase/client";
import type { User } from "@/types";
import { userService } from "./userService";

export interface POSAuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

export const posAuthService = {
  /**
   * Authenticate user with phone number and PIN for POS access
   */
  async authenticateWithPhonePin(
    phone: string,
    pin: string,
    tenantId?: string
  ): Promise<POSAuthResult> {
    try {
      const query = supabase
        .from("users")
        .select("*")
        .eq("phone", phone)
        .eq("pin", pin)
        .eq("active", true)
        .eq("is_station", false);

      if (tenantId) {
        query.eq("tenant_id", tenantId);
      }

      const { data, error } = await query.single();

      if (error || !data) {
        return {
          success: false,
          error: "Invalid phone number or PIN",
        };
      }

      const user = userService.mapUserFromDb(data);

      if (typeof window !== "undefined") {
        localStorage.setItem("pos_user_session", JSON.stringify({
          userId: user.id,
          authenticatedAt: new Date().toISOString(),
        }));
      }

      return {
        success: true,
        user,
      };
    } catch (error) {
      console.error("POS authentication error:", error);
      return {
        success: false,
        error: "Authentication failed. Please try again.",
      };
    }
  },

  /**
   * Get current POS session user
   * Returns null only if session doesn't exist or user is invalid
   * Throws error for temporary issues (network, database)
   */
  async getCurrentPOSUser(): Promise<User | null> {
    try {
      if (typeof window === "undefined") return null;

      const sessionData = localStorage.getItem("pos_user_session");
      if (!sessionData) {
        return null;
      }

      const session = JSON.parse(sessionData);
      const { userId } = session;

      if (!userId) {
        this.clearPOSSession();
        return null;
      }

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .eq("active", true)
        .single();

      if (error) {
        // Only clear session if the user is actually not found (PGRST116)
        // For other errors (network, permissions), keep the session and throw
        if (error.code === "PGRST116") {
          // User not found - clear session
          this.clearPOSSession();
          return null;
        }
        // For other errors, throw to let caller handle
        throw error;
      }

      if (!data) {
        this.clearPOSSession();
        return null;
      }

      return userService.mapUserFromDb(data);
    } catch (error) {
      console.error("Error getting current POS user:", error);
      // Don't clear session on temporary errors - let the caller decide
      throw error;
    }
  },

  /**
   * Clear POS session
   */
  clearPOSSession(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pos_user_session");
      localStorage.removeItem("pos_selected_venue");
    }
  },

  /**
   * Store selected venue for POS session
   */
  setSelectedVenue(venueId: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("pos_selected_venue", venueId);
    }
  },

  /**
   * Get selected venue for POS session
   */
  getSelectedVenue(): string | null {
    if (typeof window !== "undefined") {
      return localStorage.getItem("pos_selected_venue");
    }
    return null;
  },

  /**
   * Clear selected venue
   */
  clearSelectedVenue(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pos_selected_venue");
    }
  },

  /**
   * Store selected menu for POS session
   */
  setSelectedMenu(menuId: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("pos_selected_menu", menuId);
    }
  },

  /**
   * Get selected menu for POS session
   */
  getSelectedMenu(): string | null {
    if (typeof window !== "undefined") {
      return localStorage.getItem("pos_selected_menu");
    }
    return null;
  },

  /**
   * Clear selected menu
   */
  clearSelectedMenu(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pos_selected_menu");
    }
  },
};
