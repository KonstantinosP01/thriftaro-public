import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Upload, X, Loader2, Euro, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

const CONDITIONS = [
    { value: 'new_with_tags', label: 'New with tags' },
    { value: 'new_without_tags', label: 'New without tags' },
    { value: 'very_good', label: 'Very good' },
    { value: 'good', label: 'Good' },
    { value: 'satisfactory', label: 'Satisfactory' },
];

// Metadata Interfaces
interface Attribute {
    id: string;
    code: string;
    label: string;
    input_type: 'select' | 'text' | 'number' | 'multiselect';
}

interface CategoryAttribute {
    id: string;
    attribute_id: string;
    required: boolean;
    sort_order: number;
    attribute: Attribute;
}

interface Category {
    id: string;
    name: string;
    parent_id: string | null;
    level: number;
    type?: 'clothing' | 'electronics' | 'other';
    attributes?: {
        fields?: string[];
        size_type?: string;
        tech_specs?: string[];
    };
}

interface SizeOption {
    id: string;
    type: string;
    value: string;
    sort_order: number;
}

interface ProductAttributeOption {
    id: string;
    name: string;
    sort_order: number;
}

interface ProductCondition {
    id: string;
    title: string;
    value: string;
    type: string;
    sort_order: number;
}

interface ProductColor extends ProductAttributeOption {
    hex_code: string | null;
}

