import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Menu, X } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

interface Category {
    id: string;
    name: string;
    parent_id: string | null;
    level: number;
    sort_order: number;
}

const CategoryFilterBar = () => {
    const navigate = useNavigate();
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [openMobileCategories, setOpenMobileCategories] = useState<Set<string>>(new Set());

    // Fetch all categories
    const { data: allCategories } = useQuery({
        queryKey: ['all_categories'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('level')
                .order('sort_order');

            if (error) throw error;
            return data as Category[];
        },
    });

    // Get top-level categories (Level 0)
    const topLevelCategories = allCategories?.filter(cat => cat.level === 0) || [];

    // Get subcategories for active category (Level 1)
    const getSubcategories = (parentId: string) => {
        return allCategories?.filter(cat => cat.parent_id === parentId) || [];
    };

    // Get third-level categories (Level 2)
    const getThirdLevelCategories = (parentId: string) => {
        return allCategories?.filter(cat => cat.parent_id === parentId) || [];
    };

    const handleCategorySelect = (categoryId: string, categoryName: string) => {
        const slug = categoryName.toLowerCase().replace(/\s+/g, '-');
        navigate(`/category/${categoryId}/${slug}`);
        setActiveCategory(null); // Close menu
        setMobileMenuOpen(false); // Close mobile sheet
    };

    const toggleMobileCategory = (categoryId: string) => {
        setOpenMobileCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(categoryId)) {
                newSet.delete(categoryId);
            } else {
                newSet.add(categoryId);
            }
            return newSet;
        });
    };

    return (
        <div className="bg-card border-b border-border sticky top-[64px] z-40">
            <div className="container mx-auto px-4">
                {/* Mobile: Hamburger Menu */}
                <div className="md:hidden py-2">
                    <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="sm" className="gap-2">
                                <Menu className="w-4 h-4" />
                                Categories
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-[300px] sm:w-[400px] overflow-y-auto">
                            <SheetHeader>
                                <SheetTitle>Browse Categories</SheetTitle>
                            </SheetHeader>

                            <div className="mt-6 space-y-2">
                                {topLevelCategories.map((category) => {
                                    const subcategories = getSubcategories(category.id);
                                    const isOpen = openMobileCategories.has(category.id);

                                    return (
                                        <div key={category.id} className="border-b border-border pb-2">
                                            {subcategories.length > 0 ? (
                                                <Collapsible open={isOpen} onOpenChange={() => toggleMobileCategory(category.id)}>
                                                    <CollapsibleTrigger className="w-full">
                                                        <div className="flex items-center justify-between w-full py-3 px-2 hover:bg-muted rounded-lg">
                                                            <span className="font-semibold text-base">{category.name}</span>
                                                            <ChevronDown className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                                        </div>
                                                    </CollapsibleTrigger>
                                                    <CollapsibleContent className="pl-4 space-y-1 mt-1">
                                                        {/* "All" option */}
                                                        <button
                                                            className="w-full text-left py-2 px-3 rounded-md text-sm bg-primary/10 text-primary font-medium hover:bg-primary/20"
                                                            onClick={() => handleCategorySelect(category.id, category.name)}
                                                        >
                                                            All {category.name}
                                                        </button>

                                                        {/* Subcategories */}
                                                        {subcategories.map((subcat) => {
                                                            const thirdLevel = getThirdLevelCategories(subcat.id);
                                                            const isSubOpen = openMobileCategories.has(subcat.id);

                                                            return (
                                                                <div key={subcat.id}>
                                                                    {thirdLevel.length > 0 ? (
                                                                        <Collapsible open={isSubOpen} onOpenChange={() => toggleMobileCategory(subcat.id)}>
                                                                            <CollapsibleTrigger className="w-full">
                                                                                <div className="flex items-center justify-between w-full py-2 px-3 hover:bg-muted rounded-md">
                                                                                    <span className="text-sm">{subcat.name}</span>
                                                                                    <ChevronRight className={`w-4 h-4 transition-transform ${isSubOpen ? 'rotate-90' : ''}`} />
                                                                                </div>
                                                                            </CollapsibleTrigger>
                                                                            <CollapsibleContent className="pl-4 space-y-1 mt-1">
                                                                                {thirdLevel.map((thirdCat) => (
                                                                                    <button
                                                                                        key={thirdCat.id}
                                                                                        className="w-full text-left py-2 px-3 rounded-md text-sm hover:bg-muted"
                                                                                        onClick={() => handleCategorySelect(thirdCat.id, thirdCat.name)}
                                                                                    >
                                                                                        {thirdCat.name}
                                                                                    </button>
                                                                                ))}
                                                                            </CollapsibleContent>
                                                                        </Collapsible>
                                                                    ) : (
                                                                        <button
                                                                            className="w-full text-left py-2 px-3 rounded-md text-sm hover:bg-muted"
                                                                            onClick={() => handleCategorySelect(subcat.id, subcat.name)}
                                                                        >
                                                                            {subcat.name}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </CollapsibleContent>
                                                </Collapsible>
                                            ) : (
                                                <button
                                                    className="w-full text-left py-3 px-2 hover:bg-muted rounded-lg font-semibold"
                                                    onClick={() => handleCategorySelect(category.id, category.name)}
                                                >
                                                    {category.name}
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>

                {/* Desktop: Mega-menu (existing layout) */}
                <div className="hidden md:flex items-center gap-1 py-2 relative">
                    {topLevelCategories.map((category) => {
                        const subcategories = getSubcategories(category.id);
                        const isActive = activeCategory === category.id;

                        return (
                            <div
                                key={category.id}
                                className="relative flex-shrink-0"
                            >
                                {/* Top-level category button */}
                                <button
                                    className={`flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${isActive
                                        ? 'bg-primary text-primary-foreground'
                                        : 'hover:bg-muted text-foreground'
                                        }`}
                                    onMouseEnter={() => setActiveCategory(category.id)}
                                    onClick={() => {
                                        // Toggle menu on click
                                        if (isActive) {
                                            setActiveCategory(null);
                                            setHoveredSubcategory(null);
                                        } else {
                                            setActiveCategory(category.id);
                                        }
                                    }}
                                >
                                    {category.name}
                                    {subcategories.length > 0 && (
                                        <ChevronDown className={`w-4 h-4 transition-transform ${isActive ? 'rotate-180' : ''}`} />
                                    )}
                                </button>

                                {/* Edge-to-edge Mega-menu dropdown - zero gap */}
                                {isActive && subcategories.length > 0 && (
                                    <div
                                        className="fixed left-0 right-0 top-[112px] bg-card border-b border-border shadow-xl p-8 animate-fade-in z-[100]"
                                        onMouseEnter={() => setActiveCategory(category.id)}
                                        onMouseLeave={() => {
                                            setActiveCategory(null);
                                            setHoveredSubcategory(null);
                                        }}
                                    >
                                        <div className="container mx-auto">
                                            <div className="grid grid-cols-3 gap-8">
                                                {/* Left column: "All" button */}
                                                <div className="space-y-1">
                                                    <div className="text-xs font-semibold text-muted-foreground mb-3 px-3">
                                                        QUICK ACCESS
                                                    </div>
                                                    <button
                                                        className="w-full text-left px-3 py-2.5 rounded-md text-sm bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors"
                                                        onClick={() => handleCategorySelect(category.id, category.name)}
                                                    >
                                                        All {category.name}
                                                    </button>
                                                </div>

                                                {/* Middle column: Level 2 subcategories */}
                                                <div className="space-y-1 max-h-[500px] overflow-y-auto pr-2 border-l border-r border-border px-6">
                                                    <div className="text-xs font-semibold text-muted-foreground mb-3 px-3 sticky top-0 bg-card">
                                                        CATEGORIES
                                                    </div>
                                                    {subcategories.map((subcat) => {
                                                        const thirdLevel = getThirdLevelCategories(subcat.id);
                                                        const isHovered = hoveredSubcategory === subcat.id;

                                                        return (
                                                            <button
                                                                key={subcat.id}
                                                                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center justify-between transition-colors ${isHovered
                                                                    ? 'bg-muted text-foreground font-medium'
                                                                    : 'hover:bg-muted/50 text-foreground'
                                                                    }`}
                                                                onMouseEnter={() => setHoveredSubcategory(subcat.id)}
                                                                onClick={() => handleCategorySelect(subcat.id, subcat.name)}
                                                            >
                                                                {subcat.name}
                                                                {thirdLevel.length > 0 && (
                                                                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {/* Right column: Level 3 categories */}
                                                <div className="space-y-1 max-h-[500px] overflow-y-auto px-2">
                                                    {hoveredSubcategory ? (
                                                        <>
                                                            <div className="text-xs font-semibold text-muted-foreground mb-3 px-3 sticky top-0 bg-card">
                                                                {subcategories.find(s => s.id === hoveredSubcategory)?.name.toUpperCase()}
                                                            </div>
                                                            {getThirdLevelCategories(hoveredSubcategory).map((thirdCat) => (
                                                                <button
                                                                    key={thirdCat.id}
                                                                    className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors"
                                                                    onClick={() => handleCategorySelect(thirdCat.id, thirdCat.name)}
                                                                >
                                                                    {thirdCat.name}
                                                                </button>
                                                            ))}
                                                        </>
                                                    ) : (
                                                        <div className="flex items-center justify-center h-full text-sm text-muted-foreground py-20">
                                                            Hover over a category to see options
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default CategoryFilterBar;
