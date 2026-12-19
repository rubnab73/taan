"use client";

import { ID, Permission, Query, Role } from "appwrite";
import { getBrowserServices } from "@/lib/appwrite/client";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import type { Like, Playlist, PlaylistTrack } from "@/types/database";

// ---- Likes ----

export async function listUserLikes(userId: string): Promise<Like[]> {
    const { tablesDB } = getBrowserServices();
    const res = await tablesDB.listRows<Like>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.likes,
        queries: [
            Query.equal("userId", userId),
            Query.orderDesc("createdAt"),
            Query.limit(500),
        ],
    });
    return res.rows;
}

export async function likeTrack(userId: string, trackId: string): Promise<Like> {
    const { tablesDB } = getBrowserServices();
    return await tablesDB.createRow<Like>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.likes,
        rowId: ID.unique(),
        data: {
            userId,
            trackId,
            createdAt: new Date().toISOString(),
        },
        permissions: [
            Permission.read(Role.user(userId)),
            Permission.delete(Role.user(userId)),
        ],
    });
}

export async function unlikeTrack(likeId: string): Promise<void> {
    const { tablesDB } = getBrowserServices();
    await tablesDB.deleteRow({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.likes,
        rowId: likeId,
    });
}

// ---- Playlists ----

export async function listUserPlaylists(userId: string): Promise<Playlist[]> {
    const { tablesDB } = getBrowserServices();
    const res = await tablesDB.listRows<Playlist>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        queries: [
            Query.equal("userId", userId),
            Query.orderDesc("updatedAt"),
            Query.limit(100),
        ],
    });
    return res.rows;
}

export async function getPlaylist(playlistId: string): Promise<Playlist> {
    const { tablesDB } = getBrowserServices();
    return await tablesDB.getRow<Playlist>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        rowId: playlistId,
    });
}

export async function createPlaylist(input: {
    userId: string;
    name: string;
    description?: string;
}): Promise<Playlist> {
    const { tablesDB } = getBrowserServices();
    const now = new Date().toISOString();

    return await tablesDB.createRow<Playlist>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        rowId: ID.unique(),
        data: {
            userId: input.userId,
            name: input.name.trim(),
            description: input.description?.trim() || undefined,
            isPublic: false,
            createdAt: now,
            updatedAt: now,
        },
        permissions: [
            Permission.read(Role.user(input.userId)),
            Permission.update(Role.user(input.userId)),
            Permission.delete(Role.user(input.userId)),
        ],
    });
}

export async function updatePlaylist(input: {
    id: string;
    name: string;
    description?: string;
}): Promise<Playlist> {
    const { tablesDB } = getBrowserServices();
    return await tablesDB.updateRow<Playlist>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        rowId: input.id,
        data: {
            name: input.name.trim(),
            description: input.description?.trim() ?? "",
            updatedAt: new Date().toISOString(),
        },
    });
}

export async function deletePlaylist(playlistId: string): Promise<void> {
    const { tablesDB } = getBrowserServices();
    const entries = await listPlaylistTracks(playlistId);
    await Promise.all(
        entries.map((entry) =>
            tablesDB.deleteRow({
                databaseId: APPWRITE_CONFIG.databaseId,
                tableId: TABLES.playlistTracks,
                rowId: entry.$id,
            })
        )
    );
    await tablesDB.deleteRow({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        rowId: playlistId,
    });
}

// ---- Playlist Tracks ----

export async function listPlaylistTracks(
    playlistId: string
): Promise<PlaylistTrack[]> {
    const { tablesDB } = getBrowserServices();
    const res = await tablesDB.listRows<PlaylistTrack>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlistTracks,
        queries: [
            Query.equal("playlistId", playlistId),
            Query.orderAsc("position"),
            Query.limit(500),
        ],
    });
    return res.rows;
}

export async function addTrackToPlaylist(input: {
    userId: string;
    playlistId: string;
    trackId: string;
    position: number;
}): Promise<PlaylistTrack> {
    const { tablesDB } = getBrowserServices();
    const entry = await tablesDB.createRow<PlaylistTrack>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlistTracks,
        rowId: ID.unique(),
        data: {
            playlistId: input.playlistId,
            trackId: input.trackId,
            position: input.position,
            addedAt: new Date().toISOString(),
        },
        permissions: [
            Permission.read(Role.user(input.userId)),
            Permission.update(Role.user(input.userId)),
            Permission.delete(Role.user(input.userId)),
        ],
    });

    await tablesDB.updateRow({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlists,
        rowId: input.playlistId,
        data: { updatedAt: new Date().toISOString() },
    });

    return entry;
}

export async function removeTrackFromPlaylist(
    playlistTrackId: string
): Promise<void> {
    const { tablesDB } = getBrowserServices();
    await tablesDB.deleteRow({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.playlistTracks,
        rowId: playlistTrackId,
    });
}

export async function swapPlaylistTrackPositions(
    first: PlaylistTrack,
    second: PlaylistTrack
): Promise<void> {
    const { tablesDB } = getBrowserServices();
    await Promise.all([
        tablesDB.updateRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.playlistTracks,
            rowId: first.$id,
            data: { position: second.position },
        }),
        tablesDB.updateRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.playlistTracks,
            rowId: second.$id,
            data: { position: first.position },
        }),
    ]);
}