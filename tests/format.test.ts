import { describe, expect, it } from "vitest";
import { formatDuration } from "@/lib/utils/format";

describe("formatDuration", () => {
    it("formats seconds and minutes with zero-padding", () => {
        expect(formatDuration(0)).toBe("0:00");
        expect(formatDuration(5)).toBe("0:05");
        expect(formatDuration(65)).toBe("1:05");
        expect(formatDuration(195)).toBe("3:15");
    });

    it("handles invalid or negative durations safely", () => {
        expect(formatDuration(-10)).toBe("0:00");
        expect(formatDuration(Number.NaN)).toBe("0:00");
        expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("0:00");
    });
});