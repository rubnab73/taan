"use client";

import { getBrowserServices } from "@/lib/appwrite/client";
import type { TrackStatus } from "@/types/database";

async function getAuthHeaders(): Promise<Record<string, string>> {
    const { account } = getBrowserServices();
    const { jwt } = await account.createJWT();
    return { Authorization: `Bearer ${jwt}` };
}

async function parseResponse<T>(res: Response): Promise<T> {
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(
            typeof payload?.error === "string"
                ? payload.error
                : `Request failed (${res.status}).`
        );
    }
    return payload as T;
}

export async function verifyAdminAccess(): Promise<boolean> {
    try {
        const headers = await getAuthHeaders();
        const res = await fetch("/api/admin/me", { headers });
        return res.ok;
    } catch {
        return false;
    }
}

export async function createArtistRequest(input: {
    name: string;
    bio?: string;
    image?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("name", input.name);
    if (input.bio) formData.append("bio", input.bio);
    if (input.image) formData.append("image", input.image);

    const res = await fetch("/api/admin/artists", {
        method: "POST",
        headers,
        body: formData,
    });
    return parseResponse(res);
}

export async function deleteArtistRequest(id: string) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/admin/artists?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
    });
    return parseResponse(res);
}

export async function createAlbumRequest(input: {
    title: string;
    artistId: string;
    releaseDate?: string;
    cover?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("title", input.title);
    formData.append("artistId", input.artistId);
    if (input.releaseDate) formData.append("releaseDate", input.releaseDate);
    if (input.cover) formData.append("cover", input.cover);

    const res = await fetch("/api/admin/albums", {
        method: "POST",
        headers,
        body: formData,
    });
    return parseResponse(res);
}

export async function deleteAlbumRequest(id: string) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/admin/albums?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
    });
    return parseResponse(res);
}

export async function uploadTrackRequest(input: {
    title: string;
    artistId: string;
    albumId?: string;
    durationSeconds: number;
    genre?: string;
    status: TrackStatus;
    audio: File;
    artwork?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("title", input.title);
    formData.append("artistId", input.artistId);
    if (input.albumId) formData.append("albumId", input.albumId);
    formData.append("durationSeconds", String(Math.round(input.durationSeconds)));
    if (input.genre) formData.append("genre", input.genre);
    formData.append("status", input.status);
    formData.append("audio", input.audio);
    if (input.artwork) formData.append("artwork", input.artwork);

    const res = await fetch("/api/admin/tracks", {
        method: "POST",
        headers,
        body: formData,
    });
    return parseResponse(res);
}


export async function deleteTrackRequest(id: string) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/admin/tracks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
    });
    return parseResponse(res);
}

export function readAudioFileDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
        const objectUrl = URL.createObjectURL(file);
        const audio = new Audio();
        audio.preload = "metadata";

        const cleanup = () => {
            URL.revokeObjectURL(objectUrl);
            audio.remove();
        };

        audio.onloadedmetadata = () => {
            const secs = Number.isFinite(audio.duration)
                ? Math.max(1, Math.round(audio.duration))
                : 0;
            cleanup();
            resolve(secs);
        };

        audio.onerror = () => {
            cleanup();
            resolve(0);
        };

        audio.src = objectUrl;
    });
}


export async function updateArtistRequest(input: {
    id: string;
    name: string;
    bio?: string;
    image?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("id", input.id);
    formData.append("name", input.name);
    if (input.bio) formData.append("bio", input.bio);
    if (input.image) formData.append("image", input.image);

    const res = await fetch("/api/admin/artists", {
        method: "PATCH",
        headers,
        body: formData,
    });
    return parseResponse(res);
}

export async function updateAlbumRequest(input: {
    id: string;
    title: string;
    artistId: string;
    releaseDate?: string;
    cover?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("id", input.id);
    formData.append("title", input.title);
    formData.append("artistId", input.artistId);
    if (input.releaseDate) formData.append("releaseDate", input.releaseDate);
    if (input.cover) formData.append("cover", input.cover);

    const res = await fetch("/api/admin/albums", {
        method: "PATCH",
        headers,
        body: formData,
    });
    return parseResponse(res);
}

export async function updateTrackRequest(input: {
    id: string;
    title: string;
    artistId: string;
    albumId?: string;
    genre?: string;
    status: TrackStatus;
    artwork?: File | null;
}) {
    const headers = await getAuthHeaders();
    const formData = new FormData();
    formData.append("id", input.id);
    formData.append("title", input.title);
    formData.append("artistId", input.artistId);
    if (input.albumId) formData.append("albumId", input.albumId);
    if (input.genre) formData.append("genre", input.genre);
    formData.append("status", input.status);
    if (input.artwork) formData.append("artwork", input.artwork);

    const res = await fetch("/api/admin/tracks", {
        method: "PATCH",
        headers,
        body: formData,
    });
    return parseResponse(res);
}