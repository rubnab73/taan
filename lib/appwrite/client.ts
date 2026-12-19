"use client";

import { Account, Client, Storage, TablesDB } from "appwrite";
import { APPWRITE_CONFIG, assertPublicAppwriteConfig } from "./config";

let cachedClient: Client | null = null;

export function getBrowserClient(): Client {
    if (cachedClient) return cachedClient;

    assertPublicAppwriteConfig();

    cachedClient = new Client()
        .setEndpoint(APPWRITE_CONFIG.endpoint)
        .setProject(APPWRITE_CONFIG.projectId);

    return cachedClient;
}

export function getBrowserServices() {
    const client = getBrowserClient();

    return {
        client,
        account: new Account(client),
        tablesDB: new TablesDB(client),
        storage: new Storage(client),
    };
}