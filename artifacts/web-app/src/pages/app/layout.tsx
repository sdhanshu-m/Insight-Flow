import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGetMe, useGetChats, useCreateChat, useDeleteChat } from "@workspace/api-client-react";
import { ChatView } from "./chat-view";
import { Button } from "@/components/ui/button";
import { Plus, MessageSquare, LogOut, Trash2, Crown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Splash } from "../splash";

export function AppLayout() {
  const [, setLocation] = useLocation();
  const { data: userRes, isLoading: isUserLoading, error: userError } = useGetMe({
    query: { retry: 1 }
  });
  const { data: chatsRes } = useGetChats();
  const { mutateAsync: createChat, isPending: isCreating } = useCreateChat();
  const { mutateAsync: deleteChat } = useDeleteChat();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Restore session logic
  useEffect(() => {
    const handleAuthExpired = () => {
      toast({ title: "Session expired", description: "Please log in again." });
      setLocation("/login");
    };
    window.addEventListener("auth-expired", handleAuthExpired);
    return () => window.removeEventListener("auth-expired", handleAuthExpired);
  }, [setLocation, toast]);

  useEffect(() => {
    if (!isUserLoading && (!userRes?.success || userError)) {
      setLocation("/login");
    }
  }, [userRes, isUserLoading, userError, setLocation]);

  // Restore last chat
  useEffect(() => {
    const saved = localStorage.getItem("last_active_chat");
    if (saved && chatsRes?.data?.find(c => c.id === saved)) {
      setActiveChatId(saved);
    } else if (chatsRes?.data && chatsRes.data.length > 0 && !activeChatId) {
      setActiveChatId(chatsRes.data[0].id);
    }
  }, [chatsRes?.data, activeChatId]);

  useEffect(() => {
    if (activeChatId) localStorage.setItem("last_active_chat", activeChatId);
  }, [activeChatId]);

  const handleNewChat = async () => {
    try {
      const res = await createChat({ data: { title: "New Conversation" } });
      if (res.success && res.data) {
        setActiveChatId(res.data.id);
        queryClient.invalidateQueries({ queryKey: ['/api/chats'] });
        setMobileMenuOpen(false);
      }
    } catch (err) {
      toast({ title: "Failed to create chat", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteChat({ chatId: id });
      queryClient.invalidateQueries({ queryKey: ['/api/chats'] });
      if (activeChatId === id) setActiveChatId(null);
    } catch (err) {
      toast({ title: "Failed to delete chat", variant: "destructive" });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    queryClient.clear();
    setLocation("/login");
  };

  if (isUserLoading || !userRes?.success) return <Splash />;

  const user = userRes.data!;

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      
      {/* Mobile Header */}
      <div className="md:hidden absolute top-0 left-0 right-0 h-14 bg-sidebar border-b border-border z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-6 h-6 object-contain" />
          <span className="font-display font-bold">FinanceAI</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-30 w-72 bg-sidebar border-r border-border flex flex-col transition-transform duration-300 md:relative md:translate-x-0",
        mobileMenuOpen ? "translate-x-0 mt-14 h-[calc(100vh-3.5rem)]" : "-translate-x-full"
      )}>
        <div className="p-4 hidden md:flex items-center gap-3 mb-2">
           <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-8 h-8 object-contain" />
           <span className="font-display font-bold text-xl tracking-tight">FinanceAI</span>
        </div>
        
        <div className="px-4 pb-4">
          <Button onClick={handleNewChat} disabled={isCreating} className="w-full justify-start gap-2 h-12 rounded-xl text-sm font-medium">
            <Plus className="w-4 h-4" />
            New Chat
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 space-y-1 custom-scrollbar">
          <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 mt-2">Recent</p>
          {chatsRes?.data?.map((chat) => (
            <div 
              key={chat.id}
              onClick={() => { setActiveChatId(chat.id); setMobileMenuOpen(false); }}
              className={cn(
                "group flex items-center justify-between w-full px-3 py-3 rounded-lg cursor-pointer transition-colors",
                activeChatId === chat.id ? "bg-primary/10 text-primary" : "text-sidebar-foreground hover:bg-sidebar-hover hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="truncate text-sm font-medium">{chat.title || "New Chat"}</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive shrink-0"
                onClick={(e) => handleDelete(chat.id, e)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>

        {/* User Profile Area */}
        <div className="p-4 border-t border-border bg-sidebar mt-auto">
          <div className="flex items-center justify-between bg-card p-3 rounded-xl border border-white/5">
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">{user.email}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                {user.isPremium ? (
                  <><Crown className="w-3 h-3 text-yellow-500" /><span className="text-xs text-yellow-500 font-medium">Premium</span></>
                ) : (
                  <span className="text-xs text-muted-foreground">Free Tier</span>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive shrink-0">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={cn("flex-1 flex flex-col relative", "md:pt-0 pt-14")}>
        {activeChatId ? (
          <ChatView chatId={activeChatId} isPremium={user.isPremium} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-40 p-6 text-center">
             <div className="w-20 h-20 rounded-3xl bg-card border border-border flex items-center justify-center mb-6 shadow-2xl">
               <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-10 h-10 object-contain grayscale" />
             </div>
             <h2 className="text-xl font-display font-medium text-foreground">No chat selected</h2>
             <p className="text-muted-foreground mt-2 max-w-sm">Select a conversation from the sidebar or start a new one to begin analyzing your finances.</p>
          </div>
        )}
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-20 md:hidden" 
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
