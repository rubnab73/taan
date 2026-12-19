"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Eye, EyeOff, Pencil, Play, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getArtworkUrl } from "@/lib/appwrite/media";
import { formatDuration } from "@/lib/utils/format";
import {
    createAlbumRequest,
    createArtistRequest,
    deleteAlbumRequest,
    deleteArtistRequest,
    deleteTrackRequest,
    readAudioFileDuration,
    updateAlbumRequest,
    updateArtistRequest,
    updateTrackRequest,
    uploadTrackRequest,
    verifyAdminAccess,
} from "@/services/admin-service";
import { fetchCatalogBundle } from "@/services/catalog-service";
import { usePlayerStore } from "@/stores/player-store";
import type { Album, Artist, Track, TrackStatus } from "@/types/database";

type Feedback = { type: "success" | "error"; text: string } | null;

function firstFile(value: File | File[] | null): File | null {
    if (!value) return null;
    return Array.isArray(value) ? value[0] ?? null : value;
}

function toDateInput(iso?: string): string {
    if (!iso) return "";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toISOString().slice(0, 10);
}

export function AdminDashboard() {
    const { user, isLoading: authLoading } = useAuth();
    const queryClient = useQueryClient();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
    const [activeTab, setActiveTab] = useState("tracks");
    const [feedback, setFeedback] = useState<Feedback>(null);

    // Create Artist state
    const [artistName, setArtistName] = useState("");
    const [artistBio, setArtistBio] = useState("");
    const [artistImage, setArtistImage] = useState<File | null>(null);
    const [savingArtist, setSavingArtist] = useState(false);

    // Create Album state
    const [albumTitle, setAlbumTitle] = useState("");
    const [albumArtistId, setAlbumArtistId] = useState("");
    const [albumReleaseDate, setAlbumReleaseDate] = useState("");
    const [albumCover, setAlbumCover] = useState<File | null>(null);
    const [savingAlbum, setSavingAlbum] = useState(false);

    // Create Track state
    const [trackTitle, setTrackTitle] = useState("");
    const [trackArtistId, setTrackArtistId] = useState("");
    const [trackAlbumId, setTrackAlbumId] = useState<string | null>(null);
    const [trackGenre, setTrackGenre] = useState("");
    const [trackStatus, setTrackStatus] = useState<TrackStatus>("published");
    const [trackAudio, setTrackAudio] = useState<File | null>(null);
    const [trackArtwork, setTrackArtwork] = useState<File | null>(null);
    const [trackDuration, setTrackDuration] = useState(0);
    const [savingTrack, setSavingTrack] = useState(false);

    // Edit Track dialog state
    const [editingTrack, setEditingTrack] = useState<Track | null>(null);
    const [editTrackTitle, setEditTrackTitle] = useState("");
    const [editTrackArtistId, setEditTrackArtistId] = useState("");
    const [editTrackAlbumId, setEditTrackAlbumId] = useState<string | null>(null);
    const [editTrackGenre, setEditTrackGenre] = useState("");
    const [editTrackStatus, setEditTrackStatus] = useState<TrackStatus>("published");
    const [editTrackArtwork, setEditTrackArtwork] = useState<File | null>(null);
    const [savingEditTrack, setSavingEditTrack] = useState(false);

    // Edit Album dialog state
    const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
    const [editAlbumTitle, setEditAlbumTitle] = useState("");
    const [editAlbumArtistId, setEditAlbumArtistId] = useState("");
    const [editAlbumReleaseDate, setEditAlbumReleaseDate] = useState("");
    const [editAlbumCover, setEditAlbumCover] = useState<File | null>(null);
    const [savingEditAlbum, setSavingEditAlbum] = useState(false);

    // Edit Artist dialog state
    const [editingArtist, setEditingArtist] = useState<Artist | null>(null);
    const [editArtistName, setEditArtistName] = useState("");
    const [editArtistBio, setEditArtistBio] = useState("");
    const [editArtistImage, setEditArtistImage] = useState<File | null>(null);
    const [savingEditArtist, setSavingEditArtist] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function checkAdmin() {
            if (authLoading) return;
            if (!user) {
                if (!cancelled) setIsAdmin(false);
                return;
            }
            const allowed = await verifyAdminAccess();
            if (!cancelled) setIsAdmin(allowed);
        }

        void checkAdmin();
        return () => {
            cancelled = true;
        };
    }, [user, authLoading]);

    const catalogQuery = useQuery({
        queryKey: ["catalog", "admin"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: false }),
        enabled: isAdmin === true,
    });

    const artists = useMemo(
        () => catalogQuery.data?.artists ?? [],
        [catalogQuery.data?.artists]
    );
    const albums = useMemo(
        () => catalogQuery.data?.albums ?? [],
        [catalogQuery.data?.albums]
    );
    const tracks = catalogQuery.data?.tracks ?? [];
    const artistMap = catalogQuery.data?.artistMap;
    const albumMap = catalogQuery.data?.albumMap;
    const playableTracks = catalogQuery.data?.playableTracks ?? [];

    const artistOptions = useMemo(
        () => artists.map((a) => ({ value: a.$id, label: a.name })),
        [artists]
    );

    const albumOptionsForTrack = useMemo(() => {
        const filtered = trackArtistId
            ? albums.filter((a) => a.artistId === trackArtistId)
            : albums;
        return filtered.map((a) => ({ value: a.$id, label: a.title }));
    }, [albums, trackArtistId]);

    const editAlbumOptionsForTrack = useMemo(() => {
        const filtered = editTrackArtistId
            ? albums.filter((a) => a.artistId === editTrackArtistId)
            : albums;
        return filtered.map((a) => ({ value: a.$id, label: a.title }));
    }, [albums, editTrackArtistId]);

    const invalidateCatalog = async () => {
        await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    };

    // ---- Open Edit Dialogs ----

    const openEditTrack = (track: Track) => {
        setEditingTrack(track);
        setEditTrackTitle(track.title);
        setEditTrackArtistId(track.artistId);
        setEditTrackAlbumId(track.albumId ?? null);
        setEditTrackGenre(track.genre ?? "");
        setEditTrackStatus(track.status);
        setEditTrackArtwork(null);
    };

    const openEditAlbum = (album: Album) => {
        setEditingAlbum(album);
        setEditAlbumTitle(album.title);
        setEditAlbumArtistId(album.artistId);
        setEditAlbumReleaseDate(toDateInput(album.releaseDate));
        setEditAlbumCover(null);
    };

    const openEditArtist = (artist: Artist) => {
        setEditingArtist(artist);
        setEditArtistName(artist.name);
        setEditArtistBio(artist.bio ?? "");
        setEditArtistImage(null);
    };

    // ---- Handlers ----

    const handleAudioChange = async (files: File | File[] | null) => {
        const file = firstFile(files);
        setTrackAudio(file);
        if (!file) {
            setTrackDuration(0);
            return;
        }
        if (!trackTitle.trim()) {
            const cleaned = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
            setTrackTitle(cleaned);
        }
        const seconds = await readAudioFileDuration(file);
        setTrackDuration(seconds);
    };

    const handleCreateArtist = async (e: FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        setSavingArtist(true);
        try {
            await createArtistRequest({
                name: artistName,
                bio: artistBio || undefined,
                image: artistImage,
            });
            setArtistName("");
            setArtistBio("");
            setArtistImage(null);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Artist created." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to create artist.",
            });
        } finally {
            setSavingArtist(false);
        }
    };

    const handleSaveEditArtist = async (e: FormEvent) => {
        e.preventDefault();
        if (!editingArtist) return;
        setFeedback(null);
        setSavingEditArtist(true);
        try {
            await updateArtistRequest({
                id: editingArtist.$id,
                name: editArtistName,
                bio: editArtistBio,
                image: editArtistImage,
            });
            setEditingArtist(null);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Artist updated." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to update artist.",
            });
        } finally {
            setSavingEditArtist(false);
        }
    };

    const handleCreateAlbum = async (e: FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        setSavingAlbum(true);
        try {
            await createAlbumRequest({
                title: albumTitle,
                artistId: albumArtistId,
                releaseDate: albumReleaseDate || undefined,
                cover: albumCover,
            });
            setAlbumTitle("");
            setAlbumArtistId("");
            setAlbumReleaseDate("");
            setAlbumCover(null);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Album created." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to create album.",
            });
        } finally {
            setSavingAlbum(false);
        }
    };

    const handleSaveEditAlbum = async (e: FormEvent) => {
        e.preventDefault();
        if (!editingAlbum) return;
        setFeedback(null);
        setSavingEditAlbum(true);
        try {
            await updateAlbumRequest({
                id: editingAlbum.$id,
                title: editAlbumTitle,
                artistId: editAlbumArtistId,
                releaseDate: editAlbumReleaseDate || undefined,
                cover: editAlbumCover,
            });
            setEditingAlbum(null);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Album updated." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to update album.",
            });
        } finally {
            setSavingEditAlbum(false);
        }
    };

    const handleUploadTrack = async (e: FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        if (!trackAudio) {
            setFeedback({ type: "error", text: "Select an audio file first." });
            return;
        }
        setSavingTrack(true);
        try {
            await uploadTrackRequest({
                title: trackTitle,
                artistId: trackArtistId,
                albumId: trackAlbumId || undefined,
                durationSeconds: trackDuration || 1,
                genre: trackGenre || undefined,
                status: trackStatus,
                audio: trackAudio,
                artwork: trackArtwork,
            });
            setTrackTitle("");
            setTrackAlbumId(null);
            setTrackGenre("");
            setTrackAudio(null);
            setTrackArtwork(null);
            setTrackDuration(0);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Track uploaded." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to upload track.",
            });
        } finally {
            setSavingTrack(false);
        }
    };

    const handleSaveEditTrack = async (e: FormEvent) => {
        e.preventDefault();
        if (!editingTrack) return;
        setFeedback(null);
        setSavingEditTrack(true);
        try {
            await updateTrackRequest({
                id: editingTrack.$id,
                title: editTrackTitle,
                artistId: editTrackArtistId,
                albumId: editTrackAlbumId || undefined,
                genre: editTrackGenre || undefined,
                status: editTrackStatus,
                artwork: editTrackArtwork,
            });
            setEditingTrack(null);
            await invalidateCatalog();
            setFeedback({ type: "success", text: "Track updated." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to update track.",
            });
        } finally {
            setSavingEditTrack(false);
        }
    };

    const handleToggleTrackStatus = async (track: Track) => {
        setFeedback(null);
        try {
            const nextStatus: TrackStatus =
                track.status === "published" ? "draft" : "published";
            await updateTrackRequest({
                id: track.$id,
                title: track.title,
                artistId: track.artistId,
                albumId: track.albumId,
                genre: track.genre,
                status: nextStatus,
            });
            await invalidateCatalog();
            setFeedback({
                type: "success",
                text: `"${track.title}" is now ${nextStatus}.`,
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to update track.",
            });
        }
    };

    const handleDeleteTrack = async (track: Track) => {
        setFeedback(null);
        try {
            await deleteTrackRequest(track.$id);
            await invalidateCatalog();
            setFeedback({ type: "success", text: `Deleted "${track.title}".` });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to delete track.",
            });
        }
    };

    const handleDeleteAlbum = async (id: string, title: string) => {
        setFeedback(null);
        try {
            await deleteAlbumRequest(id);
            await invalidateCatalog();
            setFeedback({ type: "success", text: `Deleted album "${title}".` });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to delete album.",
            });
        }
    };

    const handleDeleteArtist = async (id: string, name: string) => {
        setFeedback(null);
        try {
            await deleteArtistRequest(id);
            await invalidateCatalog();
            setFeedback({ type: "success", text: `Deleted artist "${name}".` });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to delete artist.",
            });
        }
    };

    if (authLoading || isAdmin === null) {
        return (
            <VStack gap={4} maxWidth={960}>
                <Heading level={1}>Admin Dashboard</Heading>
                <Text color="secondary">Verifying access...</Text>
            </VStack>
        );
    }

    if (!user) {
        return (
            <VStack gap={6} maxWidth={640}>
                <Heading level={1}>Admin Dashboard</Heading>
                <Banner
                    status="warning"
                    title="Sign in required"
                    description="Sign in with an administrator account to manage Taan's catalog."
                />
                <HStack>
                    <Button as={NextLink} href="/login" label="Sign in" variant="primary" />
                </HStack>
            </VStack>
        );
    }

    if (!isAdmin) {
        return (
            <VStack gap={6} maxWidth={640}>
                <Heading level={1}>Admin Dashboard</Heading>
                <Banner
                    status="error"
                    title="Access denied"
                    description="Your account is not listed in TAAN_ADMIN_USER_IDS. Add your Appwrite user ID to .env.local and restart the dev server."
                />
            </VStack>
        );
    }

    return (
        <VStack gap={6} maxWidth={960}>
            <VStack gap={1}>
                <Heading level={1}>Admin Dashboard</Heading>
                <Text color="secondary">
                    Upload tracks and manage Taan&apos;s artists and albums.
                </Text>
            </VStack>

            {feedback && (
                <Banner
                    status={feedback.type}
                    title={feedback.type === "success" ? "Done" : "Action failed"}
                    description={feedback.text}
                    isDismissable
                    onDismiss={() => setFeedback(null)}
                />
            )}

            <TabList value={activeTab} onChange={setActiveTab} hasDivider>
                <Tab value="tracks" label={`Tracks (${tracks.length})`} />
                <Tab value="albums" label={`Albums (${albums.length})`} />
                <Tab value="artists" label={`Artists (${artists.length})`} />
            </TabList>

            {activeTab === "tracks" && (
                <VStack gap={6} width="100%">
                    <Card padding={6}>
                        <form onSubmit={handleUploadTrack}>
                            <VStack gap={4} width="100%">
                                <Heading level={3}>Upload track</Heading>

                                {artists.length === 0 && (
                                    <Banner
                                        status="info"
                                        title="Create an artist first"
                                        description="Switch to the Artists tab to add your first artist before uploading a track."
                                    />
                                )}

                                <FileInput
                                    label="Audio file (MP3, M4A, WAV, OGG, FLAC)"
                                    accept=".mp3,.m4a,.wav,.ogg,.flac,audio/*"
                                    mode="dropzone"
                                    isRequired
                                    value={trackAudio}
                                    onChange={handleAudioChange}
                                />

                                <TextInput
                                    label="Track title"
                                    placeholder="Enter track title"
                                    isRequired
                                    value={trackTitle}
                                    onChange={setTrackTitle}
                                />

                                <Selector
                                    label="Artist"
                                    placeholder="Select an artist"
                                    isRequired
                                    options={artistOptions}
                                    value={trackArtistId}
                                    onChange={(value) => {
                                        setTrackArtistId(value ?? "");
                                        setTrackAlbumId(null);
                                    }}
                                />

                                <Selector
                                    label="Album"
                                    placeholder="Optional album"
                                    isOptional
                                    hasClear
                                    options={albumOptionsForTrack}
                                    value={trackAlbumId}
                                    onChange={setTrackAlbumId}
                                    isDisabled={!trackArtistId}
                                />

                                <HStack gap={4} wrap="wrap" width="100%">
                                    <TextInput
                                        label="Genre"
                                        placeholder="e.g. Indie, Lo-fi, Pop"
                                        isOptional
                                        value={trackGenre}
                                        onChange={setTrackGenre}
                                    />
                                    <Selector
                                        label="Status"
                                        options={[
                                            { value: "published", label: "Published" },
                                            { value: "draft", label: "Draft" },
                                        ]}
                                        value={trackStatus}
                                        onChange={(v) =>
                                            setTrackStatus(v === "draft" ? "draft" : "published")
                                        }
                                    />
                                    <TextInput
                                        label="Duration (seconds)"
                                        type="text"
                                        isReadOnly
                                        value={
                                            trackDuration
                                                ? `${trackDuration} (${formatDuration(trackDuration)})`
                                                : "Auto-detected"
                                        }
                                    />
                                </HStack>

                                <FileInput
                                    label="Track artwork (optional — auto-extracted if embedded)"
                                    accept=".jpg,.jpeg,.png,.webp,image/*"
                                    isOptional
                                    value={trackArtwork}
                                    onChange={(files) => setTrackArtwork(firstFile(files))}
                                />

                                <HStack>
                                    <Button
                                        type="submit"
                                        label="Upload track"
                                        variant="primary"
                                        isLoading={savingTrack}
                                        isDisabled={
                                            artists.length === 0 || !trackAudio || !trackArtistId
                                        }
                                    />
                                </HStack>
                            </VStack>
                        </form>
                    </Card>

                    <VStack gap={3} width="100%">
                        <Heading level={3}>All tracks</Heading>
                        {tracks.length === 0 ? (
                            <Text color="secondary">No tracks uploaded yet.</Text>
                        ) : (
                            <List hasDividers>
                                {tracks.map((track) => {
                                    const artistName =
                                        artistMap?.get(track.artistId)?.name ?? "Unknown artist";
                                    const albumTitle = track.albumId
                                        ? albumMap?.get(track.albumId)?.title
                                        : undefined;
                                    const playable = playableTracks.find(
                                        (t) => t.id === track.$id
                                    );

                                    return (
                                        <ListItem
                                            key={track.$id}
                                            label={track.title}
                                            description={`${artistName}${albumTitle ? ` · ${albumTitle}` : ""} · ${formatDuration(track.durationSeconds)} · ${track.status}`}
                                            startContent={
                                                <Avatar
                                                    src={playable?.artworkUrl}
                                                    name={track.title}
                                                    shape="rounded"
                                                    size="sm"
                                                />
                                            }
                                            endContent={
                                                <HStack gap={1} vAlign="center">
                                                    <IconButton
                                                        icon={<Play size={16} />}
                                                        label={`Play ${track.title}`}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            if (playable) playTrack(playable, playableTracks);
                                                        }}
                                                    />
                                                    <IconButton
                                                        icon={<Pencil size={16} />}
                                                        label={`Edit ${track.title}`}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEditTrack(track)}
                                                    />
                                                    <IconButton
                                                        icon={
                                                            track.status === "published" ? (
                                                                <Eye size={16} />
                                                            ) : (
                                                                <EyeOff size={16} />
                                                            )
                                                        }
                                                        label={
                                                            track.status === "published"
                                                                ? "Set as draft"
                                                                : "Publish track"
                                                        }
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleToggleTrackStatus(track)}
                                                    />
                                                    <IconButton
                                                        icon={<Trash2 size={16} />}
                                                        label={`Delete ${track.title}`}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeleteTrack(track)}
                                                    />
                                                </HStack>
                                            }
                                        />
                                    );
                                })}
                            </List>
                        )}
                    </VStack>
                </VStack>
            )}

            {activeTab === "albums" && (
                <VStack gap={6} width="100%">
                    <Card padding={6}>
                        <form onSubmit={handleCreateAlbum}>
                            <VStack gap={4} width="100%">
                                <Heading level={3}>Create album</Heading>
                                <TextInput
                                    label="Album title"
                                    placeholder="Enter album title"
                                    isRequired
                                    value={albumTitle}
                                    onChange={setAlbumTitle}
                                />
                                <Selector
                                    label="Artist"
                                    placeholder="Select an artist"
                                    isRequired
                                    options={artistOptions}
                                    value={albumArtistId}
                                    onChange={(v) => setAlbumArtistId(v ?? "")}
                                />
                                <TextInput
                                    label="Release date (optional, YYYY-MM-DD)"
                                    placeholder="2026-12-19"
                                    isOptional
                                    value={albumReleaseDate}
                                    onChange={setAlbumReleaseDate}
                                />
                                <FileInput
                                    label="Cover artwork (optional)"
                                    accept=".jpg,.jpeg,.png,.webp,image/*"
                                    isOptional
                                    value={albumCover}
                                    onChange={(files) => setAlbumCover(firstFile(files))}
                                />
                                <HStack>
                                    <Button
                                        type="submit"
                                        label="Create album"
                                        variant="primary"
                                        isLoading={savingAlbum}
                                        isDisabled={!albumTitle.trim() || !albumArtistId}
                                    />
                                </HStack>
                            </VStack>
                        </form>
                    </Card>

                    <VStack gap={3} width="100%">
                        <Heading level={3}>All albums</Heading>
                        {albums.length === 0 ? (
                            <Text color="secondary">No albums created yet.</Text>
                        ) : (
                            <List hasDividers>
                                {albums.map((album) => (
                                    <ListItem
                                        key={album.$id}
                                        label={album.title}
                                        description={
                                            artistMap?.get(album.artistId)?.name ?? "Unknown artist"
                                        }
                                        startContent={
                                            <Avatar
                                                src={getArtworkUrl(album.coverFileId)}
                                                name={album.title}
                                                shape="rounded"
                                                size="sm"
                                            />
                                        }
                                        endContent={
                                            <HStack gap={1} vAlign="center">
                                                <IconButton
                                                    icon={<Pencil size={16} />}
                                                    label={`Edit ${album.title}`}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => openEditAlbum(album)}
                                                />
                                                <IconButton
                                                    icon={<Trash2 size={16} />}
                                                    label={`Delete ${album.title}`}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleDeleteAlbum(album.$id, album.title)
                                                    }
                                                />
                                            </HStack>
                                        }
                                    />
                                ))}
                            </List>
                        )}
                    </VStack>
                </VStack>
            )}

            {activeTab === "artists" && (
                <VStack gap={6} width="100%">
                    <Card padding={6}>
                        <form onSubmit={handleCreateArtist}>
                            <VStack gap={4} width="100%">
                                <Heading level={3}>Create artist</Heading>
                                <TextInput
                                    label="Artist name"
                                    placeholder="Enter artist name"
                                    isRequired
                                    value={artistName}
                                    onChange={setArtistName}
                                />
                                <TextArea
                                    label="Bio"
                                    placeholder="Short bio about the artist"
                                    isOptional
                                    rows={3}
                                    value={artistBio}
                                    onChange={setArtistBio}
                                />
                                <FileInput
                                    label="Artist image (optional)"
                                    accept=".jpg,.jpeg,.png,.webp,image/*"
                                    isOptional
                                    value={artistImage}
                                    onChange={(files) => setArtistImage(firstFile(files))}
                                />
                                <HStack>
                                    <Button
                                        type="submit"
                                        label="Create artist"
                                        variant="primary"
                                        isLoading={savingArtist}
                                        isDisabled={!artistName.trim()}
                                    />
                                </HStack>
                            </VStack>
                        </form>
                    </Card>

                    <VStack gap={3} width="100%">
                        <Heading level={3}>All artists</Heading>
                        {artists.length === 0 ? (
                            <Text color="secondary">No artists created yet.</Text>
                        ) : (
                            <List hasDividers>
                                {artists.map((artist) => (
                                    <ListItem
                                        key={artist.$id}
                                        label={artist.name}
                                        description={artist.bio || "No bio"}
                                        startContent={
                                            <Avatar
                                                src={getArtworkUrl(artist.imageFileId)}
                                                name={artist.name}
                                                shape="circle"
                                                size="sm"
                                            />
                                        }
                                        endContent={
                                            <HStack gap={1} vAlign="center">
                                                <IconButton
                                                    icon={<Pencil size={16} />}
                                                    label={`Edit ${artist.name}`}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => openEditArtist(artist)}
                                                />
                                                <IconButton
                                                    icon={<Trash2 size={16} />}
                                                    label={`Delete ${artist.name}`}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleDeleteArtist(artist.$id, artist.name)
                                                    }
                                                />
                                            </HStack>
                                        }
                                    />
                                ))}
                            </List>
                        )}
                    </VStack>
                </VStack>
            )}

            {/* Edit Track Dialog */}
            <Dialog
                isOpen={Boolean(editingTrack)}
                onOpenChange={(open) => {
                    if (!open) setEditingTrack(null);
                }}
                purpose="form"
                width={520}
                padding={6}
            >
                <VStack gap={4} width="100%">
                    <DialogHeader
                        title="Edit track"
                        subtitle={editingTrack?.title}
                        hasDivider
                        onOpenChange={(open) => {
                            if (!open) setEditingTrack(null);
                        }}
                    />
                    <form onSubmit={handleSaveEditTrack}>
                        <VStack gap={4} width="100%">
                            <TextInput
                                label="Track title"
                                isRequired
                                value={editTrackTitle}
                                onChange={setEditTrackTitle}
                            />
                            <Selector
                                label="Artist"
                                isRequired
                                options={artistOptions}
                                value={editTrackArtistId}
                                onChange={(v) => {
                                    setEditTrackArtistId(v ?? "");
                                    setEditTrackAlbumId(null);
                                }}
                            />
                            <Selector
                                label="Album"
                                placeholder="No album"
                                isOptional
                                hasClear
                                options={editAlbumOptionsForTrack}
                                value={editTrackAlbumId}
                                onChange={setEditTrackAlbumId}
                            />
                            <HStack gap={4} wrap="wrap" width="100%">
                                <TextInput
                                    label="Genre"
                                    isOptional
                                    value={editTrackGenre}
                                    onChange={setEditTrackGenre}
                                />
                                <Selector
                                    label="Status"
                                    options={[
                                        { value: "published", label: "Published" },
                                        { value: "draft", label: "Draft" },
                                    ]}
                                    value={editTrackStatus}
                                    onChange={(v) =>
                                        setEditTrackStatus(v === "draft" ? "draft" : "published")
                                    }
                                />
                            </HStack>
                            <FileInput
                                label="Replace artwork (optional)"
                                accept=".jpg,.jpeg,.png,.webp,image/*"
                                isOptional
                                value={editTrackArtwork}
                                onChange={(files) => setEditTrackArtwork(firstFile(files))}
                            />
                            <HStack gap={3} hAlign="end" width="100%">
                                <Button
                                    type="button"
                                    label="Cancel"
                                    variant="secondary"
                                    onClick={() => setEditingTrack(null)}
                                />
                                <Button
                                    type="submit"
                                    label="Save changes"
                                    variant="primary"
                                    isLoading={savingEditTrack}
                                    isDisabled={!editTrackTitle.trim() || !editTrackArtistId}
                                />
                            </HStack>
                        </VStack>
                    </form>
                </VStack>
            </Dialog>

            {/* Edit Album Dialog */}
            <Dialog
                isOpen={Boolean(editingAlbum)}
                onOpenChange={(open) => {
                    if (!open) setEditingAlbum(null);
                }}
                purpose="form"
                width={520}
                padding={6}
            >
                <VStack gap={4} width="100%">
                    <DialogHeader
                        title="Edit album"
                        subtitle={editingAlbum?.title}
                        hasDivider
                        onOpenChange={(open) => {
                            if (!open) setEditingAlbum(null);
                        }}
                    />
                    <form onSubmit={handleSaveEditAlbum}>
                        <VStack gap={4} width="100%">
                            <TextInput
                                label="Album title"
                                isRequired
                                value={editAlbumTitle}
                                onChange={setEditAlbumTitle}
                            />
                            <Selector
                                label="Artist"
                                isRequired
                                options={artistOptions}
                                value={editAlbumArtistId}
                                onChange={(v) => setEditAlbumArtistId(v ?? "")}
                            />
                            <TextInput
                                label="Release date (YYYY-MM-DD)"
                                placeholder="2026-12-19"
                                isOptional
                                value={editAlbumReleaseDate}
                                onChange={setEditAlbumReleaseDate}
                            />
                            <FileInput
                                label="Replace cover artwork (optional)"
                                accept=".jpg,.jpeg,.png,.webp,image/*"
                                isOptional
                                value={editAlbumCover}
                                onChange={(files) => setEditAlbumCover(firstFile(files))}
                            />
                            <HStack gap={3} hAlign="end" width="100%">
                                <Button
                                    type="button"
                                    label="Cancel"
                                    variant="secondary"
                                    onClick={() => setEditingAlbum(null)}
                                />
                                <Button
                                    type="submit"
                                    label="Save changes"
                                    variant="primary"
                                    isLoading={savingEditAlbum}
                                    isDisabled={!editAlbumTitle.trim() || !editAlbumArtistId}
                                />
                            </HStack>
                        </VStack>
                    </form>
                </VStack>
            </Dialog>

            {/* Edit Artist Dialog */}
            <Dialog
                isOpen={Boolean(editingArtist)}
                onOpenChange={(open) => {
                    if (!open) setEditingArtist(null);
                }}
                purpose="form"
                width={520}
                padding={6}
            >
                <VStack gap={4} width="100%">
                    <DialogHeader
                        title="Edit artist"
                        subtitle={editingArtist?.name}
                        hasDivider
                        onOpenChange={(open) => {
                            if (!open) setEditingArtist(null);
                        }}
                    />
                    <form onSubmit={handleSaveEditArtist}>
                        <VStack gap={4} width="100%">
                            <TextInput
                                label="Artist name"
                                isRequired
                                value={editArtistName}
                                onChange={setEditArtistName}
                            />
                            <TextArea
                                label="Bio"
                                isOptional
                                rows={3}
                                value={editArtistBio}
                                onChange={setEditArtistBio}
                            />
                            <FileInput
                                label="Replace artist image (optional)"
                                accept=".jpg,.jpeg,.png,.webp,image/*"
                                isOptional
                                value={editArtistImage}
                                onChange={(files) => setEditArtistImage(firstFile(files))}
                            />
                            <HStack gap={3} hAlign="end" width="100%">
                                <Button
                                    type="button"
                                    label="Cancel"
                                    variant="secondary"
                                    onClick={() => setEditingArtist(null)}
                                />
                                <Button
                                    type="submit"
                                    label="Save changes"
                                    variant="primary"
                                    isLoading={savingEditArtist}
                                    isDisabled={!editArtistName.trim()}
                                />
                            </HStack>
                        </VStack>
                    </form>
                </VStack>
            </Dialog>
        </VStack>
    );
}