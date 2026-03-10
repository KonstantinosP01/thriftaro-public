import ProductCard from "./ProductCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "@/contexts/SearchContext";


const FeaturedProducts = () => {
  const { searchQuery, setSearchQuery } = useSearch();

  const { data: products, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50); // Increased limit for better search results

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

  const displayProducts = searchQuery ? filteredProducts : products?.slice(0, 8);

  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
              {searchQuery ? `Search Results for "${searchQuery}"` : 'Fresh Finds'}
            </h2>
            <p className="text-muted-foreground">
              {searchQuery
                ? `${filteredProducts.length} item${filteredProducts.length !== 1 ? 's' : ''} found`
                : 'Just added — discover before they\'re gone'
              }
            </p>
          </div>
          {searchQuery ? (
            <Button
              variant="ghost"
              className="flex items-center gap-2"
              onClick={() => setSearchQuery('')}
            >
              <X className="w-4 h-4" />
              Clear Search
            </Button>
          ) : (
            <Button variant="ghost" className="hidden sm:flex items-center gap-2 text-primary">
              View All
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : displayProducts && displayProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {displayProducts.map((product, index) => (
              <div
                key={product.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <ProductCard
                  id={product.id}
                  title={product.title}
                  price={product.price}
                  image={product.image_url || '/placeholder.svg'}
                  size={product.size}
                  brand={product.description?.split(' ')[0] || 'Vintage'}
                  isNew={product.condition === 'New'}
                  originalPrice={product.price * 1.2}
                  location="Cyprus"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
            <h3 className="text-lg font-semibold mb-2">No items found</h3>
            <p className="text-muted-foreground mb-6">
              Try adjusting your search terms or browse all items
            </p>
            <Button onClick={() => setSearchQuery('')}>Clear Search</Button>
          </div>
        )}

        {!searchQuery && (
          <div className="mt-8 text-center sm:hidden">
            <Button variant="outline" className="w-full">
              View All Items
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProducts;