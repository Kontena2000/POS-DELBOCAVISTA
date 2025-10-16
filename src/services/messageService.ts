
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Message, MessagePriority, KitchenStation } from "@/types";

type MessageRow = Database["public"]["Tables"]["messages"]["Row"] & {
    users: { name: string } | null;
    station?: string | null;
};

// This type is for inserts, which shouldn't contain the joined 'users' property
type MessageInsert = Database["public"]["Tables"]["messages"]["Insert"];


const mapMessageFromDb = (row: MessageRow): Message => {
    return {
      id: row.id,
      venue_id: row.venue_id,
      order_id: row.order_id || undefined,
      type: row.type as Message["type"],
      priority: row.priority as Message["priority"],
      title: row.title,
      content: row.content,
      sender_id: row.sender_id,
      sender_name: row.users?.name || "System",
      read_by: (row.read_by as string[]) || [],
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString(),
      station: (row.station as KitchenStation) || undefined,
    };
  };

export type { Message };

export const messageService = {
  async getMessages(venueId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from("messages")
      .select("*, users(name)")
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map(row => mapMessageFromDb(row as unknown as MessageRow));
  },

  async getMessage(id: string): Promise<Message> {
    const { data, error } = await supabase
      .from("messages")
      .select("*, users(name)")
      .eq("id", id)
      .single();

    if (error) throw error;
    return mapMessageFromDb(data as unknown as MessageRow);
  },

  async getUnreadMessages(venueId: string, userId: string): Promise<Message[]> {
    const messages = await this.getMessages(venueId);
    return messages.filter(m => m.read_by && !m.read_by.includes(userId));
  },

  async createMessage(message: Omit<Message, "id" | "created_at" | "updated_at" | "sender_name" | "replies">): Promise<Message> {
    const { data, error } = await supabase
      .from("messages")
      .insert([message as MessageInsert])
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return mapMessageFromDb(data as unknown as MessageRow);
  },

  async markAsRead(id: string, userId: string): Promise<Message> {
    const message = await this.getMessage(id);
    const readBy = [...(message.read_by || [])];
    
    if (!readBy.includes(userId)) {
      readBy.push(userId);
    }

    const { data, error } = await supabase
      .from("messages")
      .update({ 
        read_by: readBy,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*, users(name)")
      .single();

    if (error) throw error;
    return mapMessageFromDb(data as unknown as MessageRow);
  },

  async deleteMessage(id: string): Promise<void> {
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  async createOrderIssue(
    venue_id: string,
    order_id: string,
    title: string,
    content: string,
    priority: MessagePriority = "NORMAL",
    station?: KitchenStation
  ): Promise<Message> {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) throw new Error("User not authenticated to create order issue");
    
    const { data: userProfile } = await supabase.from('users').select('id').eq('auth_user_id', authData.user.id).single();
    if (!userProfile) throw new Error("User profile not found");
    
    const message: Omit<Message, "id" | "created_at" | "updated_at" | "sender_name" | "replies"> = {
      venue_id,
      order_id,
      type: "ORDER_ISSUE",
      priority,
      title,
      content,
      sender_id: userProfile.id,
      station: station,
      read_by: []
    };

    return this.createMessage(message);
  },

  subscribeToMessages(venueId: string, callback: (messages: Message[]) => void) {
    const channel = supabase
      .channel(`messages-${venueId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `venue_id=eq.${venueId}`
        },
        async () => {
          const messages = await this.getMessages(venueId);
          callback(messages);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
