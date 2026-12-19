import type { Models } from "appwrite";

export type TrackStatus = "draft" | "published";

export type Profile = Models.Row & {
    userId: string;
    displayName: string;
    avatarFileId?: string;
    createdAt: string;
};

export type Artist = Models.Row & {
    name: string;
    bio?: string;
    imageFileId?: string;
    createdAt: string;
};

export type Album = Models.Row & {
    title: string;
    artistId: string;
    coverFileId?: string;
    releaseDate?: string;
    createdAt: string;
};

export type Track = Models.Row & {
    title: string;
    artistId: string;
    albumId?: string;
    audioFileId: string;
    artworkFileId?: string;
    durationSeconds: number;
    genre?: string;
    status: TrackStatus;
    createdAt: string;
};

export type Playlist = Models.Row & {
    userId: string;
    name: string;
    description?: string;
    coverFileId?: string;
    isPublic: boolean;
    createdAt: string;
    updatedAt: string;
};

export type PlaylistTrack = Models.Row & {
    playlistId: string;
    trackId: string;
    position: number;
    addedAt: string;
};

export type Like = Models.Row & {
    userId: string;
    trackId: string;
    createdAt: string;
};

export type ListeningHistory = Models.Row & {
    userId: string;
    trackId: string;
    playedAt: string;
};

// Lightweight display shape for the global music player & track rows
export type PlayableTrack = {
    id: string;
    title: string;
    artistId: string;
    artistName: string;
    albumId?: string;
    albumTitle?: string;
    audioUrl: string;
    artworkUrl?: string;
    durationSeconds: number;
    genre?: string;
};