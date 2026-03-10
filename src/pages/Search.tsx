import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSearch } from '@/contexts/SearchContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Loader2, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';

const Search = () => {
    const { searchQuery, setSearchQuery } = useSearch();
    const navigate = useNavigate();

    // Redirect to home if no search query
    useEffect(() => {
        if (!searchQuery) {
            navigate('/');
        }
    }, [searchQuery, navigate]);

    // Fetch all products
    const { data: products, isLoading } = useQuery({
        queryKey: ['products'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data;
        },
    });

    // Filter products based on search query
    const filteredProducts = products?.filter(product => {
        if (!searchQuery) return true;

        const query = searchQuery.toLowerCase();
        return (
            product.title?.toLowerCase().includes(query) ||
            product.category?.toLowerCase().includes(query) ||
            product.description?.toLowerCase().includes(query) ||
            product.size?.toLowerCase().includes(query) ||
            product.condition?.toLowerCase().includes(query)
        );
    }) || [];

    const handleClearSearch = () => {
        setSearchQuery('');
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-background">
            <Header />

            <main className="container mx-auto px-4 py-6">
                {/* Search Header */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b">
                    <div>
                        <h1 className="text-2xl font-bold mb-1">
                            Search results for "{searchQuery}"
                        </h1>
                        <p className="text-muted-foreground">
                            {filteredProducts.length} item{filteredProducts.length !== 1 ? 's' : ''} found
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        className="gap-2"
                        onClick={handleClearSearch}
                    >
                        <X className="w-4 h-4" />
                        Clear search
                    </Button>
                </div>

                {/* Filters Bar */}
                <div className="flex items-center gap-4 mb-6 p-4 bg-muted/30 rounded-lg">
                    <Button variant="outline" className="gap-2">
                        <SlidersHorizontal className="w-4 h-4" />
                        Filters
                    </Button>
                    <div className="flex gap-2 flex-wrap">
                        <Button variant="ghost" size="sm">All categories</Button>
                        <Button variant="ghost" size="sm">Price</Button>
                        <Button variant="ghost" size="sm">Size</Button>
                        <Button variant="ghost" size="sm">Condition</Button>
                        <Button variant="ghost" size="sm">Brand</Button>
                    </div>
                    <div className="ml-auto">
                        <select className="px-3 py-2 bg-background border border-border rounded-md text-sm">
                            <option>Newest first</option>
                            <option>Price: Low to High</option>
                            <option>Price: High to Low</option>
                            <option>Most relevant</option>
                        </select>
                    </div>
                </div>

                {/* Results Grid */}
                {isLoading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                id={product.id}
                                title={product.title}
                                price={product.price}
                                image={product.image_url || '/placeholder.svg'}
                                size={product.size}
                                brand={product.brand || "Unknown"}
                                location="Cyprus"
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 bg-muted/10 rounded-xl border border-dashed">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                            <X className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">No items found</h3>
                        <p className="text-muted-foreground mb-6">
                            Try adjusting your search terms or browse all items
                        </p>
                        <Button onClick={handleClearSearch}>Browse all items</Button>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default Search;
