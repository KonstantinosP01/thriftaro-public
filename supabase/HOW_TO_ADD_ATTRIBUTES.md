# How to Add New Attributes - Quick Reference Guide

This is a step-by-step guide for adding new product attributes in the future.

## Step 1: Create the Attribute Definition

Add a new attribute to the `attributes` table:

```sql
INSERT INTO attributes (code, label, input_type) VALUES
('your_attribute_code', 'Display Label', 'select');
```

**Field Definitions:**
- `code`: Unique identifier (lowercase, underscores) - used in code
- `label`: Human-readable name shown in the form
- `input_type`: Choose one:
  - `'select'` - Dropdown menu (requires lookup table)
  - `'text'` - Free text input
  - `'number'` - Numeric input
  - `'multiselect'` - Multiple choice (not yet fully implemented)

## Step 2: Create Lookup Table (For Select Types Only)

If you chose `input_type = 'select'`, create a lookup table:

```sql
-- Create the table
CREATE TABLE products_your_attribute (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE products_your_attribute ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Your attribute viewable by everyone" 
  ON products_your_attribute FOR SELECT USING (true);

-- Seed some values
INSERT INTO products_your_attribute (name, sort_order) VALUES
('Option 1', 1),
('Option 2', 2),
('Option 3', 3);
```

**Skip this step** if using `'text'` or `'number'` input types.

## Step 3: Link Attribute to Categories

Assign your new attribute to specific categories:

```sql
-- First, get the attribute ID
SELECT id, code, label FROM attributes WHERE code = 'your_attribute_code';
-- Copy the ID from the result

-- Then link to categories (replace the IDs with actual values)
INSERT INTO category_attributes (category_id, attribute_id, required, sort_order)
SELECT 
    c.id,
    'YOUR-ATTRIBUTE-ID-HERE'::uuid,
    false,  -- Set to true if this field is required
    10      -- Sort order (determines position in form)
FROM categories c
WHERE c.name IN ('Dresses', 'T-Shirts', 'Jeans');  -- List your target categories
```

**sort_order Tips:**
- Lower numbers appear first
- Standard order: Condition (1), Brand (2), Size (3), Material (4), Color (5)
- Put your attribute where it makes sense

## Step 4: Add to Extension Table (Optional but Recommended)

For normalized storage, add a column to the extension table:

**For Clothing:**
```sql
ALTER TABLE product_clothing 
  ADD COLUMN your_attribute_id UUID REFERENCES products_your_attribute(id);
```

**For Electronics:**
```sql
ALTER TABLE product_electronics 
  ADD COLUMN your_attribute_id UUID REFERENCES products_your_attribute(id);
```

**Alternative**: Use the JSONB `specs` field (easier but less structured):
```sql
-- No schema changes needed
-- Just store in product_electronics.specs as JSON
-- Example: {"your_attribute": "value"}
```

## Step 5: Update Frontend Code (If Needed)

The Sell form **automatically renders** attributes based on `input_type`:

- ✅ `'select'` types: Auto-rendered as dropdowns (no code changes)
- ✅ `'text'` types: Auto-rendered as text inputs (no code changes)
- ⚠️ Custom logic: Only needed for special cases

**99% of the time, no frontend changes are needed!**

## Step 6: Update Product Submission Logic

In [Sell.tsx:396-441](file:///c:/Users/konstantinosp/source/repos/cyprus-closet-swap/src/pages/Sell.tsx#L396-L441), add your attribute to the insert logic:

```typescript
// Find the ID from your lookup table
const yourAttributeId = findId(yourAttributeOptions, formData.your_attribute);

// In product_clothing insert
const { error: extError } = await supabase
    .from('product_clothing')
    .insert({
        product_id: productData.id,
        // ... existing fields ...
        your_attribute_id: yourAttributeId  // Add this line
    });
```

## Examples

### Example 1: Adding "Fit" Attribute for Clothing

```sql
-- 1. Create attribute
INSERT INTO attributes (code, label, input_type) VALUES
('fit', 'Fit', 'select');

-- 2. Create lookup table
CREATE TABLE products_fit (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER DEFAULT 0
);

ALTER TABLE products_fit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Fits viewable" ON products_fit FOR SELECT USING (true);

INSERT INTO products_fit (name, sort_order) VALUES
('Slim Fit', 1),
('Regular Fit', 2),
('Loose Fit', 3),
('Oversized', 4);

-- 3. Link to clothing categories
INSERT INTO category_attributes (category_id, attribute_id, required, sort_order)
SELECT c.id, a.id, false, 6
FROM categories c, attributes a
WHERE c.name IN ('Jeans', 'T-Shirts', 'Shirts', 'Pants')
  AND a.code = 'fit';

-- 4. Add to extension table
ALTER TABLE product_clothing ADD COLUMN fit_id UUID REFERENCES products_fit(id);
```

### Example 2: Adding "Battery Life" for Electronics

```sql
-- 1. Create attribute (text input this time)
INSERT INTO attributes (code, label, input_type) VALUES
('battery_life', 'Battery Life', 'text');

-- 2. No lookup table needed for text inputs

-- 3. Link to electronics categories
INSERT INTO category_attributes (category_id, attribute_id, required, sort_order)
SELECT c.id, a.id, false, 8
FROM categories c, attributes a
WHERE c.name IN ('Mobile Phones', 'Laptops')
  AND a.code = 'battery_life';

-- 4. Store in JSONB specs (no schema change needed)
-- Will be saved like: {battery_life: "10 hours"}
```

## Tips & Best Practices

✅ **Use descriptive codes**: `'screen_size'` not `'ss'`
✅ **Consistent naming**: Match existing patterns (e.g., `products_XXX` for lookup tables)
✅ **Set sort_order**: Controls field order in the form
✅ **Enable RLS**: Always add Row Level Security policies
✅ **Test immediately**: Create a test product after adding

❌ **Don't hardcode IDs**: Always query for IDs dynamically
❌ **Don't skip RLS**: All lookup tables need public read access
❌ **Don't forget frontend**: If using a new lookup table, make sure to fetch it with useQuery

## Troubleshooting

**Attribute not showing in form?**
- Check `category_attributes` - is it linked to your category?
- Verify `sort_order` is set

**Dropdown empty?**
- Check lookup table has data
- Verify RLS policy allows SELECT
- Check frontend is fetching the data with useQuery

**Data not saving?**
- Check extension table has the column
- Verify Sell.tsx includes it in the insert statement
- Check for FK constraint errors in console
