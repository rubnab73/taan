"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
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
import { Eye, EyeOff, Play, Trash2 } from "lucide-react";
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
    updateTrackRequest,
    uploadTrackRequest,
    verifyAdminAccess,
} from "@/services/admin-service";
import { fetchCatalogBundle } from "@/services/catalog-service";
import { usePlayerStore } from "@/stores/player-store";
import type { Track, TrackStatus } from "@/types/database";

type Feedback = { type: "success" | "error"; text: string } | null;

function firstFile(value: File | File[] | null): File | null {
    if (!value) return null;
    return Array.isArray(value) ? value[0] ?? null : value;
}

export function AdminDashboard() {
    const { user, isLoading: authLoading } = useAuth();
    const queryClient = useQueryClient();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
    const [activeTab, setActiveTab] = useState("tracks");
    const [feedback, setFeedback] = useState<Feedback>(null);

    // Artist form state
    const [artistName, setArtistName] = useState("");
    const [artistBio, setArtistBio] = useState("");
    const [artistImage, setArtistImage] = useState<File | null>(null);
    const [savingArtist, setSavingArtist] = useState(false);

    // Album form state
    const [albumTitle, setAlbumTitle] = useState("");
    const [albumArtistId, setAlbumArtistId] = useState("");
    const [albumReleaseDate, setAlbumReleaseDate] = useState("");
    const [albumCover, setAlbumCover] = useState<File | null>(null);
    const [savingAlbum, setSavingAlbum] = useState(false);

    // Track form state
    const [trackTitle, setTrackTitle] = useState("");
    const [trackArtistId, setTrackArtistId] = useState("");
    const [trackAlbumId, setTrackAlbumId] = useState<string | null>(null);
    const [trackGenre, setTrackGenre] = useState("");
    const [trackStatus, setTrackStatus] = useState<TrackStatus>("published");
    const [trackAudio, setTrackAudio] = useState<File | null>(null);
    const [trackArtwork, setTrackArtwork] = useState<File | null>(null);
    const [trackDuration, setTrackDuration] = useState(0);
    const [savingTrack, setSavingTrack] = useState(false);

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

    const invalidateCatalog = async () => {
        await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    };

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

    const handleToggleTrackStatus = async (track: Track) => {
        setFeedback(null);
        try {
            const nextStatus: TrackStatus =
                track.status === "published" ? "draft" : "published";
            await updateTrackRequest({
                id: track.$id,
                title: track.title,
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
                                        value={trackDuration ? `${trackDuration} (${formatDuration(trackDuration)})` : "Auto-detected"}
                                    />
                                </HStack>

                                <FileInput
                                    label="Track artwork (optional)"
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
                                        isDisabled={artists.length === 0 || !trackAudio || !trackArtistId}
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
                                    const playable = playableTracks.find((t) => t.id === track.$id);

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
                                        description={artistMap?.get(album.artistId)?.name ?? "Unknown artist"}
                                        startContent={
                                            <Avatar
                                                src={getArtworkUrl(album.coverFileId)}
                                                name={album.title}
                                                shape="rounded"
                                                size="sm"
                                            />
                                        }
                                        endContent={
                                            <IconButton
                                                icon={<Trash2 size={16} />}
                                                label={`Delete ${album.title}`}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDeleteAlbum(album.$id, album.title)}
                                            />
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
                                            <IconButton
                                                icon={<Trash2 size={16} />}
                                                label={`Delete ${artist.name}`}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDeleteArtist(artist.$id, artist.name)}
                                            />
                                        }
                                    />
                                ))}
                            </List>
                        )}
                    </VStack>
                </VStack>
            )}
        </VStack>
    );
}