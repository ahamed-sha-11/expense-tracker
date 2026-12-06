// Loads the user's categories once and shares them with every screen.

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import * as api from "../api/endpoints";
import type { Category } from "../api/types";

interface CategoriesValue {
  categories: Category[];
  categoryNames: Map<number, string>;
  loading: boolean;
  error: string | null;
}

const CategoriesContext = createContext<CategoriesValue | null>(null);

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(function () {
    api
      .getCategories()
      .then(function (loaded) {
        setCategories(loaded);
        setLoading(false);
      })
      .catch(function (problem: Error) {
        setError(problem.message);
        setLoading(false);
      });
  }, []);

  const categoryNames = new Map<number, string>();
  for (const category of categories) {
    categoryNames.set(category.id, category.name);
  }

  const value: CategoriesValue = {
    categories: categories,
    categoryNames: categoryNames,
    loading: loading,
    error: error,
  };

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>;
}

export function useCategories(): CategoriesValue {
  const value = useContext(CategoriesContext);
  if (value === null) {
    throw new Error("useCategories must be used inside CategoriesProvider");
  }
  return value;
}
