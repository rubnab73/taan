import type { Models } from "appwrite";

export type TrackStatus = "draft" | "published";

export type Profile = Models.Document & {
    userId: string;
    displayName: string;
    avatarFileId?: string;
    createdAt: string;
};

export type Artist = Models.Document & {
    name: string;
    bio?: string;
    imageFileId?: string;
    createdAt: string;
};

export type Album = Models.Document & {
    title: string;
    artistId: string;
    coverFileId?: string;
    releaseDate?: string;
    createdAt: string;
};

export type Track = Models.Document & {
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

export type Playlist = Models.Document & {
    userId: string;
    name: string;
    description?: string;
    coverFileId?: string;
    isPublic: boolean;
    createdAt: string;
    updatedAt: string;
};

export type PlaylistTrack = Models.Document & {
    playlistId: string;
    trackId: string;
    position: number;
    addedAt: string;
};

export type Like = Models.Document & {
    userId: string;
    trackId: string;
    createdAt: string;
};

export type ListeningHistory = Models.Document & {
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