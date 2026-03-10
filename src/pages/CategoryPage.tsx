import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Loader2, SlidersHorizontal, X, ChevronRight, ChevronDown } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import CategoryFilterBar from '@/components/CategoryFilterBar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuCheckboxItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

interface Filters {
    sizes: string[];
    conditions: string[];
    brands: string[];
    colors: string[];
    materials: string[];
    minPrice?: number;
    maxPrice?: number;
}

const CategoryPage = () => {
    const { categoryId, slug } = useParams<{ categoryId: string; slug: string }>();
    const navigate = useNavigate();

    const [filters, setFilters] = useState<Filters>({
        sizes: [],
        conditions: [],
        brands: [],
        colors: [],
        materials: [],
    });

    // Fetch category details
    const { data: category } = useQuery({
        queryKey: ['category', categoryId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .eq('id', categoryId)
                .single();

            if (error) throw error;
            return data;
        },
        enabled: !!categoryId,
    });



    // Fetch all subcategory IDs
    const { data: categoryIds } = useQuery({
        queryKey: ['category_hierarchy', categoryId],
        queryFn: async () => {
            const ids = [categoryId];

            const { data: descendants, error } = await supabase
                .from('categories')
                .select('id, parent_id');

            if (error) return ids;

            const findDescendants = (parentId: string) => {
                descendants?.forEach(cat => {
                    if (cat.parent_id === parentId && !ids.includes(cat.id)) {
                        ids.push(cat.id);
                        findDescendants(cat.id);
                    }
                });
            };

            findDescendants(categoryId!);
            return ids;
        },
        enabled: !!categoryId,
    });

    // Fetch filter options based on available products in this category
    const { data: filterOptions } = useQuery({
        queryKey: ['filter_options', categoryIds],
        queryFn: async () => {
            if (!categoryIds || categoryIds.length === 0) {
                return { sizes: [], conditions: [], brands: [], colors: [], materials: [] };
            }

            // 1. Get distinct values from products in this category hierarchy
            const { data: currentProducts, error } = await supabase
                .from('products')
                .select('size, condition, brand, color, material')
                .in('category_id', categoryIds);

            if (error) throw error;

            // Create Sets of used values for O(1) lookup
            const usedSizes = new Set(currentProducts?.map(p => p.size).filter(Boolean));
            const usedConditions = new Set(currentProducts?.map(p => p.condition).filter(Boolean));
            const usedBrands = new Set(currentProducts?.map(p => p.brand).filter(Boolean));
            const usedColors = new Set(currentProducts?.map(p => p.color).filter(Boolean));
            const usedMaterials = new Set(currentProducts?.map(p => p.material).filter(Boolean));

            // 2. Fetch master lists to ensure correct sort order and labels
            const [allSizes, allConditions, allBrands, allColors, allMaterials] = await Promise.all([
                supabase.from('products_size').select('value').order('sort_order'),
                supabase.from('products_condition').select('title, value').order('sort_order'),
                supabase.from('products_brand').select('name').order('name'),
                supabase.from('products_color').select('name').order('sort_order'),
                supabase.from('products_material').select('name').order('sort_order'),
            ]);

            // 3. Intersect used values with master lists
            return {
                sizes: allSizes.data
                    ?.filter(s => usedSizes.has(s.value))
                    .map(s => s.value) || [],
                conditions: allConditions.data
                    ?.filter(c => usedConditions.has(c.value))
                    .map(c => ({ title: c.title, value: c.value })) || [],
                brands: allBrands.data
                    ?.filter(b => usedBrands.has(b.name))
                    .map(b => b.name) || [],
                colors: allColors.data
                    ?.filter(c => usedColors.has(c.name))
                    .map(c => c.name) || [],
                materials: allMaterials.data
                    ?.filter(m => usedMaterials.has(m.name))
                    .map(m => m.name) || [],
            };
        },
        enabled: !!categoryIds && categoryIds.length > 0,
    });

    // Fetch filtered products
    const { data: products, isLoading } = useQuery({
        queryKey: ['category_products', categoryIds, filters],
        queryFn: async () => {
            if (!categoryIds || categoryIds.length === 0) return [];

            let query = supabase
                .from('products')
                .select('*')
                .in('category_id', categoryIds);

            // Apply filters
            if (filters.sizes.length > 0) {
                query = query.in('size', filters.sizes);
            }
            if (filters.conditions.length > 0) {
                query = query.in('condition', filters.conditions);
            }
            if (filters.brands.length > 0) {
                query = query.in('brand', filters.brands);
            }
            if (filters.colors.length > 0) {
                query = query.in('color', filters.colors);
            }
            if (filters.materials.length > 0) {
                query = query.in('material', filters.materials);
            }
            if (filters.minPrice) {
                query = query.gte('price', filters.minPrice);
            }
            if (filters.maxPrice) {
                query = query.lte('price', filters.maxPrice);
            }

            const { data, error } = await query.order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!categoryIds && categoryIds.length > 0,
    });

    const handleClearFilter = () => {
        navigate('/');
    };

    const toggleFilter = (type: keyof Filters, value: string) => {
        setFilters(prev => {
            const current = prev[type] as string[];
            const updated = current.includes(value)
                ? current.filter(v => v !== value)
                : [...current, value];
            return { ...prev, [type]: updated };
        });
    };

    const removeFilter = (type: keyof Filters, value: string) => {
        setFilters(prev => {
            const current = prev[type] as string[];
            return { ...prev, [type]: current.filter(v => v !== value) };
        });
    };

    const clearAllFilters = () => {
        setFilters({ sizes: [], conditions: [], brands: [], colors: [], materials: [] });
    };

    const hasActiveFilters = filters.sizes.length > 0 || filters.conditions.length > 0 || filters.brands.length > 0 || filters.colors.length > 0 || filters.materials.length > 0;
    const totalFilters = filters.sizes.length + filters.conditions.length + filters.brands.length + filters.colors.length + filters.materials.length;

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <CategoryFilterBar />

            <main className="container mx-auto px-4 py-6">
                {/* Category Header */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                            <button
                                onClick={() => navigate('/')}
                                className="hover:text-foreground transition-colors"
                            >
                                Home
                            </button>
                            <ChevronRight className="w-4 h-4" />
                            <span className="text-foreground font-medium">{category?.name}</span>
                        </div>
                        <h1 className="text-2xl font-bold mb-1">
                            {category?.name}
                        </h1>
                        <p className="text-muted-foreground">
                            {products?.length || 0} item{products?.length !== 1 ? 's' : ''} available
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        className="gap-2"
                        onClick={handleClearFilter}
                    >
                        <X className="w-4 h-4" />
                        Clear category
                    </Button>
                </div>

                {/* Filters Bar */}
                <div className="flex items-center gap-4 mb-6 p-4 bg-muted/30 rounded-lg flex-wrap">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Filters:</span>
                    </div>

                    {/* Mobile: Single "Filters" button with Sheet */}
                    <div className="md:hidden">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-2">
                                    <SlidersHorizontal className="w-4 h-4" />
                                    Filters
                                    {totalFilters > 0 && (
                                        <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                            {totalFilters}
                                        </span>
                                    )}
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
                                <SheetHeader>
                                    <SheetTitle>Filter Products</SheetTitle>
                                </SheetHeader>

                                <div className="mt-6 space-y-6">
                                    {/* Size Filter */}
                                    {filterOptions?.sizes && filterOptions.sizes.length > 0 && (
                                        <div className="space-y-3">
                                            <h3 className="font-semibold text-sm">Size</h3>
                                            <div className="grid grid-cols-3 gap-2">
                                                {filterOptions.sizes.map((size) => (
                                                    <button
                                                        key={size}
                                                        onClick={() => toggleFilter('sizes', size)}
                                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${filters.sizes.includes(size)
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted hover:bg-muted/80'
                                                            }`}
                                                    >
                                                        {size}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Condition Filter */}
                                    {filterOptions?.conditions && filterOptions.conditions.length > 0 && (
                                        <div className="space-y-3">
                                            <h3 className="font-semibold text-sm">Condition</h3>
                                            <div className="space-y-2">
                                                {filterOptions.conditions.map((condition) => (
                                                    <label
                                                        key={condition.value}
                                                        className="flex items-center gap-3 p-3 rounded-md hover:bg-muted cursor-pointer"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={filters.conditions.includes(condition.value)}
                                                            onChange={() => toggleFilter('conditions', condition.value)}
                                                            className="w-4 h-4 rounded border-border"
                                                        />
                                                        <span className="text-sm">{condition.title}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Brand Filter */}
                                    {filterOptions?.brands && filterOptions.brands.length > 0 && (
                                        <div className="space-y-3">
                                            <h3 className="font-semibold text-sm">Brand</h3>
                                            <div className="space-y-2 max-h-[200px] overflow-y-auto">
                                                {filterOptions.brands.map((brand) => (
                                                    <label
                                                        key={brand}
                                                        className="flex items-center gap-3 p-3 rounded-md hover:bg-muted cursor-pointer"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={filters.brands.includes(brand)}
                                                            onChange={() => toggleFilter('brands', brand)}
                                                            className="w-4 h-4 rounded border-border"
                                                        />
                                                        <span className="text-sm">{brand}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Color Filter */}
                                    {filterOptions?.colors && filterOptions.colors.length > 0 && (
                                        <div className="space-y-3">
                                            <h3 className="font-semibold text-sm">Color</h3>
                                            <div className="grid grid-cols-2 gap-2">
                                                {filterOptions.colors.map((color) => (
                                                    <button
                                                        key={color}
                                                        onClick={() => toggleFilter('colors', color)}
                                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors text-left ${filters.colors.includes(color)
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted hover:bg-muted/80'
                                                            }`}
                                                    >
                                                        {color}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Material Filter */}
                                    {filterOptions?.materials && filterOptions.materials.length > 0 && (
                                        <div className="space-y-3">
                                            <h3 className="font-semibold text-sm">Material</h3>
                                            <div className="grid grid-cols-2 gap-2">
                                                {filterOptions.materials.map((material) => (
                                                    <button
                                                        key={material}
                                                        onClick={() => toggleFilter('materials', material)}
                                                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors text-left ${filters.materials.includes(material)
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted hover:bg-muted/80'
                                                            }`}
                                                    >
                                                        {material}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Clear Filters Button */}
                                    {hasActiveFilters && (
                                        <Button
                                            variant="outline"
                                            onClick={clearAllFilters}
                                            className="w-full gap-2"
                                        >
                                            <X className="w-4 h-4" />
                                            Clear all filters ({totalFilters})
                                        </Button>
                                    )}
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>

                    {/* Desktop: Horizontal Dropdown Filters */}
                    <div className="hidden md:flex items-center gap-2 flex-wrap">
                        {/* Size Filter - Only show if sizes available */}
                        {filterOptions?.sizes && filterOptions.sizes.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-1">
                                        Size
                                        {filters.sizes.length > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                {filters.sizes.length}
                                            </span>
                                        )}
                                        <ChevronDown className="w-3 h-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-48 max-h-[300px] overflow-y-auto">
                                    <DropdownMenuLabel>Select Size</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {filterOptions.sizes.map((size) => (
                                        <DropdownMenuCheckboxItem
                                            key={size}
                                            checked={filters.sizes.includes(size)}
                                            onCheckedChange={() => toggleFilter('sizes', size)}
                                        >
                                            {size}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Condition Filter - Only show if conditions available */}
                        {filterOptions?.conditions && filterOptions.conditions.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-1">
                                        Condition
                                        {filters.conditions.length > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                {filters.conditions.length}
                                            </span>
                                        )}
                                        <ChevronDown className="w-3 h-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-48">
                                    <DropdownMenuLabel>Select Condition</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {filterOptions.conditions.map((condition) => (
                                        <DropdownMenuCheckboxItem
                                            key={condition.value}
                                            checked={filters.conditions.includes(condition.value)}
                                            onCheckedChange={() => toggleFilter('conditions', condition.value)}
                                        >
                                            {condition.title}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Brand Filter - Only show if brands available */}
                        {filterOptions?.brands && filterOptions.brands.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-1">
                                        Brand
                                        {filters.brands.length > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                {filters.brands.length}
                                            </span>
                                        )}
                                        <ChevronDown className="w-3 h-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-48 max-h-[300px] overflow-y-auto">
                                    <DropdownMenuLabel>Select Brand</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {filterOptions.brands.map((brand) => (
                                        <DropdownMenuCheckboxItem
                                            key={brand}
                                            checked={filters.brands.includes(brand)}
                                            onCheckedChange={() => toggleFilter('brands', brand)}
                                        >
                                            {brand}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Color Filter - Only show if colors available */}
                        {filterOptions?.colors && filterOptions.colors.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-1">
                                        Color
                                        {filters.colors.length > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                {filters.colors.length}
                                            </span>
                                        )}
                                        <ChevronDown className="w-3 h-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-48 max-h-[300px] overflow-y-auto">
                                    <DropdownMenuLabel>Select Color</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {filterOptions.colors.map((color) => (
                                        <DropdownMenuCheckboxItem
                                            key={color}
                                            checked={filters.colors.includes(color)}
                                            onCheckedChange={() => toggleFilter('colors', color)}
                                        >
                                            {color}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Material Filter - Only show if materials available */}
                        {filterOptions?.materials && filterOptions.materials.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="gap-1">
                                        Material
                                        {filters.materials.length > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                {filters.materials.length}
                                            </span>
                                        )}
                                        <ChevronDown className="w-3 h-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-48 max-h-[300px] overflow-y-auto">
                                    <DropdownMenuLabel>Select Material</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {filterOptions.materials.map((material) => (
                                        <DropdownMenuCheckboxItem
                                            key={material}
                                            checked={filters.materials.includes(material)}
                                            onCheckedChange={() => toggleFilter('materials', material)}
                                        >
                                            {material}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Clear Filters Button */}
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearAllFilters}
                                className="gap-1 text-destructive hover:text-destructive"
                            >
                                <X className="w-3 h-3" />
                                Clear filters ({totalFilters})
                            </Button>
                        )}
                    </div>

                    {/* Sort Dropdown */}
                    <div className="ml-auto">
                        <select className="px-3 py-2 bg-background border border-border rounded-md text-sm">
                            <option>Newest first</option>
                            <option>Price: Low to High</option>
                            <option>Price: High to Low</option>
                            <option>Most relevant</option>
                        </select>
                    </div>
                </div>

                {/* Active Filters Pills */}
                {hasActiveFilters && (
                    <div className="flex flex-wrap gap-2 mb-6">
                        {filters.sizes.map(size => (
                            <div key={size} className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                <span>Size: {size}</span>
                                <button onClick={() => removeFilter('sizes', size)} className="hover:bg-primary/20 rounded-full p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        {filters.conditions.map(condition => (
                            <div key={condition} className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                <span>{filterOptions?.conditions.find(c => c.value === condition)?.title || condition}</span>
                                <button onClick={() => removeFilter('conditions', condition)} className="hover:bg-primary/20 rounded-full p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        {filters.brands.map(brand => (
                            <div key={brand} className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                <span>Brand: {brand}</span>
                                <button onClick={() => removeFilter('brands', brand)} className="hover:bg-primary/20 rounded-full p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        {filters.colors.map(color => (
                            <div key={color} className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                <span>Color: {color}</span>
                                <button onClick={() => removeFilter('colors', color)} className="hover:bg-primary/20 rounded-full p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        {filters.materials.map(material => (
                            <div key={material} className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                <span>Material: {material}</span>
                                <button onClick={() => removeFilter('materials', material)} className="hover:bg-primary/20 rounded-full p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Products Grid */}
                {isLoading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : products && products.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {products.map((product) => (
                            <ProductCard
                                key={product.id}
                                id={product.id}
                                title={product.title}
                                price={product.price}
                                image={product.image_url || '/placeholder.svg'}
                                size={product.size}
                                brand={product.brand || 'Unknown'}
                                location="Cyprus"
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 bg-muted/10 rounded-xl border border-dashed">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                            <X className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">
                            {hasActiveFilters ? 'No items match your filters' : 'No items in this category yet'}
                        </h3>
                        <p className="text-muted-foreground mb-6">
                            {hasActiveFilters
                                ? 'Try adjusting your filters or browse all items'
                                : `Be the first to list an item in ${category?.name}!`
                            }
                        </p>
                        {hasActiveFilters ? (
                            <Button onClick={clearAllFilters}>Clear All Filters</Button>
                        ) : (
                            <Button onClick={() => navigate('/sell')}>List an Item</Button>
                        )}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default CategoryPage;
