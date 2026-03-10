import { User, Users, Baby, Home, Smartphone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

// Icon mapping for top-level categories
const categoryIcons: Record<string, any> = {
  "Women": User,
  "Men": Users,
  "Kids": Baby,
  "Home": Home,
  "Electronics": Smartphone,
};

// Color mapping
const categoryColors: Record<string, string> = {
  "Women": "bg-pink-100 text-pink-600",
  "Men": "bg-blue-100 text-blue-600",
  "Kids": "bg-rose-100 text-rose-600",
  "Home": "bg-amber-100 text-amber-700",
  "Electronics": "bg-purple-100 text-purple-600",
};

const CategorySection = () => {
  const navigate = useNavigate();

  // Fetch top-level categories
  const { data: categories, isLoading } = useQuery({
    queryKey: ['top_level_categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, sort_order')
        .eq('level', 0)
        .order('sort_order');

      if (error) throw error;
      return data;
    },
  });

  // Fetch product counts per category
  const { data: counts } = useQuery({
    queryKey: ['category_product_counts'],
    queryFn: async () => {
      const { data: products, error } = await supabase
        .from('products')
        .select('category_id');

      if (error) throw error;

      // Get all categories to build hierarchy
      const { data: allCategories } = await supabase
        .from('categories')
        .select('id, parent_id');

      // Count products for top-level categories (including subcategories)
      const countMap: Record<string, number> = {};

      products.forEach(p => {
        if (!p.category_id) return;

        // Find the category and its ancestry
        let currentCatId = p.category_id;
        const visited = new Set();

        while (currentCatId && !visited.has(currentCatId)) {
          visited.add(currentCatId);
          countMap[currentCatId] = (countMap[currentCatId] || 0) + 1;

          // Find parent
          const cat = allCategories?.find(c => c.id === currentCatId);
          currentCatId = cat?.parent_id || null;
        }
      });

      return countMap;
    },
  });

  const handleCategoryClick = (categoryId: string, categoryName: string) => {
    const slug = categoryName.toLowerCase().replace(/\s+/g, '-');
    navigate(`/category/${categoryId}/${slug}`);
  };

  if (isLoading) {
    return (
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
            Browse by Category
          </h2>
          <p className="text-muted-foreground">
            Find exactly what you're looking for
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-5xl mx-auto">
          {categories?.map((category, index) => {
            const Icon = categoryIcons[category.name] || User;
            const color = categoryColors[category.name] || "bg-primary/10 text-primary";
            const count = counts?.[category.id] || 0;

            return (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category.id, category.name)}
                className="group flex flex-col items-center p-6 rounded-2xl bg-card border border-border hover:border-primary/50 hover:shadow-card-hover transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="font-medium text-foreground text-sm">{category.name}</span>
                <span className="text-xs text-muted-foreground mt-1">
                  {count > 0 ? `${count} item${count !== 1 ? 's' : ''}` : 'No items'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategorySection;
