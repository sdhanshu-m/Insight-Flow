import { Button } from "@/components/ui/button";
import { Lock, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { useRazorpay } from "@/hooks/use-razorpay";

export function PremiumOverlay() {
  const { handlePayment, isLoaded } = useRazorpay();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/60 backdrop-blur-md rounded-2xl border border-white/10"
    >
      <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-4 text-primary shadow-[0_0_30px_rgba(29,185,84,0.3)]">
        <Lock className="w-8 h-8" />
      </div>
      <h3 className="text-2xl font-display font-bold text-foreground mb-2">Premium Feature</h3>
      <p className="text-muted-foreground text-center max-w-sm mb-6 px-4">
        Unlock AI document analysis, advanced OCR, and unlimited chat history with a Premium subscription.
      </p>
      <Button 
        onClick={handlePayment} 
        disabled={!isLoaded}
        size="lg" 
        className="gap-2 group"
      >
        <Zap className="w-4 h-4 group-hover:scale-110 transition-transform" />
        Upgrade to Premium
      </Button>
    </motion.div>
  );
}