const Sell = () => {
    const { user, isLoading: authLoading } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [categoryPath, setCategoryPath] = useState<Category[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        brand: '',
        size: '',
        condition: '',
        material: '',
        color: '',
        // Tech specs for electronics
        operating_system: '',
        ram: '',
        storage: '',
        processor: '',
        screen_size: '',
    });

    // Fetch all categories with attributes
    const { data: allCategories } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as Category[];
        },
    });

    // Fetch products_size
    const { data: availableSizeOptions } = useQuery({
        queryKey: ['products_size'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products_size')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as SizeOption[];
        },
    });

    // Fetch products_condition
    const { data: conditionOptions } = useQuery({
        queryKey: ['products_condition'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products_condition')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as ProductCondition[];
        },
    });

    // Fetch category_brands (linked brands)
    const { data: allowedBrandIds } = useQuery({
        queryKey: ['category_brands', selectedCategory?.id],
        enabled: !!selectedCategory?.id,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('category_brands')
                .select('brand_id')
                .eq('category_id', selectedCategory?.id);
            if (error) throw error;
            return data.map(d => d.brand_id);
        },
    });

    // Fetch products_brand
    const { data: allBrandOptions } = useQuery({
        queryKey: ['products_brand'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products_brand')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as ProductAttributeOption[];
        },
    });

    // Filter brands based on category
    const brandOptions = allBrandOptions?.filter(brand =>
        !allowedBrandIds || allowedBrandIds.length === 0 || allowedBrandIds.includes(brand.id)
    );

    // Fetch products_material
    const { data: materialOptions } = useQuery({
        queryKey: ['products_material'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products_material')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as ProductAttributeOption[];
        },
    });

    // Fetch products_color
    const { data: colorOptions } = useQuery({
        queryKey: ['products_color'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('products_color')
                .select('*')
                .order('sort_order');
            if (error) throw error;
            return data as ProductColor[];
        },
    });


    const { data: dynamicFields } = useQuery({
        queryKey: ['category_attributes', selectedCategory?.id],
        enabled: !!selectedCategory?.id,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('category_attributes')
                .select(`
                    *,
                    attribute:attributes(*)
                `)
                .eq('category_id', selectedCategory?.id)
                .order('sort_order');

            if (error) throw error;
            return data as CategoryAttribute[];
        }
    });

    // Helper to check if a specific field code exists in the config
    const hasField = (code: string) => {
        return dynamicFields?.some(f => f.attribute.code === code) || false;
    };

    // Helper to get configuration for a field
    const getFieldConfig = (code: string) => {
        return dynamicFields?.find(f => f.attribute.code === code);
    };

    // ... existing rendering logic will be replaced ...

    // Get available conditions
    const getConditionOptions = () => {
        // Use implicit type from category or infer from fields
        let type = selectedCategory?.type || 'clothing';

        // Fallback inference if type is missing (e.g. before migration run)
        if (hasField('ram') || hasField('processor')) {
            type = 'electronics';
        }

        return conditionOptions?.filter(c => c.type === type || c.type === 'universal') || [];
    };

    const getSizeOptions = () => {
        // We still rely on the JSON config for specific size group (e.g. 'shoe_eu') 
        // until we move that to a relational config column.
        const sizeType = selectedCategory?.attributes?.size_type;
        if (!availableSizeOptions || !sizeType) return [];

        return availableSizeOptions
            .filter(option => option.type === sizeType)
            .map(option => option.value);
    };

    // Get categories for current level
    const getCurrentLevelCategories = () => {
        if (!allCategories) return [];

        const currentParentId = categoryPath.length > 0
            ? categoryPath[categoryPath.length - 1].id
            : null;

        return allCategories.filter(cat => cat.parent_id === currentParentId);
    };

    // Check if category has children
    const hasChildren = (categoryId: string) => {
        return allCategories?.some(cat => cat.parent_id === categoryId) || false;
    };

    // Handle category selection
    const handleCategoryClick = (category: Category) => {
        if (hasChildren(category.id)) {
            setCategoryPath([...categoryPath, category]);
        } else {
            setSelectedCategory(category);
            setShowCategoryModal(false);
        }
    };

    // Go back in category hierarchy
    const handleCategoryBack = () => {
        setCategoryPath(categoryPath.slice(0, -1));
    };

    // Get full category path as string
    const getCategoryPathString = () => {
        if (!selectedCategory) return '';
        const path = [...categoryPath, selectedCategory];
        return path.map(c => c.name).join(' > ');
    };

    // Protect the route
    useEffect(() => {
        if (!authLoading && !user) {
            toast({
                title: "Authentication Required",
                description: "Please sign in to list items for sale.",
            });
            navigate('/auth');
        }
    }, [user, authLoading, navigate, toast]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const objectUrl = URL.createObjectURL(file);
            setImagePreview(objectUrl);
        }
    };

    const removeImage = () => {
        setImageFile(null);
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
            setImagePreview(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        if (!imageFile) {
            toast({ title: "Image Required", description: "Please upload at least one photo of your item.", variant: "destructive" });
            return;
        }
        if (!selectedCategory || !formData.condition) {
            toast({ title: "Details Missing", description: "Please fill in all required fields.", variant: "destructive" });
            return;
        }

        setIsLoading(true);

        try {
            const fileExt = imageFile.name.split('.').pop();
            const sanitizedTitle = formData.title
                .toLowerCase()
                .replace(/[^a-z0-9]/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');

            const fileName = `${user.id}/${Date.now()}-${sanitizedTitle}.${fileExt}`;
            const { error: uploadError } = await supabase.storage
                .from('product-images')
                .upload(fileName, imageFile);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('product-images')
                .getPublicUrl(fileName);

            // 1. Create Product (Core Info)
            // Note: We used to insert 'type' here. The DB trigger or logic should handle it, 
            // OR we fetch type from category. Let's assume category has it (we added it in SQL).

            const { data: categoryData } = await supabase
                .from('categories')
                .select('type')
                .eq('id', selectedCategory.id)
                .single();

            const productType = categoryData?.type || 'clothing'; // Default fallback

            // Helpers to find names/values for denormalization
            const findValue = (arr: any[] | undefined, val: string) => {
                const item = arr?.find(i => i.id === val || i.name === val || i.value === val);
                return item?.name || item?.value || val;
            };

            // Denormalize fields for simpler querying
            const brandName = formData.brand; // Already a name string from Select
            const colorName = formData.color; // Already a name from Select
            const materialName = formData.material; // Already a name from Select
            const sizeValue = formData.size;

            const { data: productData, error: productError } = await supabase
                .from('products')
                .insert({
                    title: formData.title,
                    description: formData.description,
                    price: parseFloat(formData.price),
                    category_id: selectedCategory.id,
                    category: selectedCategory.name,
                    condition: formData.condition,
                    image_url: publicUrl,
                    user_id: user.id,
                    type: productType,
                    // Store denormalized values for filters
                    brand: brandName || null,
                    size: sizeValue || null,
                    color: colorName || null,
                    material: materialName || null,
                })
                .select()
                .single();

            if (productError) throw productError;

            // 2. Insert into Extension Tables (Using Metadata to know what we have)
            // Helpers to find IDs
            const findId = (arr: any[] | undefined, val: string) => arr?.find(i => i.name === val || i.value === val)?.id;
            const brandId = findId(allBrandOptions, formData.brand);
            const materialId = findId(materialOptions, formData.material);
            const colorId = findId(colorOptions, formData.color);
            const sizeId = findId(availableSizeOptions, formData.size);
            const conditionId = findId(conditionOptions, formData.condition);

            if (productType === 'electronics') {
                // Collect tech specs from dynamic fields
                const techSpecs: Record<string, any> = {};
                // Only save specs that are actually in the metadata config for this category
                dynamicFields?.forEach(field => {
                    const code = field.attribute.code;
                    // If it's a tech spec (not a core column like brand/color/condition)
                    if (!['brand', 'color', 'condition'].includes(code)) {
                        techSpecs[code] = (formData as any)[code];
                    }
                });

                const { error: extError } = await supabase
                    .from('product_electronics')
                    .insert({
                        product_id: productData.id,
                        brand_id: brandId,
                        model: null,
                        specs: techSpecs,
                        color_id: colorId,
                        condition_id: conditionId
                    });
                if (extError) throw extError;
            } else {
                // Clothing
                const { error: extError } = await supabase
                    .from('product_clothing')
                    .insert({
                        product_id: productData.id,
                        brand_id: brandId,
                        size_id: sizeId,
                        material_id: materialId,
                        color_id: colorId,
                        condition_id: conditionId
                    });
                if (extError) throw extError;
            }

            toast({
                title: "Product listed!",
                description: "Your item is now available for sale.",
            });
            navigate('/');
        } catch (error: any) {
            console.error('Error creating product:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to list product. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };


    if (authLoading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>;
    }

    const currentCategories = getCurrentLevelCategories();
    const sizeOptions = getSizeOptions();

    return (
        <div className="container max-w-2xl mx-auto py-10 px-4">
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Sell an Item</h1>
                <p className="text-muted-foreground">Give your item a second life. Fill in the details below.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Photo Upload */}
                <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
                    <h2 className="text-lg font-semibold">Photos</h2>
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 hover:bg-muted/50 transition-colors">
                        {imagePreview ? (
                            <div className="relative w-full max-w-xs aspect-[3/4]">
                                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover rounded-md" />
                                <button type="button" onClick={removeImage} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-md hover:bg-destructive/90">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center cursor-pointer w-full h-full">
                                <Upload className="w-10 h-10 text-muted-foreground mb-4" />
                                <span className="text-sm font-medium">Click to upload photo</span>
                                <span className="text-xs text-muted-foreground mt-1">First photo will be the cover</span>
                                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                            </label>
                        )}
                    </div>
                </div>

                {/* Item Details */}
                <div className="bg-card p-6 rounded-xl border shadow-sm space-y-6">
                    <h2 className="text-lg font-semibold">Item Details</h2>

                    <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                            id="title"
                            placeholder="e.g. Vintage Levi's 501 Jeans"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            placeholder="Describe the condition, color, and any flaws..."
                            className="min-h-[120px]"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    {/* Category Selection */}
                    <div className="space-y-2">
                        <Label>Category *</Label>
                        <button
                            type="button"
                            onClick={() => setShowCategoryModal(true)}
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background hover:bg-muted/50 transition-colors"
                        >
                            <span className={selectedCategory ? 'text-foreground' : 'text-muted-foreground'}>
                                {selectedCategory ? getCategoryPathString() : 'Select Category'}
                            </span>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Dynamic Fields Based on Metadata */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {dynamicFields?.map((field) => {
                            const code = field.attribute.code;
                            const label = field.attribute.label;
                            const inputType = field.attribute.input_type || 'text';

                            // Specific Selects (using existing options logic)
                            if (code === 'size') {
                                if (getSizeOptions().length === 0) return null;
                                return (
                                    <div className="space-y-2" key={code}>
                                        <Label>{label}</Label>
                                        <Select onValueChange={(value) => setFormData({ ...formData, size: value })} value={formData.size || ""}>
                                            <SelectTrigger><SelectValue placeholder={`Select ${label}`} /></SelectTrigger>
                                            <SelectContent>
                                                {getSizeOptions().map((size) => (
                                                    <SelectItem key={size} value={size}>{size}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                );
                            }

                            if (code === 'brand') {
                                return (
                                    <div className="space-y-2" key={code}>
                                        <Label>{label}</Label>
                                        <Select onValueChange={(value) => setFormData({ ...formData, brand: value })} value={formData.brand || ""}>
                                            <SelectTrigger><SelectValue placeholder={`Select ${label}`} /></SelectTrigger>
                                            <SelectContent>
                                                {brandOptions?.map((brand) => (
                                                    <SelectItem key={brand.id} value={brand.name}>{brand.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                );
                            }

                            if (code === 'material') {
                                return (
                                    <div className="space-y-2" key={code}>
                                        <Label>{label}</Label>
                                        <Select onValueChange={(value) => setFormData({ ...formData, material: value })} value={formData.material || ""}>
                                            <SelectTrigger><SelectValue placeholder={`Select ${label}`} /></SelectTrigger>
                                            <SelectContent>
                                                {materialOptions?.map((m) => (
                                                    <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                );
                            }

                            if (code === 'color') {
                                return (
                                    <div className="space-y-2" key={code}>
                                        <Label>{label}</Label>
                                        <Select onValueChange={(value) => setFormData({ ...formData, color: value })} value={formData.color || ""}>
                                            <SelectTrigger><SelectValue placeholder={`Select ${label}`} /></SelectTrigger>
                                            <SelectContent>
                                                {colorOptions?.map((c) => (
                                                    <SelectItem key={c.id} value={c.name}>
                                                        <div className="flex items-center gap-2">
                                                            {c.hex_code && (
                                                                <div className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: c.hex_code }} />
                                                            )}
                                                            {c.name}
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                );
                            }

                            if (code === 'condition') {
                                // Handled separately below, or usually part of dynamic fields. 
                                // But your original code had it separate. Let's keep it handled but if it appears here, skip it to avoid duplication if we want to keep it at the bottom.
                                return null;
                            }

                            // Generic Text Inputs for Tech Specs etc (OS, RAM, Processor)
                            if (inputType === 'text') {
                                return (
                                    <div className="space-y-2" key={code}>
                                        <Label htmlFor={code}>{label}</Label>
                                        <Input
                                            id={code}
                                            placeholder={`Enter ${label}`}
                                            value={(formData as any)[code] || ''}
                                            onChange={(e) => setFormData({ ...formData, [code]: e.target.value })}
                                        />
                                    </div>
                                );
                            }

                            return null;
                        })}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="condition">Condition *</Label>
                        <Select onValueChange={(value) => setFormData({ ...formData, condition: value })} value={formData.condition}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select Condition" />
                            </SelectTrigger>
                            <SelectContent>
                                {getConditionOptions().map(c => (
                                    <SelectItem key={c.id} value={c.value}>
                                        {c.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Price */}
                <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
                    <h2 className="text-lg font-semibold">Price</h2>
                    <div className="space-y-2">
                        <Label htmlFor="price">Price (€)</Label>
                        <div className="relative">
                            <Euro className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                id="price"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                className="pl-10"
                                value={formData.price}
                                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                required
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-4">
                    <Button type="button" variant="outline" onClick={() => navigate('/')}>Cancel</Button>
                    <Button type="submit" size="lg" disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Listing...
                            </>
                        ) : (
                            'Upload Item'
                        )}
                    </Button>
                </div>
            </form>

            {/* Category Selection Modal */}
            {showCategoryModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-card rounded-lg max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col">
                        <div className="p-4 border-b flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                {categoryPath.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleCategoryBack}
                                        className="text-sm text-primary hover:underline"
                                    >
                                        ← Back
                                    </button>
                                )}
                                <h3 className="font-semibold">
                                    {categoryPath.length > 0 ? categoryPath[categoryPath.length - 1].name : 'Select Category'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowCategoryModal(false);
                                    setCategoryPath([]);
                                }}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="overflow-y-auto flex-1">
                            {currentCategories.map((category) => (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => handleCategoryClick(category)}
                                    className="w-full px-4 py-3 text-left hover:bg-muted transition-colors flex items-center justify-between border-b last:border-b-0"
                                >
                                    <span>{category.name}</span>
                                    {hasChildren(category.id) && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sell;
