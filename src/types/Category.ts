import { z } from "zod";

const nullableAmount = z.preprocess(
  (val) => (val === "" || val === undefined ? null : val),
  z.coerce.number().nullable().optional()
);

const categorySchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  estimatedAmount: z.coerce.number().nullable().optional(),
  deletedAt: z.coerce.date().nullable().optional(),
  createdAt: z.coerce.date().optional(),
});

const categoriesResponseSchema = z.object({
  categories: z.array(categorySchema),
  total: z.number(),
});

export type CategoriesResponse = z.infer<typeof categoriesResponseSchema>;

export const createCategorySchema = categorySchema
  .omit({ id: true, deletedAt: true, createdAt: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    estimatedAmount: nullableAmount,
  });
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = categorySchema
  .omit({ id: true, deletedAt: true, createdAt: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    estimatedAmount: nullableAmount,
  });
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const monthEstimateSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  amount: nullableAmount,
});
export type MonthEstimateInput = z.infer<typeof monthEstimateSchema>;

export const monthEstimateRowSchema = z.object({
  categoryId: z.number(),
  month: z.string(),
  amount: z.number().nullable(),
});
export type MonthEstimateRow = z.infer<typeof monthEstimateRowSchema>;

export const monthEstimatesSchema = z.array(monthEstimateRowSchema);

export type Category = z.infer<typeof categorySchema>;

export { categorySchema };
