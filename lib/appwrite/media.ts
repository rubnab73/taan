import { APPWRITE_CONFIG } from "./config";

function buildStorageViewUrl(bucketId: string, fileId: string): string {
    const endpoint = APPWRITE_CONFIG.endpoint.replace(/\/+$/, "");
    const params = new URLSearchParams({ project: APPWRITE_CONFIG.projectId });
    return `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?${params.toString()}`;
}

export function getAudioUrl(fileId: string): string {
    return buildStorageViewUrl(APPWRITE_CONFIG.audioBucketId, fileId);
}

export function getArtworkUrl(fileId?: string | null): string | undefined {
    if (!fileId) return undefined;
    return buildStorageViewUrl(APPWRITE_CONFIG.artworkBucketId, fileId);
}