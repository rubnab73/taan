import { z } from "zod";

export const ALLOWED_AUDIO_TYPES = [
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/x-m4a",
    "audio/wav",
    "audio/x-wav",
    "audio/ogg",
    "audio/flac",
] as const;

export const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
] as const;

export const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const artistSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Artist name is required")
        .max(120, "Artist name must be under 120 characters"),
    bio: z
        .string()
        .trim()
        .max(2000, "Bio must be under 2000 characters")
        .optional(),
});

export const albumSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Album title is required")
        .max(160, "Album title must be under 160 characters"),
    artistId: z.string().trim().min(1, "Select an artist"),
    releaseDate: z.string().trim().optional(),
});

export const trackMetadataSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Track title is required")
        .max(160, "Track title must be under 160 characters"),
    artistId: z.string().trim().min(1, "Select an artist"),
    albumId: z.string().trim().optional(),
    durationSeconds: z.coerce
        .number()
        .int()
        .min(1, "Duration must be at least 1 second")
        .max(86400, "Duration is too long"),
    genre: z.string().trim().max(60, "Genre must be under 60 characters").optional(),
    status: z.enum(["draft", "published"]).default("published"),
});

export const artistUpdateSchema = z.object({
    id: z.string().trim().min(1),
    name: z
        .string()
        .trim()
        .min(1, "Artist name is required")
        .max(120, "Artist name must be under 120 characters"),
    bio: z
        .string()
        .trim()
        .max(2000, "Bio must be under 2000 characters")
        .optional(),
});

export const albumUpdateSchema = z.object({
    id: z.string().trim().min(1),
    title: z
        .string()
        .trim()
        .min(1, "Album title is required")
        .max(160, "Album title must be under 160 characters"),
    artistId: z.string().trim().min(1, "Select an artist"),
    releaseDate: z.string().trim().optional(),
});

export const trackUpdateSchema = z.object({
    id: z.string().trim().min(1),
    title: z.string().trim().min(1, "Track title is required").max(160),
    artistId: z.string().trim().min(1, "Select an artist"),
    albumId: z.string().trim().optional(),
    genre: z.string().trim().max(60).optional(),
    status: z.enum(["draft", "published"]),
});

export function validateAudioFile(file: File): string | null {
    if (file.size === 0) return "Audio file is empty.";
    if (file.size > MAX_AUDIO_SIZE_BYTES) {
        return "Audio file must be 25 MB or smaller.";
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const validExts = ["mp3", "m4a", "wav", "ogg", "flac"];
    if (!validExts.includes(ext)) {
        return "Supported audio formats: MP3, M4A, WAV, OGG, FLAC.";
    }
    return null;
}

export function validateImageFile(file: File): string | null {
    if (file.size === 0) return "Image file is empty.";
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return "Image file must be 5 MB or smaller.";
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
        return "Supported image formats: JPG, PNG, WebP.";
    }
    return null;
}