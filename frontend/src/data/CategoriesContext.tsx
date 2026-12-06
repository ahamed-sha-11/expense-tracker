// Loads the user's categories once and shares them with every screen.
// Adding, renaming or deleting a category here updates every picklist straight away.

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../api/client";
import * as api from "../api/endpoints";
import type { Category } from "../api/types";

interface CategoriesValue {
  categories: Category[];
  categoryNames: Map<number, string>;
  loading: boolean;
  error: string | null;
  addCategory: (name: string) => Promise<Category>;
  renameCategory: (id: number, name: string) => Promise<Category>;
  deleteCategory: (id: number) => Promise<void>;
}

const CategoriesContext = createContext<CategoriesValue | null>(null);

// The backend sends categories sorted by name; keep that order after changes
function sortByName(list: Category[]): Category[] {
  const sorted = list.slice();
  sorted.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });
  return sorted;
}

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

  async function addCategory(name: string): Promise<Category> {
    const created = await api.createCategory(name.trim());
    setCategories(function (current) {
      return sortByName([...current, created]);
    });
    return created;
  }

  async function renameCategory(id: number, name: string): Promise<Category> {
    const renamed = await api.renameCategory(id, name.trim());
    setCategories(function (current) {
      const updated = current.map(function (category) {
        if (category.id === id) {
          return renamed;
        }
        return category;
      });
      return sortByName(updated);
    });
    return renamed;
  }

  async function deleteCategory(id: number): Promise<void> {
    const name = categoryNames.get(id) ?? "This category";
    try {
      await api.deleteCategory(id);
    } catch (problem) {
      // The backend's message names the category by id; say it with the name instead
      if (problem instanceof ApiError && problem.status === 409) {
        throw new Error(
          "“" + name + "” still has transactions, so it can't be deleted. Move those transactions to another category first.",
        );
      }
      throw problem;
    }
    setCategories(function (current) {
      return current.filter(function (category) {
        return category.id !== id;
      });
    });
  }

  const value: CategoriesValue = {
    categories: categories,
    categoryNames: categoryNames,
    loading: loading,
    error: error,
    addCategory: addCategory,
    renameCategory: renameCategory,
    deleteCategory: deleteCategory,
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
