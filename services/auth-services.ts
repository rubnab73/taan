"use client";

import {
    AppwriteException,
    ID,
    Permission,
    Query,
    Role,
    type Models,
} from "appwrite";
import { getBrowserServices } from "@/lib/appwrite/client";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import type { LoginInput, RegisterInput } from "@/lib/validations/auth";
import type { Profile } from "@/types/database";

export type AuthUser = Models.User<Models.Preferences>;

export function getAuthErrorMessage(error: unknown): string {
    if (error instanceof AppwriteException) {
        if (error.code === 401) return "Invalid email or password.";
        if (error.code === 409) return "An account with this email already exists.";
        if (error.code === 429) return "Too many attempts. Please wait a moment.";
        return error.message || "Authentication failed. Please try again.";
    }
    if (error instanceof Error) return error.message;
    return "Something went wrong. Please try again.";
}

export async function getCurrentUser(): Promise<AuthUser | null> {
    try {
        const { account } = getBrowserServices();
        return await account.get();
    } catch (error) {
        if (error instanceof AppwriteException && error.code === 401) {
            return null;
        }
        return null;
    }
}

export async function getOrCreateProfile(user: AuthUser): Promise<Profile> {
    const { tablesDB } = getBrowserServices();

    const existing = await tablesDB.listRows<Profile>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.profiles,
        queries: [Query.equal("userId", user.$id), Query.limit(1)],
    });

    if (existing.rows.length > 0) {
        return existing.rows[0];
    }

    return await tablesDB.createRow<Profile>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.profiles,
        rowId: ID.unique(),
        data: {
            userId: user.$id,
            displayName: user.name || user.email.split("@")[0],
            createdAt: new Date().toISOString(),
        },
        permissions: [
            Permission.read(Role.any()),
            Permission.update(Role.user(user.$id)),
            Permission.delete(Role.user(user.$id)),
        ],
    });
}

export async function registerUser(
    input: RegisterInput
): Promise<{ user: AuthUser; profile: Profile }> {
    const { account } = getBrowserServices();

    await account.create({
        userId: ID.unique(),
        email: input.email,
        password: input.password,
        name: input.displayName,
    });

    await account.createEmailPasswordSession({
        email: input.email,
        password: input.password,
    });

    const user = await account.get();
    const profile = await getOrCreateProfile(user);

    return { user, profile };
}

export async function loginUser(
    input: LoginInput
): Promise<{ user: AuthUser; profile: Profile }> {
    const { account } = getBrowserServices();

    await account.createEmailPasswordSession({
        email: input.email,
        password: input.password,
    });

    const user = await account.get();
    const profile = await getOrCreateProfile(user);

    return { user, profile };
}

export async function logoutUser(): Promise<void> {
    const { account } = getBrowserServices();
    await account.deleteSession({ sessionId: "current" });
}

export async function updateDisplayName(
    profileId: string,
    displayName: string
): Promise<Profile> {
    const { account, tablesDB } = getBrowserServices();

    await account.updateName({ name: displayName });

    return await tablesDB.updateRow<Profile>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.profiles,
        rowId: profileId,
        data: { displayName },
    });
}