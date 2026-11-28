-- Expense catalog + daily expense entries (manager-only)
CREATE TABLE IF NOT EXISTS public.expense_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'pcs',
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS expense_products_name_unique
  ON public.expense_products (lower(name));

CREATE TABLE IF NOT EXISTS public.expense_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_date date NOT NULL DEFAULT (timezone('utc', now()))::date,
  product_id uuid REFERENCES public.expense_products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  nos numeric(12,2) NOT NULL DEFAULT 1,
  qty numeric(12,2) NOT NULL DEFAULT 1,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS expense_entries_date_idx ON public.expense_entries (expense_date desc);
CREATE INDEX IF NOT EXISTS expense_entries_product_idx ON public.expense_entries (product_id);

ALTER TABLE public.expense_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS expense_products_select_manager ON public.expense_products;
DROP POLICY IF EXISTS expense_products_insert_manager ON public.expense_products;
DROP POLICY IF EXISTS expense_products_update_manager ON public.expense_products;
DROP POLICY IF EXISTS expense_products_delete_manager ON public.expense_products;
DROP POLICY IF EXISTS expense_entries_select_manager ON public.expense_entries;
DROP POLICY IF EXISTS expense_entries_insert_manager ON public.expense_entries;
DROP POLICY IF EXISTS expense_entries_update_manager ON public.expense_entries;
DROP POLICY IF EXISTS expense_entries_delete_manager ON public.expense_entries;

CREATE POLICY expense_products_select_manager ON public.expense_products
  FOR SELECT TO authenticated USING (is_manager());
CREATE POLICY expense_products_insert_manager ON public.expense_products
  FOR INSERT TO authenticated WITH CHECK (is_manager());
CREATE POLICY expense_products_update_manager ON public.expense_products
  FOR UPDATE TO authenticated USING (is_manager()) WITH CHECK (is_manager());
CREATE POLICY expense_products_delete_manager ON public.expense_products
  FOR DELETE TO authenticated USING (is_manager());

CREATE POLICY expense_entries_select_manager ON public.expense_entries
  FOR SELECT TO authenticated USING (is_manager());
CREATE POLICY expense_entries_insert_manager ON public.expense_entries
  FOR INSERT TO authenticated WITH CHECK (is_manager());
CREATE POLICY expense_entries_update_manager ON public.expense_entries
  FOR UPDATE TO authenticated USING (is_manager()) WITH CHECK (is_manager());
CREATE POLICY expense_entries_delete_manager ON public.expense_entries
  FOR DELETE TO authenticated USING (is_manager());

INSERT INTO public.expense_products (name, unit, notes)
SELECT * FROM (VALUES
  ('All-purpose Flour', 'kg', 'Daily bakery staple'),
  ('Butter', 'kg', 'Unsalted for pastries'),
  ('Sugar', 'kg', 'White granulated'),
  ('Eggs', 'tray', 'Fresh tray eggs'),
  ('Milk', 'L', 'Full cream milk'),
  ('Dark Chocolate', 'kg', 'Couverture'),
  ('Yeast', 'pack', 'Instant dry yeast'),
  ('Vanilla Essence', 'bottle', 'Baking flavor'),
  ('Packaging Boxes', 'pcs', 'Cake / pastry boxes'),
  ('Cooking Oil', 'L', 'Frying and greasing')
) AS v(name, unit, notes)
WHERE NOT EXISTS (SELECT 1 FROM public.expense_products LIMIT 1);
