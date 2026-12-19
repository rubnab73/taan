// SERVER-ONLY MODULE: never import this file from a Client Component.
import { NextResponse } from "next/server";
import { Account, Client } from "node-appwrite";
import {
    APPWRITE_CONFIG,
    assertPublicAppwriteConfig,
    isAdminUserId,
} from "./config";
import { createAdminClient } from "./server";

export type AdminContext = {
    userId: string;
    email: string;
    admin: ReturnType<typeof createAdminClient>;
};

export async function requireAdmin(
    request: Request
): Promise<{ ok: true; ctx: AdminContext } | { ok: false; response: NextResponse }> {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice("Bearer ".length).trim()
        : "";

    if (!token) {
        return {
            ok: false,
            response: NextResponse.json(
                { error: "Authentication required." },
                { status: 401 }
            ),
        };
    }

    try {
        assertPublicAppwriteConfig();

        const jwtClient = new Client()
            .setEndpoint(APPWRITE_CONFIG.endpoint)
            .setProject(APPWRITE_CONFIG.projectId)
            .setJWT(token);

        const user = await new Account(jwtClient).get();

        if (!isAdminUserId(user.$id)) {
            return {
                ok: false,
                response: NextResponse.json(
                    { error: "Admin access required." },
                    { status: 403 }
                ),
            };
        }

        return {
            ok: true,
            ctx: {
                userId: user.$id,
                email: user.email,
                admin: createAdminClient(),
            },
        };
    } catch {
        return {
            ok: false,
            response: NextResponse.json(
                { error: "Invalid or expired session." },
                { status: 401 }
            ),
        };
    }
}