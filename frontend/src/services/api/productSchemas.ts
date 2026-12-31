import { z } from 'zod'

const productSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
  brand: z.string().nullable(),
  categories: z.array(z.string()),
  image_url: z.string().nullable().optional(),
})

const paginationSchema = z.object({
  page: z.number().int().positive(),
  per_page: z.number().int().min(1).max(100),
  total: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
})

const filterOptionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
  logo_url: z.string().nullable().optional(),
})

export const productListResponseSchema = z.object({
  data: z.array(productSchema),
  pagination: paginationSchema,
})

export const productFiltersResponseSchema = z.object({
  brands: z.array(filterOptionSchema),
  categories: z.array(filterOptionSchema),
})