import { useState, useEffect, useRef } from "react";
import { useGetChatMessages, useSendMessage } from "@workspace/api-client-react";
import { AiAnalysis, Message } from "@workspace/api-client-react/src/generated/api.schemas";
import { ChatBubble } from "@/components/chat-bubble";
import { AnalysisCard } from "@/components/analysis-card";
import { FileUpload } from "@/components/file-upload";
import { PremiumOverlay } from "@/components/premium-overlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function ChatView({ chatId, isPremium }: { chatId: string, isPremium: boolean }) {
  const { data: response, isLoading } = useGetChatMessages(chatId);
  const { mutateAsync: sendMessage, isPending } = useSendMessage();
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [latestAnalysis, setLatestAnalysis] = useState<AiAnalysis | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (response?.success && response.data) {
      setLocalMessages(response.data);
    }
  }, [response]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, isPending]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isPending) return;

    const userMsg: Message = {
      id: `temp-${Date.now()}`,
      chatId,
      role: 'user',
      content: input,
      createdAt: new Date().toISOString()
    };
    
    setLocalMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput("");
    setLatestAnalysis(null);

    try {
      const res = await sendMessage({ chatId, data: { content: currentInput } });
      if (res.success && res.data) {
        setLocalMessages(prev => [...prev.filter(m => m.id !== userMsg.id), res.data!.userMessage, res.data!.assistantMessage]);
        if (res.data.analysis) {
          setLatestAnalysis(res.data.analysis);
        }
      }
    } catch (error) {
      // Revert optimism on error
      setLocalMessages(prev => prev.filter(m => m.id !== userMsg.id));
    }
  };

  const handleUploadSuccess = (analysis: AiAnalysis) => {
    setLatestAnalysis(analysis);
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6 space-y-6">
        <Skeleton className="h-20 w-3/4 bg-white/5 rounded-2xl" />
        <Skeleton className="h-20 w-1/2 ml-auto bg-white/5 rounded-2xl" />
        <Skeleton className="h-32 w-full bg-white/5 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      {/* Chat History Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          {localMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-20 opacity-50">
              <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center mb-6">
                <Bot className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-2">How can I help you today?</h2>
              <p className="text-muted-foreground max-w-md">Upload a financial document or ask me a question about your spending habits.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {localMessages.map((msg, idx) => (
                <ChatBubble 
                  key={msg.id} 
                  message={msg} 
                  isLatest={idx === localMessages.length - 1 && msg.role === 'assistant'} 
                />
              ))}
              
              {isPending && (
                <div className="flex w-full gap-4 mb-6 justify-start">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30 text-primary">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-card border border-white/5 rounded-2xl px-5 py-4 flex gap-1.5 items-center">
                    <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              {latestAnalysis && (
                <div className="pl-12">
                  <AnalysisCard analysis={latestAnalysis} />
                </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-border">
        <div className="max-w-4xl mx-auto">
          {/* Upload Widget above input */}
          <div className="mb-4 relative rounded-2xl overflow-hidden">
            {!isPremium && <PremiumOverlay />}
            <div className="p-1 bg-card/50 rounded-2xl border border-white/5">
               <div className="px-4 py-2 border-b border-white/5 flex items-center gap-2 text-sm text-muted-foreground font-medium mb-2">
                 <FileText className="w-4 h-4" />
                 Document Analysis
               </div>
               <div className="p-2">
                 <FileUpload isPremium={isPremium} onUploadSuccess={handleUploadSuccess} />
               </div>
            </div>
          </div>

          <form onSubmit={handleSend} className="relative flex items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your finances..."
              className="pr-14 h-14 rounded-2xl bg-card border-white/10 text-base"
              disabled={isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              variant="ghost"
              className="absolute right-2 text-primary hover:bg-primary/20 hover:text-primary-hover"
              disabled={!input.trim() || isPending}
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
          <div className="text-center mt-2">
            <p className="text-[10px] text-muted-foreground">FinanceAI can make mistakes. Verify important information.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
