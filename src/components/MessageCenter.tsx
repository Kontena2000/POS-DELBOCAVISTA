import { useState } from "react";
import { Bell, X, MessageSquare, AlertTriangle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Message, MessagePriority, User } from "@/types";
import { cn } from "@/lib/utils";
import { useMessageStore } from "@/stores";

interface MessageCenterProps {
  currentUser: User;
  venueId: string;
}

export function MessageCenter({ currentUser, venueId }: MessageCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyText, setReplyText] = useState("");
  const [showNewMessageDialog, setShowNewMessageDialog] = useState(false);
  const [newMessage, setNewMessage] = useState({ title: "", content: "" });

  const { messages, createMessage, markAsRead } = useMessageStore();

  const unreadMessages = messages.filter(m => m.read_by && !m.read_by.includes(currentUser.id));
  const unreadCount = unreadMessages.length;

  const getPriorityColor = (priority: MessagePriority) => {
    switch (priority) {
      case "URGENT": return "bg-red-500";
      case "HIGH": return "bg-orange-500";
      case "NORMAL": return "bg-blue-500";
      case "LOW": return "bg-gray-500";
    }
  };

  const getPriorityIcon = (priority: MessagePriority) => {
    if (priority === "URGENT" || priority === "HIGH") {
      return <AlertTriangle className="h-4 w-4" />;
    }
    return <MessageSquare className="h-4 w-4" />;
  };

  const handleMessageClick = (message: Message) => {
    setSelectedMessage(message);
    if (message.read_by && !message.read_by.includes(currentUser.id)) {
      markAsRead(message.id, currentUser.id);
    }
  };

  const handleSendReply = () => {
    if (!selectedMessage || !replyText.trim()) return;

    const replyData: Omit<Message, "id" | "created_at" | "updated_at" | "replies" | "sender_name"> = {
        venue_id: venueId,
        type: selectedMessage.type,
        priority: "NORMAL",
        order_id: selectedMessage.order_id,
        sender_id: currentUser.id,
        title: `Re: ${selectedMessage.title}`,
        content: replyText,
        station: selectedMessage.station,
        read_by: [],
    };
    
    createMessage(replyData);

    setReplyText("");
    setSelectedMessage(null);
  };

  const handleReply = () => {
    if (selectedMessage && replyText.trim() && currentUser) {
      const replyData: Omit<Message, "id" | "created_at" | "updated_at" | "replies" | "sender_name"> = {
        venue_id: selectedMessage.venue_id,
        order_id: selectedMessage.order_id,
        type: "GENERAL",
        priority: "NORMAL",
        title: `Re: ${selectedMessage.title}`,
        content: replyText,
        sender_id: currentUser.id,
        station: selectedMessage.station,
        read_by: []
      };

      createMessage(replyData);
      setReplyText("");
    }
  };

  const handleNewMessage = () => {
    if (newMessage.content.trim() && currentUser) {
      const messageData: Omit<Message, "id" | "created_at" | "updated_at" | "replies" | "sender_name"> = {
        venue_id: venueId,
        type: "GENERAL",
        priority: "NORMAL",
        title: newMessage.title,
        content: newMessage.content,
        sender_id: currentUser.id,
        read_by: []
      };
      
      createMessage(messageData);
      setShowNewMessageDialog(false);
      setNewMessage({ title: "", content: "" });
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative">
      {/* Message Center Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Message Panel */}
      {isOpen && (
        <Card className="absolute right-0 top-12 w-96 max-h-[600px] shadow-xl z-50 border-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Messages
              {unreadCount > 0 && (
                <Badge variant="destructive">{unreadCount} new</Badge>
              )}
            </CardTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {selectedMessage ? (
              // Message Detail View
              <div className="flex flex-col h-[500px]">
                <div className="p-4 border-b">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedMessage(null)}
                    className="mb-2"
                  >
                    ← Back
                  </Button>
                  <div className="flex items-start gap-2">
                    <div className={cn("p-1 rounded", getPriorityColor(selectedMessage.priority))}>
                      {getPriorityIcon(selectedMessage.priority)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{selectedMessage.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        From: {selectedMessage.sender_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatTime(selectedMessage.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
                
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    <div className="bg-muted p-3 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{selectedMessage.content}</p>
                    </div>
                    
                    {selectedMessage.replies && selectedMessage.replies.length > 0 && (
                      <div className="space-y-2 ml-4 border-l-2 pl-4">
                        {selectedMessage.replies.map((reply) => (
                          <div key={reply.id} className="bg-muted/50 p-2 rounded">
                            <p className="text-xs font-semibold">{reply.sender_name}</p>
                            <p className="text-sm">{reply.content}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatTime(reply.created_at)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type your reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="min-h-[60px]"
                    />
                    <Button 
                      size="icon"
                      onClick={handleSendReply}
                      disabled={!replyText.trim()}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              // Message List View
              <ScrollArea className="h-[500px]">
                <div className="p-2">
                  {messages.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No messages</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {messages
                        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((message) => {
                          const isUnread = !message.read_by.includes(currentUser.id);
                          return (
                            <button
                              key={message.id}
                              onClick={() => handleMessageClick(message)}
                              className={cn(
                                "w-full text-left p-3 rounded-lg hover:bg-muted transition-colors",
                                isUnread && "bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500"
                              )}
                            >
                              <div className="flex items-start gap-2">
                                <div className={cn("p-1 rounded flex-shrink-0", getPriorityColor(message.priority))}>
                                  {getPriorityIcon(message.priority)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className={cn(
                                      "font-medium text-sm truncate",
                                      isUnread && "font-bold"
                                    )}>
                                      {message.title}
                                    </h4>
                                    {message.order_id && (
                                      <Badge variant="outline" className="text-xs">
                                        Order
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {message.content}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-muted-foreground">
                                      {message.sender_name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      •
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {formatTime(message.created_at)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
