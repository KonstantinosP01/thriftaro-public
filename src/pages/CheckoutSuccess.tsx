import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CheckCircle, Package, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const CheckoutSuccess = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { toast } = useToast();
    const [isProcessing, setIsProcessing] = useState(true);
    const [order, setOrder] = useState<any>(null);

    const sessionId = searchParams.get('session_id');

    useEffect(() => {
        const createOrder = async () => {
            if (!sessionId || !user) {
                setIsProcessing(false);
                return;
            }

            try {
                // Verify payment with Stripe (you'll need a webhook for production)
                // For now, we'll create the order directly

                // Get session metadata from Stripe
                const { data: functionData, error: functionError } = await supabase.functions.invoke('verify-payment', {
                    body: { sessionId }
                });

                if (functionError) throw functionError;

                const metadata = functionData.metadata;

                // Create order in database
                const { data: orderData, error: orderError } = await supabase
                    .from('orders')
                    .insert({
                        buyer_id: metadata.buyerId,
                        seller_id: metadata.sellerId,
                        product_id: metadata.productId,
                        item_price: parseFloat(metadata.itemPrice),
                        protection_fee: parseFloat(metadata.protectionFee),
                        shipping_cost: parseFloat(metadata.shippingCost),
                        total_amount: parseFloat(metadata.totalAmount),
                        shipping_provider: 'box_now',
                        locker_id: metadata.lockerId,
                        locker_name: metadata.lockerName,
                        locker_address: metadata.lockerAddress,
                        status: 'paid',
                        stripe_session_id: sessionId,
                    })
                    .select()
                    .single();

                if (orderError) throw orderError;

                setOrder(orderData);
                toast({
                    title: "Payment Successful!",
                    description: "Your order has been placed.",
                });
            } catch (error: any) {
                console.error('Order creation error:', error);
                toast({
                    title: "Error",
                    description: "There was an issue creating your order. Please contact support.",
                    variant: "destructive",
                });
            } finally {
                setIsProcessing(false);
            }
        };

        createOrder();
    }, [sessionId, user, toast]);

    if (isProcessing) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                        <Package className="w-8 h-8 text-primary animate-pulse" />
                    </div>
                    <h2 className="text-xl font-semibold mb-2">Processing your order...</h2>
                    <p className="text-muted-foreground">Please wait while we confirm your payment.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-green-50 to-background dark:from-green-950/20 py-16">
            <div className="container max-w-2xl mx-auto px-4">
                <div className="bg-card rounded-2xl border shadow-lg p-8 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
                    </div>

                    <h1 className="text-3xl font-bold mb-2">Payment Successful!</h1>
                    <p className="text-lg text-muted-foreground mb-8">
                        Thank you for your purchase. Your order has been confirmed.
                    </p>

                    {order && (
                        <div className="bg-muted/30 rounded-lg p-6 mb-8 text-left">
                            <h3 className="font-semibold mb-4">Order Details</h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Order ID:</span>
                                    <span className="font-mono">{order.id.slice(0, 8)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total Paid:</span>
                                    <span className="font-semibold">€{order.total_amount.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Status:</span>
                                    <span className="text-green-600 dark:text-green-400 font-medium">Paid</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button onClick={() => navigate('/profile')} variant="default" size="lg">
                            View Orders
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                        <Button onClick={() => navigate('/')} variant="outline" size="lg">
                            Continue Shopping
                        </Button>
                    </div>

                    <p className="text-xs text-muted-foreground mt-8">
                        You will receive an email confirmation shortly.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CheckoutSuccess;
