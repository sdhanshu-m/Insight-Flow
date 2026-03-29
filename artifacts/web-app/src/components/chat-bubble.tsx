import { Message } from "@workspace/api-client-react/src/generated/api.schemas";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Typewriter } from "./typewriter";
import { Bot, User } from "lucide-react";

export function ChatBubble({ message, isLatest }: { message: Message, isLatest?: boolean }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex w-full gap-4 mb-6",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30 text-primary">
          <Bot className="w-4 h-4" />
        </div>
      )}
      
      <div className={cn(
        "max-w-[80%] md:max-w-[70%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed shadow-sm",
        isUser 
          ? "bg-primary text-primary-foreground rounded-tr-sm" 
          : "bg-card border border-white/5 text-foreground rounded-tl-sm"
      )}>
        {!isUser && isLatest ? (
          <Typewriter text={message.content} />
        ) : (
          <div className="whitespace-pre-wrap">{message.content}</div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 border border-white/10">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
    </motion.div>
  );
}
