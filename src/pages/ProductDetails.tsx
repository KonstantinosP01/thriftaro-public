import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Loader2, Heart, MessageCircle, Share2, ShieldCheck, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ProductCard from '@/components/ProductCard';
import Header from "@/components/Header";
import CategoryFilterBar from "@/components/CategoryFilterBar";
import Footer from "@/components/Footer";

interface ProductData {
    product: any;
    details: any; // The extension table data (clothing or electronics)
    seller: any;
    moreFromSeller: any[];
    similarItems: any[];
}

const ProductDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user } = useAuth();

    const { data: pageData, isLoading } = useQuery({
        queryKey: ['product-full', id],
        queryFn: async (): Promise<ProductData> => {
            // 1. Fetch Core Product
            const { data: product, error: productError } = await supabase
                .from('products')
                .select('*')
                .eq('id', id)
                .single();

            if (productError) throw productError;

            // 2. Fetch Extension Data based on Type
            let details = null;
            if (product.type === 'clothing') {
                const { data: clothingData, error: clothError } = await supabase
                    .from('product_clothing')
                    .select(`
                        *,
                        brand:products_brand(name),
                        size:products_size(value),
                        material:products_material(name),
                        color:products_color(name),
                        condition:products_condition(title)
                    `)
                    .eq('product_id', id)
                    .maybeSingle(); // maybeSingle because it might not exist yet if migration failed

                if (clothError) console.error('Error fetching clothing details:', clothError);
                details = clothingData;
            } else if (product.type === 'electronics') {
                const { data: elecData, error: elecError } = await supabase
                    .from('product_electronics')
                    .select(`
                        *,
                        brand:products_brand(name),
                        color:products_color(name),
                        condition:products_condition(title)
                    `)
                    .eq('product_id', id)
                    .maybeSingle();

                if (elecError) console.error('Error fetching electronics details:', elecError);
                details = elecData;
            }

            // 3. Fetch related data (Seller, etc.)
            const [sellerResponse, moreResponse, similarResponse] = await Promise.all([
                supabase.from('profiles').select('*').eq('id', product.user_id).single(),
                supabase.from('products').select('*').eq('user_id', product.user_id).neq('id', id).limit(4),
                supabase.from('products').select('*').eq('category', product.category).neq('id', id).limit(4)
            ]);

            return {
                product,
                details,
                seller: sellerResponse.data,
                moreFromSeller: moreResponse.data || [],
                similarItems: similarResponse.data || []
            };
        },
    });

    const { product, details, seller, moreFromSeller, similarItems } = pageData || {};

    const handleMessageSeller = async () => {
        if (!user) {
            toast({
                title: "Sign in required",
                description: "Please sign in to message the seller.",
                variant: "destructive",
            });
            navigate('/auth?redirect=' + window.location.pathname);
            return;
        }

        if (user.id === product.user_id) {
            toast({
                title: "Cannot message yourself",
                description: "You cannot send messages to your own listing.",
                variant: "destructive",
            });
            return;
        }

        try {
            // Check if conversation already exists
            const { data: existingConv } = await supabase
                .from('conversations')
                .select('id')
                .eq('product_id', product.id)
                .eq('buyer_id', user.id)
                .eq('seller_id', product.user_id)
                .maybeSingle();

            if (existingConv) {
                // Conversation exists, navigate to messages
                navigate('/messages');
                return;
            }

            // Create new conversation
            const { data: newConv, error } = await supabase
                .from('conversations')
                .insert({
                    product_id: product.id,
                    buyer_id: user.id,
                    seller_id: product.user_id,
                })
                .select()
                .single();

            if (error) throw error;

            toast({
                title: "Conversation started",
                description: "You can now message the seller.",
            });

            navigate('/messages');
        } catch (error) {
            console.error('Error creating conversation:', error);
            toast({
                title: "Error",
                description: "Could not start conversation. Please try again.",
                variant: "destructive",
            });
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="container mx-auto px-4 py-16 text-center">
                <h1 className="text-2xl font-bold mb-4">Item not found</h1>
                <Button onClick={() => navigate('/')}>Return Home</Button>
            </div>
        );
    }

    return (
        <div className="bg-background min-h-screen">
            <Header />
            <CategoryFilterBar />
            <div className="container mx-auto px-4 py-8">
                <div className="grid md:grid-cols-3 gap-8">
                    {/* Left Column: Image Gallery (Takes 2/3 of space on desktop) */}
                    <div className="md:col-span-2 space-y-4">
                        <div className="bg-muted/10 rounded-xl overflow-hidden border border-border/50 aspect-[3/4] md:aspect-auto">
                            <img
                                src={product.image_url || '/placeholder.svg'}
                                alt={product.title}
                                className="w-full h-full object-contain max-h-[800px]"
                            />
                        </div>
                        {/* If we had multiple images, thumbnails would go here */}
                    </div>

                    {/* Right Column: Details Sidebar (Takes 1/3 of space) */}
                    <div className="md:col-span-1">
                        <div className="sticky top-24 space-y-6">

                            {/* Price section */}
                            <div className="bg-card rounded-xl p-6 border shadow-sm">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h2 className="text-3xl font-bold text-foreground">€{product.price}</h2>
                                        <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                            <ShieldCheck className="w-4 h-4 text-green-600" />
                                            Includes Buyer Protection
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-red-500">
                                            <Heart className="w-5 h-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="text-muted-foreground">
                                            <Share2 className="w-5 h-5" />
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <Button
                                        size="lg"
                                        className="w-full text-lg font-semibold bg-primary hover:bg-primary/90"
                                        onClick={() => navigate(`/checkout/${product.id}`)}
                                    >
                                        Buy now
                                    </Button>
                                    {user?.id !== product.user_id && (
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            className="w-full border-primary text-primary hover:bg-primary/5"
                                            onClick={handleMessageSeller}
                                        >
                                            <MessageCircle className="w-4 h-4 mr-2" />
                                            Message Seller
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Item Details */}
                            <div className="bg-card rounded-xl p-6 border shadow-sm">
                                <h1 className="text-xl font-bold mb-4 text-foreground">{product.title}</h1>

                                <div className="space-y-4 text-sm">
                                    {/* Condition (Common) */}
                                    <div className="flex justify-between py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">Condition</span>
                                        <span className="font-medium text-foreground">
                                            {details?.condition?.title || product.condition || 'Not specified'}
                                        </span>
                                    </div>

                                    {/* Brand (Common) */}
                                    <div className="flex justify-between py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">Brand</span>
                                        <span className="font-medium text-foreground text-primary">
                                            {details?.brand?.name || product.brand || 'Unknown Brand'}
                                        </span>
                                    </div>

                                    {/* CLOTHING SPECIFIC */}
                                    {product.type === 'clothing' && (
                                        <>
                                            <div className="flex justify-between py-2 border-b border-border/50">
                                                <span className="text-muted-foreground">Size</span>
                                                <span className="font-medium text-foreground">{details?.size?.value || 'N/A'}</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-border/50">
                                                <span className="text-muted-foreground">Material</span>
                                                <span className="font-medium text-foreground">{details?.material?.name || 'N/A'}</span>
                                            </div>
                                        </>
                                    )}

                                    {/* ELECTRONICS SPECIFIC */}
                                    {product.type === 'electronics' && details?.specs && (
                                        <>
                                            {Object.entries(details.specs).map(([key, value]) => (
                                                value && (
                                                    <div key={key} className="flex justify-between py-2 border-b border-border/50">
                                                        <span className="text-muted-foreground capitalize">{key.replace('_', ' ')}</span>
                                                        <span className="font-medium text-foreground">{String(value)}</span>
                                                    </div>
                                                )
                                            ))}
                                        </>
                                    )}

                                    {/* Color (Common) */}
                                    {details?.color?.name && (
                                        <div className="flex justify-between py-2 border-b border-border/50">
                                            <span className="text-muted-foreground">Color</span>
                                            <span className="font-medium text-foreground">{details.color.name}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-between py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">Category</span>
                                        <span className="font-medium text-foreground">{product.category}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">Location</span>
                                        <span className="font-medium text-foreground flex items-center gap-1">
                                            <MapPin className="w-3 h-3" /> Cyprus
                                        </span>
                                    </div>

                                    <div className="mt-6">
                                        <h3 className="font-medium mb-2 text-muted-foreground">Description</h3>
                                        <p className="text-foreground leading-relaxed whitespace-pre-line">
                                            {product.description || "No description provided."}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Seller Info */}
                            <div className="bg-card rounded-xl p-4 border shadow-sm flex items-center gap-4 cursor-pointer hover:bg-muted/50 transition-colors">
                                <div className="w-12 h-12 rounded-full bg-primary/20 overflow-hidden flex items-center justify-center font-bold text-primary text-lg">
                                    {seller?.avatar_url ? (
                                        <img src={seller.avatar_url} alt={seller.username} className="w-full h-full object-cover" />
                                    ) : (
                                        <span>{seller?.username?.[0]?.toUpperCase() || 'U'}</span>
                                    )}
                                </div>
                                <div>
                                    <p className="font-medium">@{seller?.username || 'Unknown Seller'}</p>
                                    <div className="flex text-yellow-500 text-xs">
                                        {/* Placeholder rating until we implement reviews */}
                                        {'⭐'.repeat(Math.round(seller?.rating || 5))} ({Math.floor(Math.random() * 50) + 1})
                                    </div>
                                </div>
                                <div className="ml-auto text-muted-foreground text-sm">
                                    Verified Seller
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                {/* Recommendations Section */}
                <div className="mt-16 space-y-12">

                    {/* More from Seller */}
                    {moreFromSeller && moreFromSeller.length > 0 && (
                        <section>
                            <h2 className="text-2xl font-bold mb-6">More from @{seller?.username}</h2>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {moreFromSeller.map((item) => (
                                    <ProductCard
                                        key={item.id}
                                        id={item.id}
                                        title={item.title}
                                        price={item.price}
                                        image={item.image_url || '/placeholder.svg'}
                                        size={item.size}
                                        brand={item.brand || "Unknown"}
                                        location="Cyprus"
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Similar Items */}
                    {similarItems && similarItems.length > 0 && (
                        <section>
                            <h2 className="text-2xl font-bold mb-6">Similar Items</h2>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {similarItems.map((item) => (
                                    <ProductCard
                                        key={item.id}
                                        id={item.id}
                                        title={item.title}
                                        price={item.price}
                                        image={item.image_url || '/placeholder.svg'}
                                        size={item.size}
                                        brand={item.brand || "Unknown"}
                                        location="Cyprus"
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
};

export default ProductDetails;
