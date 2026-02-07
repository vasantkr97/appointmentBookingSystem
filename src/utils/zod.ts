import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(["client", "freelancer"]).optional().default("client"),
  bio: z.string().optional(),
  skills: z.array(z.string()).optional(),
  hourlyRate: z.number().positive().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export const createServiceSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  pricingType: z.enum(["fixed", "hourly"]),
  price: z.number().positive(),
  deliveryDays: z.number().int().positive()
});

export const createProjectSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  budgetMin: z.number().positive(),
  budgetMax: z.number().positive(),
  deadline: z.string(),
  requiredSkills: z.array(z.string()).optional().default([])
});

export const submitProposalForProjectSchema = z.object({
  coverLetter: z.string(),
  proposedPrice: z.number(),
  estimatedDuration: z.number()
});

