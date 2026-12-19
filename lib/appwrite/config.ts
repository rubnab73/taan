export const APPWRITE_CONFIG = {
    endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "",
    projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "",
    databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? "taan",
    audioBucketId: process.env.NEXT_PUBLIC_APPWRITE_AUDIO_BUCKET_ID ?? "audio",
    artworkBucketId:
        process.env.NEXT_PUBLIC_APPWRITE_ARTWORK_BUCKET_ID ?? "artwork",
} as const;

export const COLLECTIONS = {
    profiles: "profiles",
    artists: "artists",
    albums: "albums",
    tracks: "tracks",
    playlists: "playlists",
    playlistTracks: "playlist_tracks",
    likes: "likes",
    listeningHistory: "listening_history",
} as const;

export function assertPublicAppwriteConfig() {
    if (!APPWRITE_CONFIG.endpoint || !APPWRITE_CONFIG.projectId) {
        throw new Error(
            "Missing Appwrite public env vars. Set NEXT_PUBLIC_APPWRITE_ENDPOINT and NEXT_PUBLIC_APPWRITE_PROJECT_ID in .env.local."
        );
    }
}

export function getAdminUserIds(): string[] {
    const raw = process.env.TAAN_ADMIN_USER_IDS ?? "";
    return raw
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
}

export function isAdminUserId(userId: string): boolean {
    return getAdminUserIds().includes(userId);
}