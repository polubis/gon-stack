import { useState } from 'react';
import { openModal } from '@/shared/router/modal-stack';
import {
  categoryLabel,
  MIXED_CATEGORY_LABEL,
} from '@/shared/i18n/category-label';
import {
  adoptCategory,
  expenseCategoryId,
  productsTotal,
} from '../domain/products';
import { MIN_AMOUNT } from '../configuration/constraints';
import type { Category, CategoryId, Product } from '../domain/models';
import { productModal } from './product-modal-id';

/**
 * State of a product list inside a form: the products and
 * what they imply (total, shared category). Without products `total` is
 * `manualAmount` and the category stays `manualCategoryId`.
 */
export const useProducts = ({
  initial,
  categories,
  manualAmount,
  manualCategoryId,
}: {
  initial: Product[];
  categories: Category[];
  manualAmount: number;
  manualCategoryId: CategoryId | null | undefined;
}) => {
  const [stored, setProducts] = useState(initial);
  // Products made before the first category existed take it once it does.
  const products = adoptCategory(stored, categories);
  const [submitted, setSubmitted] = useState(false);
  const [amountChecked, setAmountChecked] = useState(false);

  const hasProducts = products.length > 0;
  const derived = expenseCategoryId(products, manualCategoryId);
  const total = hasProducts ? productsTotal(products) : manualAmount;

  /**
   * `true` when every product is named and the total is above zero; else opens
   * the editor of the first unnamed one, or marks the amount.
   */
  const validate = (): boolean => {
    const unnamed = products.find((p) => !p.name.trim());
    if (!unnamed) {
      setAmountChecked(true);
      return total >= MIN_AMOUNT;
    }
    setSubmitted(true);
    openModal(productModal(unnamed.id));
    return false;
  };

  return {
    products,
    setProducts,
    submitted,
    hasProducts,
    total,
    amountInvalid: amountChecked && total < MIN_AMOUNT,
    derivedCategoryId: derived,
    derivedCategoryName: derived
      ? categoryLabel(categories.find((c) => c.id === derived)?.name ?? '')
      : MIXED_CATEGORY_LABEL,
    validate,
  };
};
