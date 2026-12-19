import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/appwrite/admin-guard";

export async function GET(request: Request) {
    const result = await requireAdmin(request);
    if (!result.ok) return result.response;

    return NextResponse.json({
        isAdmin: true,
        userId: result.ctx.userId,
        email: result.ctx.email,
    });
}