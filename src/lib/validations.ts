import { isValidBanner } from "@/lib/banners";
import { z } from "zod";

export const SignupSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[a-zA-Z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});

const tag = z.string().trim().min(1).max(30);

export const WatchLogCreateSchema = z.object({
  tmdbId: z.number().int().optional().nullable(),
  mediaType: z.enum(["movie", "tv"]).default("movie"),
  title: z.string().trim().min(1, "Title is required").max(500),
  posterUrl: z.url({ protocol: /^https$/ }).optional().nullable(),
  genres: z.array(z.string().max(50)).max(10).default([]),
  rating: z.number().min(0.5).max(5).multipleOf(0.5).optional().nullable(),
  emotions: z.array(tag).max(20).default([]),
  platform: z.string().max(50).optional().nullable(),
  reviewText: z.string().max(5000).optional().nullable(),
  watchStatus: z.enum(["WATCHED", "TO_WATCH"]).default("WATCHED"),
  rewatch: z.boolean().default(false),
  watchedAt: z.iso.datetime().optional().nullable(),
});

// No defaults on update, so fields that were left out stay unchanged.
export const WatchLogUpdateSchema = z.object({
  tmdbId: z.number().int().optional().nullable(),
  mediaType: z.enum(["movie", "tv"]).optional(),
  title: z.string().trim().min(1).max(500).optional(),
  posterUrl: z.url({ protocol: /^https$/ }).optional().nullable(),
  genres: z.array(z.string().max(50)).max(10).optional(),
  rating: z.number().min(0.5).max(5).multipleOf(0.5).optional().nullable(),
  emotions: z.array(tag).max(20).optional(),
  platform: z.string().max(50).optional().nullable(),
  reviewText: z.string().max(5000).optional().nullable(),
  watchStatus: z.enum(["WATCHED", "TO_WATCH"]).optional(),
  rewatch: z.boolean().optional(),
  watchedAt: z.iso.datetime().optional().nullable(),
});

export const ProfileUpdateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters")
    .optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters")
    .regex(/^[a-z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
    .optional()
    .nullable(),
  image: z.url({ protocol: /^https$/ }).optional().nullable(),
  coverImage: z
    .string()
    .refine(isValidBanner, "Choose a banner or upload an image")
    .optional()
    .nullable(),
});

export const PreferencesSchema = z.object({
  region: z
    .string()
    .regex(/^[A-Z]{2}$/, "Choose a region")
    .optional()
    .nullable(),
  customTags: z.array(tag).max(50).optional(),
});

export const CollectionCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  description: z.string().trim().max(500).optional().nullable(),
  isPublic: z.boolean().default(true),
});

export const CollectionUpdateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  isPublic: z.boolean().optional(),
});

export const CollectionItemSchema = z.object({
  watchLogId: z.cuid("Invalid log ID"),
  order: z.number().int().min(1).optional().nullable(),
});

export const CollectionItemRemoveSchema = z.object({
  watchLogId: z.cuid("Invalid log ID"),
});

export type Preferences = z.infer<typeof PreferencesSchema>;
