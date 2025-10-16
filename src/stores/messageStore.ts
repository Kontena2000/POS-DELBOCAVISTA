
import { create } from "zustand";
import { messageService, Message } from "@/services/messageService";
import type { MessagePriority, MessageStatus, KitchenStation } from "@/types";


interface MessageState {
  messages: Message[];
  unreadMessages: Message[];
  unreadCount: number;
  loading: boolean;
  error: string | null;

  // Actions
  fetchMessages: (venueId: string) => Promise<void>;
  fetchUnreadMessages: (venueId: string, userId: string) => Promise<void>;
  createMessage: (message: Omit<Message, "id" | "created_at" | "updated_at" | "sender_name" | "replies">) => Promise<Message>;
  markAsRead: (id: string, userId: string) => Promise<Message>;
  deleteMessage: (id: string) => Promise<void>;
  createOrderIssue: (venueId: string, orderId: string, title: string, content: string, priority?: MessagePriority, station?: KitchenStation) => Promise<Message>;
  subscribeToMessages: (venueId: string) => () => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  messages: [],
  unreadMessages: [],
  unreadCount: 0,
  loading: false,
  error: null,

  fetchMessages: async (venueId) => {
    set({ loading: true, error: null });
    try {
      const messages = await messageService.getMessages(venueId);
      set({ messages, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchUnreadMessages: async (venueId, userId) => {
    set({ loading: true, error: null });
    try {
      const unreadMessages = await messageService.getUnreadMessages(venueId, userId);
      set({ unreadMessages, unreadCount: unreadMessages.length, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createMessage: async (messageData) => {
    set({ loading: true, error: null });
    try {
      const message = await messageService.createMessage(messageData);
      set((state) => ({
        messages: [message, ...state.messages],
        unreadMessages: [message, ...state.unreadMessages],
        unreadCount: state.unreadCount + 1,
        loading: false
      }));
      return message;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  markAsRead: async (id, userId) => {
    set({ loading: true, error: null });
    try {
      const message = await messageService.markAsRead(id, userId);
      set((state) => ({
        messages: state.messages.map((m) => (m.id === id ? message : m)),
        unreadMessages: state.unreadMessages.filter((m) => m.id !== id),
        unreadCount: state.unreadMessages.filter((m) => m.id !== id).length,
        loading: false
      }));
      return message;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deleteMessage: async (id) => {
    set({ loading: true, error: null });
    try {
      await messageService.deleteMessage(id);
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== id),
        unreadMessages: state.unreadMessages.filter((m) => m.id !== id),
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  createOrderIssue: async (venueId, orderId, title, content, priority, station) => {
    set({ loading: true, error: null });
    try {
      const message = await messageService.createOrderIssue(venueId, orderId, title, content, priority, station);
      set((state) => ({
        messages: [message, ...state.messages],
        unreadMessages: [message, ...state.unreadMessages],
        loading: false
      }));
      return message;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  subscribeToMessages: (venueId) => {
    return messageService.subscribeToMessages(venueId, (messages) => {
      const userId = ""; // TODO: get current user id from auth store
      const unread = messages.filter(m => m.read_by && !m.read_by.includes(userId));
      set({ messages, unreadMessages: unread, unreadCount: unread.length });
    });
  }
}));
