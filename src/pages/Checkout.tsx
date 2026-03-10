import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, ShieldCheck, MapPin, CreditCard, ChevronRight, Package, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

const Checkout = () => {
    const { productId } = useParams<{ productId: string }>();
    const navigate = useNavigate();
    const { user, isLoading: authLoading } = useAuth();
    const { toast } = useToast();
    const [selectedLocker, setSelectedLocker] = useState<{ id: string; name: string; address: string } | null>(null);

    // Constants for fees
    const PROTECTION_FEE_FIXED = 0.70;
    const PROTECTION_FEE_PERCENTAGE = 0.05;
    const SHIPPING_COST = 2.50; // Mock Box Now cost

    // Fetch Product Details
    const { data: product, isLoading: productLoading } = useQuery({
        queryKey: ['product', productId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', productId)
                .single();
            if (error) throw error;
            return data;
        },
        enabled: !!productId,
    });

    // Protect Route
    useEffect(() => {
        if (!authLoading && !user) {
            toast({
                title: "Authentication required",
                description: "Please sign in to complete your purchase.",
            });
            navigate(`/auth?redirect=/checkout/${productId}`);
        }
    }, [user, authLoading, navigate, productId, toast]);

    // Box Now Widget Integration
    useEffect(() => {
        // 1. Define Configuration
        (window as any)._bn_map_widget_config = {
            partnerId: 1, // Placeholder test ID
            zip: "",      // Optional: Pre-fill generic location if user address known
            afterSelect: (data: any) => {
                console.log("Box Now Selection:", data);
                // Data format usually: { id, name, address, ... }
                // Adjust based on actual API response, but usually has these fields
                setSelectedLocker({
                    id: data.boxnowId || data.id,
                    name: data.name || data.boxnowName || "Box Now Locker",
                    address: data.address || data.boxnowAddress || "Selected Location"
                });
                toast({
                    title: "Locker Selected",
                    description: `Delivering to: ${data.name || data.boxnowName}`,
                });
            }
        };

        // 2. Load Script Dynamically
        const script = document.createElement('script');
        // Use the CDN URL which is more reliable for external integrations
        script.src = "https://widget-cdn.boxnow.cy/map-widget/client/v5.js";
        script.async = true;
        document.body.appendChild(script);

        return () => {
            // Cleanup if needed
        };
    }, []);

    const handleBoxNowSelect = () => {
        const triggerBtn = document.querySelector('.boxnow-widget-button') as HTMLElement;
        if (triggerBtn) {
            console.log("Triggering Box Now click on:", triggerBtn);
            // Dispatch a full mouse event
            const clickEvent = new MouseEvent("click", {
                "view": window,
                "bubbles": true,
                "cancelable": false
            });
            triggerBtn.dispatchEvent(clickEvent);
            triggerBtn.click();

            // DEV MODE: Fallback because we don't have a valid Partner ID yet.
            // If the widget doesn't open, we mock the selection so testing can continue.
            setTimeout(() => {
                toast({
                    title: "Partner ID Missing",
                    description: "Widget requires a valid Partner ID. Simulating selection for testing...",
                    variant: "destructive" // Using destructive to catch attention it's a mock
                });

                setSelectedLocker({
                    id: 'mock_123',
                    name: 'Kiosk Nicosia (Mock)',
                    address: 'Leoforos Makariou 1, Nicosia'
                });
            }, 1000);

        } else {
            console.error("Box Now button not found");
        }
    };

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handlePayment = async () => {
        if (!user) return;

        if (!selectedLocker) {
            toast({
                title: "Delivery Method Required",
                description: "Please select a Box Now locker for delivery.",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);

        try {
            // Call Supabase Edge Function to create Stripe Checkout Session
            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                body: {
                    productId: product.id,
                    productTitle: product.title,
                    productImage: product.image_url,
                    itemPrice,
                    protectionFee,
                    shippingCost: SHIPPING_COST,
                    lockerId: selectedLocker.id,
                    lockerName: selectedLocker.name,
                    lockerAddress: selectedLocker.address,
                    buyerId: user.id,
                    sellerId: product.user_id,
                },
            });

            if (error) throw error;

            // Redirect to Stripe Checkout
            if (data?.url) {
                window.location.href = data.url;
            } else {
                throw new Error('No checkout URL received');
            }

        } catch (error: any) {
            console.error('Checkout error:', error);
            toast({
                title: "Checkout Failed",
                description: error.message || "Failed to initiate payment. Please try again.",
                variant: "destructive"
            });
            setIsSubmitting(false);
        }
    };

    if (authLoading || productLoading) {
        return <div className="flex bg-background items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
    }

    if (!product) {
        return <div className="p-8 text-center">Product not found</div>;
    }

    // Calculations
    const itemPrice = product.price;
    const protectionFee = PROTECTION_FEE_FIXED + (itemPrice * PROTECTION_FEE_PERCENTAGE);
    const total = itemPrice + protectionFee + SHIPPING_COST;

    return (
        <div className="min-h-screen bg-gray-50/50 py-8">
            <div className="container max-w-4xl mx-auto px-4">
                <div className="flex items-center gap-2 mb-6 text-sm text-muted-foreground">
                    <button onClick={() => navigate(-1)} className="hover:text-foreground">Back</button>
                    <ChevronRight className="w-4 h-4" />
                    <span className="text-foreground font-medium">Checkout</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Left Column: Delivery & Payment */}
                    <div className="md:col-span-2 space-y-6">

                        {/* Hidden Trigger for Widget - Must be in DOM but invisible */}
                        {/* Removed pointer-events: none and z-index: -1 to ensure clickability */}
                        <a
                            href="javascript:;"
                            className="boxnow-widget-button"
                            style={{ opacity: 0, height: 0, width: 0, display: 'block', overflow: 'hidden' }}
                        >
                            Select Locker
                        </a>

                        {/* Delivery Method */}
                        <div className="bg-card rounded-xl border border-border/50 shadow-sm overflow-hidden">
                            <div className="p-4 border-b bg-muted/20">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-primary" />
                                    Delivery Method
                                </h3>
                            </div>
                            <div className="p-4">
                                <div
                                    className={`
                                        border rounded-lg p-4 cursor-pointer transition-all
                                        ${selectedLocker ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                                    `}
                                    onClick={handleBoxNowSelect}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex gap-3">
                                            <div className="w-10 h-10 bg-[#B6F454] rounded-md flex items-center justify-center font-bold text-black shrink-0">
                                                BOX
                                            </div>
                                            <div>
                                                <p className="font-medium">Box Now Locker 24/7</p>
                                                <p className="text-sm text-muted-foreground mt-0.5">
                                                    {selectedLocker ? selectedLocker.name : 'Select a locker near you'}
                                                </p>
                                                {selectedLocker && (
                                                    <p className="text-xs text-muted-foreground mt-1">{selectedLocker.address}</p>
                                                )}
                                                {!selectedLocker && (
                                                    <p className="text-xs text-primary mt-1 font-medium">Click to open map</p>
                                                )}
                                            </div>
                                        </div>
                                        <span className="font-semibold">€{SHIPPING_COST.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Payment Method */}
                        <div className="bg-card rounded-xl border border-border/50 shadow-sm overflow-hidden">
                            <div className="p-4 border-b bg-muted/20">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <CreditCard className="w-4 h-4 text-primary" />
                                    Payment
                                </h3>
                            </div>
                            <div className="p-4">
                                <div className="border rounded-lg p-4 flex justify-between items-center border-primary bg-primary/5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-6 bg-gray-200 rounded flex items-center justify-center text-xs border font-semibold">CARD</div>
                                        <span className="font-medium">Credit Card (via Stripe)</span>
                                    </div>
                                    <span className="text-xs font-medium text-primary">Secure Payment</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Order Summary */}
                    <div className="md:col-span-1">
                        <div className="bg-card rounded-xl border border-border shadow-sm sticky top-8">
                            <div className="p-6 space-y-6">
                                <h2 className="font-semibold text-lg">Order Summary</h2>

                                {/* Product Mini-view */}
                                <div className="flex gap-3 pb-6 border-b">
                                    <div className="w-16 h-16 rounded-md overflow-hidden bg-muted">
                                        <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />
                                    </div>
                                    <div>
                                        <h4 className="font-medium line-clamp-2 text-sm">{product.title}</h4>
                                        <p className="text-sm text-muted-foreground mt-1">{product.brand}</p>
                                    </div>
                                </div>

                                {/* Fee Breakdown */}
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Order</span>
                                        <span>€{itemPrice.toFixed(2)}</span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                            <span>Buyer Protection</span>
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <Info className="w-3.5 h-3.5" />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p className="w-[200px] text-xs">
                                                            Includes Buyer Protection fee ({PROTECTION_FEE_FIXED.toFixed(2)}€ + {PROTECTION_FEE_PERCENTAGE * 100}%) to ensure your money is safe until you receive the item.
                                                        </p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                        <span>€{protectionFee.toFixed(2)}</span>
                                    </div>

                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Shipping</span>
                                        <span>€{SHIPPING_COST.toFixed(2)}</span>
                                    </div>
                                </div>

                                <Separator />

                                <div className="flex justify-between items-center font-bold text-lg">
                                    <span>Total</span>
                                    <span>€{total.toFixed(2)}</span>
                                </div>

                                <div className="bg-primary/5 rounded-lg p-3 flex items-start gap-3 mt-4">
                                    <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                        <p className="text-xs font-semibold text-primary">Buyer Protection</p>
                                        <p className="text-[10px] text-muted-foreground leading-tight">
                                            Your money is held safely until you confirm the item has arrived and matches the description.
                                        </p>
                                    </div>
                                </div>

                                <Button
                                    className="w-full h-11 text-base font-semibold shadow-lg"
                                    size="lg"
                                    onClick={handlePayment}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        `Pay €${total.toFixed(2)}`
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
