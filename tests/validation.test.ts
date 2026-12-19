import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { artistSchema, trackMetadataSchema } from "@/lib/validations/catalog";

describe("auth validations", () => {
    it("accepts valid login credentials", () => {
        expect(
            loginSchema.safeParse({ email: "user@example.com", password: "password123" })
                .success
        ).toBe(true);
    });

    it("rejects short password on register", () => {
        const result = registerSchema.safeParse({
            displayName: "Nabil",
            email: "nabil@example.com",
            password: "123",
        });
        expect(result.success).toBe(false);
    });
});

describe("catalog validations", () => {
    it("rejects empty artist name", () => {
        expect(artistSchema.safeParse({ name: "   " }).success).toBe(false);
    });

    it("coerces string durationSeconds into integer", () => {
        const result = trackMetadataSchema.safeParse({
            title: "Midnight",
            artistId: "artist_1",
            durationSeconds: "215",
            status: "published",
        });
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.durationSeconds).toBe(215);
        }
    });
});