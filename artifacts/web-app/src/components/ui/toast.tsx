// A simplified custom toast to avoid massive shadcn boilerplate while retaining beauty
import { Toaster as SonnerToaster, toast as sonnerToast } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster 
      theme="dark" 
      position="bottom-right"
      toastOptions={{
        className: 'bg-card border border-white/10 text-foreground shadow-2xl rounded-xl font-sans',
        descriptionClassName: 'text-muted-foreground',
      }}
    />
  );
}

export const toast = ({ title, description, variant = "default" }: { title: string, description?: string, variant?: "default" | "destructive" }) => {
  if (variant === 'destructive') {
    sonnerToast.error(title, { description });
  } else {
    sonnerToast.success(title, { description });
  }
};
