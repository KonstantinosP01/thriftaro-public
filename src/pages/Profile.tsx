import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Loader2, Settings, MapPin, Mail, CheckCircle2, Star, Trash2 } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import Header from "@/components/Header";
import CategoryFilterBar from "@/components/CategoryFilterBar";
import Footer from "@/components/Footer";

const Profile = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Redirect if not logged in
    useEffect(() => {
        if (!user) {
            navigate('/auth');
        }
    }, [user, navigate]);

    // Fetch Profile Data
    const { data: profile, isLoading: isProfileLoading } = useQuery({
        queryKey: ['profile', user?.id],
        queryFn: async () => {
            if (!user?.id) return null;
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();
            if (error) throw error;
            return data;
        },
        enabled: !!user?.id,
    });

    // Fetch User's Products
    const { data: products, isLoading: isProductsLoading, refetch: refetchProducts } = useQuery({
        queryKey: ['my-products', user?.id],
        queryFn: async () => {
            if (!user?.id) return [];
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data;
        },
        enabled: !!user?.id,
    });


    const handleDeleteClick = (product: any) => {
        console.log('Delete clicked for product:', product);
        setProductToDelete(product);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!productToDelete) {
            console.log('No product to delete');
            return;
        }

        console.log('Starting delete process for:', productToDelete);
        setIsDeleting(true);

        try {
            // 1. Delete image from storage bucket if it exists
            if (productToDelete.image_url) {
                console.log('Attempting to delete image:', productToDelete.image_url);
                // Extract file path from URL
                // Format: https://xxx.supabase.co/storage/v1/object/public/product-images/filename.jpg
                const urlParts = productToDelete.image_url.split('/product-images/');
                console.log('URL parts:', urlParts);

                if (urlParts.length > 1) {
                    const filePath = urlParts[1];
                    console.log('Extracted file path:', filePath);

                    const { data: storageData, error: storageError } = await supabase.storage
                        .from('product-images')
                        .remove([filePath]);

                    if (storageError) {
                        console.error('Storage deletion error:', storageError);
                        // Continue anyway - image deletion failure shouldn't block product deletion
                    } else {
                        console.log('Image deleted successfully:', storageData);
                    }
                } else {
                    console.log('Could not extract file path from URL');
                }
            } else {
                console.log('No image_url to delete');
            }

            // 2. Delete product from database (cascade will handle extension tables)
            console.log('Attempting to delete product from database, ID:', productToDelete.id);
            console.log('Current user ID:', user?.id);
            console.log('Product user_id:', productToDelete.user_id);

            const { data: deleteData, error: deleteError } = await supabase
                .from('products')
                .delete()
                .eq('id', productToDelete.id)
                .select(); // This returns the deleted row to confirm deletion

            console.log('Delete response:', { data: deleteData, error: deleteError });

            if (deleteError) {
                console.error('Database deletion error:', deleteError);
                throw deleteError;
            }

            // Check if anything was actually deleted
            if (!deleteData || deleteData.length === 0) {
                console.error('No rows were deleted! This might be an RLS issue.');
                throw new Error('Failed to delete product. You may not have permission to delete this item.');
            }

            console.log('Product deleted successfully from database, deleted row:', deleteData);

            toast({
                title: "Listing deleted",
                description: "Your product has been successfully removed.",
            });

            // Refetch products to update UI immediately
            await refetchProducts();

        } catch (error: any) {
            console.error('Error in delete process:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to delete listing. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsDeleting(false);
            setDeleteDialogOpen(false);
            setProductToDelete(null);
            console.log('Delete process completed');
        }
    };

    if (!user || isProfileLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    const rating = profile?.rating || 5;
    const reviewCount = 0; // TODO: Fetch actual review count from reviews table

    return (
        <div className="bg-background min-h-screen">
            <Header />
            <CategoryFilterBar />
            <div className="container mx-auto px-4 py-6 max-w-5xl">
                {/* Profile Header - Vinted Style */}
                <div className="bg-card rounded-lg border p-6 mb-6">
                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Avatar */}
                        <div className="flex-shrink-0">
                            <div className="w-24 h-24 rounded-full bg-muted overflow-hidden border-2 border-border">
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary text-3xl font-bold">
                                        {profile?.username?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* User Info */}
                        <div className="flex-1 space-y-3">
                            {/* Username and Rating */}
                            <div>
                                <h1 className="text-2xl font-bold mb-1">{profile?.username || 'user'}</h1>
                                <div className="flex items-center gap-2 text-sm">
                                    <div className="flex items-center gap-1">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                className={`w-4 h-4 ${i < Math.round(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                                            />
                                        ))}
                                    </div>
                                    <span className="text-muted-foreground">({reviewCount})</span>
                                </div>
                            </div>

                            {/* Stats Row */}
                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <MapPin className="w-4 h-4" />
                                    <span>Cyprus</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                    <span>Last seen just now</span>
                                </div>
                            </div>

                            {/* Verification Badges */}
                            <div className="flex flex-wrap gap-3">
                                <div className="flex items-center gap-1.5 text-xs bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400 px-2.5 py-1 rounded-full border border-green-200 dark:border-green-800">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Email verified</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>Identity verified</span>
                                </div>
                            </div>

                            {/* Follower Stats */}
                            <div className="flex gap-4 text-sm pt-2">
                                <div>
                                    <span className="font-semibold">0</span>
                                    <span className="text-muted-foreground ml-1">followers</span>
                                </div>
                                <div>
                                    <span className="font-semibold">0</span>
                                    <span className="text-muted-foreground ml-1">following</span>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex md:flex-col gap-2 md:items-end">
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => navigate('/settings')}
                            >
                                <Settings className="w-4 h-4" />
                                <span className="hidden sm:inline">Settings</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Tabs Section - Vinted Style */}
                <Tabs defaultValue="items" className="w-full">
                    <TabsList className="w-full justify-start bg-transparent border-b rounded-none h-auto p-0 gap-6">
                        <TabsTrigger
                            value="items"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 pb-3 pt-2 font-medium"
                        >
                            Items ({products?.length || 0})
                        </TabsTrigger>
                        <TabsTrigger
                            value="reviews"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 pb-3 pt-2 font-medium"
                        >
                            Reviews
                        </TabsTrigger>
                        <TabsTrigger
                            value="about"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 pb-3 pt-2 font-medium"
                        >
                            About
                        </TabsTrigger>
                    </TabsList>

                    {/* Items Tab */}
                    <TabsContent value="items" className="mt-6">
                        {isProductsLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : products && products.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                {products.map((product) => (
                                    <div key={product.id} className="relative group">
                                        <ProductCard
                                            id={product.id}
                                            title={product.title}
                                            price={product.price}
                                            image={product.image_url || '/placeholder.svg'}
                                            size={product.size}
                                            brand={product.brand || "Unknown"}
                                            location="Cyprus"
                                        />
                                        {/* Delete Button Overlay */}
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleDeleteClick(product);
                                            }}
                                            className="absolute top-2 left-2 w-9 h-9 rounded-full bg-destructive/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-destructive hover:scale-110 transition-all opacity-0 group-hover:opacity-100 z-20"
                                            aria-label="Delete listing"
                                        >
                                            <Trash2 className="w-4 h-4 text-destructive-foreground" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 bg-muted/20 rounded-lg border border-dashed">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                                    <Settings className="w-8 h-8 text-muted-foreground" />
                                </div>
                                <h3 className="text-lg font-semibold mb-2">No items yet</h3>
                                <p className="text-muted-foreground mb-6">Start selling to fill your closet</p>
                                <Button onClick={() => navigate('/sell')}>Upload your first item</Button>
                            </div>
                        )}
                    </TabsContent>

                    {/* Reviews Tab */}
                    <TabsContent value="reviews" className="mt-6">
                        <div className="text-center py-16 bg-muted/10 rounded-lg border border-dashed">
                            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                                <Star className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2">No reviews yet</h3>
                            <p className="text-muted-foreground">
                                Reviews from buyers will appear here once you complete your first sale
                            </p>
                        </div>
                    </TabsContent>

                    {/* About Tab */}
                    <TabsContent value="about" className="mt-6">
                        <div className="bg-card rounded-lg border p-6 max-w-2xl">
                            <h3 className="font-semibold mb-3">About {profile?.username}</h3>
                            <div className="space-y-4 text-sm">
                                {profile?.bio ? (
                                    <div>
                                        <p className="text-muted-foreground mb-4 whitespace-pre-line">
                                            {profile.bio}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <p>No bio yet. Add one in your settings!</p>
                                        <Button
                                            variant="outline"
                                            className="mt-4"
                                            onClick={() => navigate('/settings')}
                                        >
                                            Edit Profile
                                        </Button>
                                    </div>
                                )}

                                <div className="pt-4 border-t space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Member since</span>
                                        <span className="font-medium">{new Date().getFullYear()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Response time</span>
                                        <span className="font-medium">Within a few hours</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Ships from</span>
                                        <span className="font-medium">Cyprus</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Delete Confirmation Dialog */}
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete listing?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete "{productToDelete?.title}"? This action cannot be undone. The product and its image will be permanently removed.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={handleDeleteConfirm}
                                disabled={isDeleting}
                                className="bg-destructive hover:bg-destructive/90"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Delete
                                    </>
                                )}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            <Footer />
        </div>
    );
};

export default Profile;
