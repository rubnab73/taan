// SERVER-ONLY MODULE: never import this file from a Client Component.
import { Account, Client, Databases, Storage } from "node-appwrite";
import { APPWRITE_CONFIG, assertPublicAppwriteConfig } from "./config";

export function createSessionClient(sessionSecret: string) {
    assertPublicAppwriteConfig();

    const client = new Client()
        .setEndpoint(APPWRITE_CONFIG.endpoint)
        .setProject(APPWRITE_CONFIG.projectId)
        .setSession(sessionSecret);

    return {
        client,
        account: new Account(client),
        databases: new Databases(client),
        storage: new Storage(client),
    };
}

export function createAdminClient() {
    assertPublicAppwriteConfig();

    const apiKey = process.env.APPWRITE_API_KEY;
    if (!apiKey) {
        throw new Error(
            "Missing APPWRITE_API_KEY. Set it in .env.local for server-side admin operations."
        );
    }

    const client = new Client()
        .setEndpoint(APPWRITE_CONFIG.endpoint)
        .setProject(APPWRITE_CONFIG.projectId)
        .setKey(apiKey);

    return {
        client,
        account: new Account(client),
        databases: new Databases(client),
        storage: new Storage(client),
    };
}