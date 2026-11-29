import { z } from "zod";
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  USER_ROLES,
} from "./constants";

export const createReportSchema = z.object({
  location: z
    .string()
    .trim()
    .min(3, "Please provide a specific location (at least 3 characters).")
    .max(240, "Location must be 240 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the infrastructure issue in at least 10 characters.")
    .max(2000, "Description must be 2,000 characters or fewer."),
  image_url: z.string().url().optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
});

export const updateReportSchema = z
  .object({
    location: z.string().trim().min(3).max(240).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
  })
  .refine(
    (data) => data.location !== undefined || data.description !== undefined,
    { message: "Provide a location or description to update." }
  );

export const reviewReportSchema = z.object({
  decision: z.enum(["accepted", "declined"]).default("accepted"),
  verified_category: z.enum(ISSUE_CATEGORIES).optional(),
  verified_priority: z.enum(PRIORITY_LEVELS).optional(),
  assigned_to: z.string().uuid().optional(),
  notes: z.string().trim().max(800).optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
});

export const createAssignmentSchema = z.object({
  report_id: z.string().uuid("Invalid report ID."),
  assigned_to: z.string().uuid("Invalid maintenance personnel ID."),
});

export const updateAssignmentStatusSchema = z.object({
  status: z.enum(["In Progress", "Resolved"]),
  completion_notes: z.string().trim().max(1500).optional(),
  completion_image_url: z.string().url().optional().nullable(),
});

export const aiClassifyRequestSchema = z.object({
  location: z.string().trim().min(3).max(240),
  description: z.string().trim().min(10).max(2000),
});

export const aiClassifyResponseSchema = z.object({
  category: z.enum(ISSUE_CATEGORIES),
  priority: z.enum(PRIORITY_LEVELS),
  reason: z.string().trim().min(5).max(500),
});

export const updateUserRoleSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(USER_ROLES),
});
