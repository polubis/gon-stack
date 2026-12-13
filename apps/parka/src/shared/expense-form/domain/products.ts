import { deriveExpenseCategory } from '@/shared/expense-category/category';
import type { Category, CategoryId, Product, ProductId } from './models';

/** Placeholder category id while the user has no categories. */
export const NO_CATEGORY = '' as CategoryId;

/** Shown for products when the user has no categories. */
export const UNCATEGORIZED: Category = {
  id: NO_CATEGORY,
  name: 'Bez kategorii',
  icon: 'sparkles',
  color: '#4b5a52',
};

const newProductId = (): ProductId =>
  `item-${crypto.randomUUID()}` as ProductId;

export const productTotal = (
  product: Pick<Product, 'unitPrice' | 'quantity' | 'discount'>,
): number => product.unitPrice * product.quantity - product.discount;

export const productsTotal = (products: Product[]): number =>
  Number(products.reduce((sum, p) => sum + productTotal(p), 0).toFixed(2));

export const createProduct = (
  categoryId: CategoryId,
  name: string,
): Product => ({
  id: newProductId(),
  name,
  unitPrice: 0,
  quantity: 1,
  discount: 0,
  categoryId,
});

/** A scanned item keeps its category when the user owns it, else the first one. */
export const productsFromDraft = (
  items: (Omit<Product, 'id' | 'categoryId'> & {
    categoryId: CategoryId | null;
  })[],
  categories: Category[],
): Product[] =>
  items.map((item) => ({
    ...item,
    id: newProductId(),
    categoryId: categories.some((c) => c.id === item.categoryId)
      ? (item.categoryId as CategoryId)
      : defaultCategoryId(categories),
  }));

export const patchProduct = (
  products: Product[],
  id: ProductId,
  patch: Partial<Omit<Product, 'id'>>,
): Product[] => products.map((p) => (p.id === id ? { ...p, ...patch } : p));

/** Category the products share, `null` when they differ; `manual` without any. */
export const expenseCategoryId = (
  products: Product[],
  manual: CategoryId | null | undefined,
): CategoryId | null =>
  deriveExpenseCategory(products, manual ?? null) as CategoryId | null;

export const defaultCategoryId = (categories: Category[]): CategoryId =>
  categories[0]?.id ?? NO_CATEGORY;

/** Gives products without a category the default one. */
export const adoptCategory = (
  products: Product[],
  categories: Category[],
): Product[] =>
  products.map((p) =>
    p.categoryId === NO_CATEGORY
      ? { ...p, categoryId: defaultCategoryId(categories) }
      : p,
  );

/** Matching category, else the first one, else a placeholder. */
export const resolveCategory = (
  categories: Category[],
  id: CategoryId,
): Category =>
  categories.find((c) => c.id === id) ?? categories[0] ?? UNCATEGORIZED;
