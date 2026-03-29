import { useState, useEffect } from 'react';
import { useCreateOrder, useVerifyPayment, useGetMe } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export function useRazorpay() {
  const [isLoaded, setIsLoaded] = useState(false);
  const { mutateAsync: createOrder } = useCreateOrder();
  const { mutateAsync: verifyPayment } = useVerifyPayment();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setIsLoaded(true);
    document.body.appendChild(script);
    
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handlePayment = async () => {
    if (!isLoaded) {
      toast({ title: "Error", description: "Payment gateway loading...", variant: "destructive" });
      return;
    }

    try {
      // 1. Create order on backend
      const orderRes = await createOrder();
      if (!orderRes.success || !orderRes.data) throw new Error("Failed to create order");
      
      const { orderId, amount, currency, keyId } = orderRes.data;

      // 2. Open Razorpay Widget
      const options = {
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY,
        amount: amount.toString(),
        currency: currency,
        name: "FinanceAI Premium",
        description: "Upgrade to Premium tier",
        order_id: orderId,
        handler: async function (response: any) {
          try {
            // 3. Verify payment on backend
            const verifyRes = await verifyPayment({
              data: {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }
            });
            
            if (verifyRes.success) {
              toast({ title: "Success!", description: "Welcome to Premium!" });
              queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
            }
          } catch (err: any) {
            toast({ title: "Verification Failed", description: err.message, variant: "destructive" });
          }
        },
        theme: {
          color: "#1DB954"
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        toast({ title: "Payment Failed", description: response.error.description, variant: "destructive" });
      });
      rzp.open();

    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to initiate payment", variant: "destructive" });
    }
  };

  return { handlePayment, isLoaded };
}
