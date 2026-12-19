import { z } from "zod";

export const loginSchema = z.object({
    email: z.email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(2, "Display name must be at least 2 characters")
        .max(100, "Display name must be under 100 characters"),
    email: z.email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const profileSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(2, "Display name must be at least 2 characters")
        .max(100, "Display name must be under 100 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;