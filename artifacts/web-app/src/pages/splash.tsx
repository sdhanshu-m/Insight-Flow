import { motion } from "framer-motion";
import { useEffect } from "react";

export function Splash() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <div className="relative">
          {/* We use the requested logo, if it exists, or fallback to an animated element */}
          <img 
            src={`${import.meta.env.BASE_URL}images/logo.png`} 
            alt="FinanceAI Logo" 
            className="w-24 h-24 object-contain relative z-10"
            onError={(e) => {
              // Fallback if logo generation isn't ready immediately
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <div className="hidden w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-emerald-900 flex items-center justify-center shadow-[0_0_40px_rgba(29,185,84,0.4)] z-10 relative">
            <span className="text-black font-display font-bold text-3xl">AI</span>
          </div>
          <motion.div 
            className="absolute inset-0 bg-primary/20 blur-2xl rounded-full"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
        <motion.h1 
          className="mt-6 text-2xl font-display font-bold text-foreground tracking-tight"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          FinanceAI
        </motion.h1>
        <motion.div 
          className="mt-8 flex gap-1.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
        </motion.div>
      </motion.div>
    </div>
  );
}
