import { z } from "zod";

import type { CategoryDeleteImpact } from "../utils/deleteImpact";

import { 
  categorySchema, 
  createCategorySchema, 
  monthEstimateRowSchema,
  monthEstimateSchema,
  monthEstimatesSchema,
  updateCategorySchema,
  type Category,
  type CreateCategoryInput,
  type MonthEstimateInput,
  type MonthEstimateRow,
  type UpdateCategoryInput,
  type CategoriesResponse
} from "../types";
import { api } from "./client";

export function getCategories(): Promise<CategoriesResponse> {
  return api.get("/categories");
}

export function createCategory(data: CreateCategoryInput): Promise<Category> {
  return api.post("/categories", data, createCategorySchema, categorySchema);
}

export function updateCategory(id: number, data: UpdateCategoryInput): Promise<Category> {
  return api.put(`/categories/${id}`, data, updateCategorySchema, categorySchema);
}

export function getMonthEstimates(month: string): Promise<MonthEstimateRow[]> {
  return api.get(`/categories/estimates/${month}`, monthEstimatesSchema);
}

export function setMonthEstimate(id: number, data: MonthEstimateInput): Promise<MonthEstimateRow> {
  return api.put(`/categories/${id}/estimate`, data, monthEstimateSchema, monthEstimateRowSchema);
}

export function deleteCategory(id: number): Promise<void> {
  return api.delete(`/categories/${id}`);
}

export function restoreCategory(id: number): Promise<void> {
  return api.post(`/categories/${id}/restore`, {});
}

const categoryDeleteImpactSchema = z.object({
  expenses: z.number(),
  recurring: z.number(),
});

export function getCategoryDeleteImpact(id: number): Promise<CategoryDeleteImpact> {
  return api.get(`/categories/${id}/impact`, categoryDeleteImpactSchema);
}
