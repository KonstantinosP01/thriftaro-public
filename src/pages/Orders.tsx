
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Package, ShoppingBag, Truck, CheckCircle, Clock } from 'lucide-react';
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import CategoryFilterBar from "@/components/CategoryFilterBar";

const Orders = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // Redirect if not logged in
    useEffect(() => {
        if (!user) {
            navigate('/auth');
        }
    }, [user, navigate]);

    // Fetch Bought Orders
    const { data: boughtOrders, isLoading: isBoughtLoading } = useQuery({
        queryKey: ['bought-orders', user?.id],
        queryFn: async () => {
            if (!user?.id) return [];

            // We need to fetch the order and the related product details
            // Assuming there is a relation or we join manually. 
            // Since I don't know the exact foreign key for product, I'll select * and then fetch product if needed, 
            // but ideally we select product(...) if relation exists. 
            // Let's try to select product info directly if relation exists, otherwise we might need a join.
            // Based on other code, it seems we might just store product_id. 
            // Let's try to fetch product details nested.

            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    product:products(*)
                `)
                .eq('buyer_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!user?.id,
    });

    // Fetch Sold Orders
    const { data: soldOrders, isLoading: isSoldLoading } = useQuery({
        queryKey: ['sold-orders', user?.id],
        queryFn: async () => {
            if (!user?.id) return [];

            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    product:products(*)
                `)
                .eq('seller_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!user?.id,
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800';
            case 'shipped': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800';
            case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircle className="w-3 h-3 mr-1" />;
            case 'shipped': return <Truck className="w-3 h-3 mr-1" />;
            case 'processing': return <Clock className="w-3 h-3 mr-1" />;
            default: return null;
        }
    };

    const OrderCard = ({ order, isSeller }: { order: any, isSeller: boolean }) => (
        <Card className="overflow-hidden hover:shadow-md transition-shadow">
            <CardContent className="p-0">
                <div className="flex flex-col sm:flex-row">
                    {/* Product Image */}
                    <div className="sm:w-32 h-32 bg-muted relative shrink-0">
                        {order.product?.image_url ? (
                            <img
                                src={order.product.image_url}
                                alt={order.product.title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center">
                                <Package className="w-8 h-8 text-muted-foreground" />
                            </div>
                        )}
                    </div>

                    {/* Order Details */}
                    <div className="flex-1 p-4 flex flex-col justify-between">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                            <div>
                                <h3 className="font-semibold text-lg line-clamp-1">{order.product?.title || 'Unknown Item'}</h3>
                                <p className="text-sm text-muted-foreground">Order #{order.id.slice(0, 8)}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {new Date(order.created_at).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="text-right">
                                <span className="font-bold text-lg">€{order.total_amount?.toFixed(2) || order.item_price?.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                            <Badge variant="outline" className={`${getStatusColor(order.status)} flex items-center`}>
                                {getStatusIcon(order.status)}
                                <span className="capitalize">{order.status}</span>
                            </Badge>

                            <Button variant="ghost" size="sm" onClick={() => navigate(`/orders/${order.id}`)}>
                                View Details
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    const EmptyState = ({ type }: { type: 'bought' | 'sold' }) => (
        <div className="text-center py-16 bg-muted/20 rounded-lg border border-dashed">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <ShoppingBag className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No {type} orders yet</h3>
            <p className="text-muted-foreground mb-6">
                {type === 'bought'
                    ? "You haven't purchased anything yet."
                    : "You haven't sold any items yet."}
            </p>
            {type === 'bought' ? (
                <Button onClick={() => navigate('/')}>Start Shopping</Button>
            ) : (
                <Button onClick={() => navigate('/sell')}>List an Item</Button>
            )}
        </div>
    );

    if (!user) return null;

    return (
        <div className="bg-background min-h-screen flex flex-col">
            <Header />
            <CategoryFilterBar />
            <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
                <h1 className="text-3xl font-bold mb-8">My Orders</h1>

                <Tabs defaultValue="bought" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-8">
                        <TabsTrigger value="bought">Bought</TabsTrigger>
                        <TabsTrigger value="sold">Sold</TabsTrigger>
                    </TabsList>

                    <TabsContent value="bought" className="space-y-4">
                        {isBoughtLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : boughtOrders && boughtOrders.length > 0 ? (
                            boughtOrders.map((order: any) => (
                                <OrderCard key={order.id} order={order} isSeller={false} />
                            ))
                        ) : (
                            <EmptyState type="bought" />
                        )}
                    </TabsContent>

                    <TabsContent value="sold" className="space-y-4">
                        {isSoldLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : soldOrders && soldOrders.length > 0 ? (
                            soldOrders.map((order: any) => (
                                <OrderCard key={order.id} order={order} isSeller={true} />
                            ))
                        ) : (
                            <EmptyState type="sold" />
                        )}
                    </TabsContent>
                </Tabs>
            </main>
            <Footer />
        </div>
    );
};

export default Orders;
