"use client";

import { Query } from "appwrite";
import { getBrowserServices } from "@/lib/appwrite/client";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import { getAudioUrl, getArtworkUrl } from "@/lib/appwrite/media";
import type { Album, Artist, PlayableTrack, Track } from "@/types/database";

export type CatalogBundle = {
    artists: Artist[];
    albums: Album[];
    tracks: Track[];
    artistMap: Map<string, Artist>;
    albumMap: Map<string, Album>;
    playableTracks: PlayableTrack[];
};

export async function listArtists(limit = 100): Promise<Artist[]> {
    const { tablesDB } = getBrowserServices();
    const res = await tablesDB.listRows<Artist>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.artists,
        queries: [Query.orderDesc("createdAt"), Query.limit(limit)],
    });
    return res.rows;
}

export async function listAlbums(limit = 100): Promise<Album[]> {
    const { tablesDB } = getBrowserServices();
    const res = await tablesDB.listRows<Album>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.albums,
        queries: [Query.orderDesc("createdAt"), Query.limit(limit)],
    });
    return res.rows;
}

export async function listTracks(options?: {
    onlyPublished?: boolean;
    limit?: number;
}): Promise<Track[]> {
    const { tablesDB } = getBrowserServices();
    const queries = [
        Query.orderDesc("createdAt"),
        Query.limit(options?.limit ?? 100),
    ];
    if (options?.onlyPublished) {
        queries.push(Query.equal("status", "published"));
    }
    const res = await tablesDB.listRows<Track>({
        databaseId: APPWRITE_CONFIG.databaseId,
        tableId: TABLES.tracks,
        queries,
    });
    return res.rows;
}

export function mapTracksToPlayable(
    tracks: Track[],
    artistMap: Map<string, Artist>,
    albumMap: Map<string, Album>
): PlayableTrack[] {
    return tracks.map((track) => {
        const artist = artistMap.get(track.artistId);
        const album = track.albumId ? albumMap.get(track.albumId) : undefined;
        const artworkId = track.artworkFileId || album?.coverFileId || artist?.imageFileId;

        return {
            id: track.$id,
            title: track.title,
            artistId: track.artistId,
            artistName: artist?.name ?? "Unknown artist",
            albumId: track.albumId,
            albumTitle: album?.title,
            audioUrl: getAudioUrl(track.audioFileId),
            artworkUrl: getArtworkUrl(artworkId),
            durationSeconds: track.durationSeconds,
            genre: track.genre,
        };
    });
}

export async function fetchCatalogBundle(options?: {
    onlyPublished?: boolean;
}): Promise<CatalogBundle> {
    const [artists, albums, tracks] = await Promise.all([
        listArtists(),
        listAlbums(),
        listTracks({ onlyPublished: options?.onlyPublished }),
    ]);

    const artistMap = new Map(artists.map((a) => [a.$id, a]));
    const albumMap = new Map(albums.map((a) => [a.$id, a]));
    const playableTracks = mapTracksToPlayable(tracks, artistMap, albumMap);

    return { artists, albums, tracks, artistMap, albumMap, playableTracks };
}