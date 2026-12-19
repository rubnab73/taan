"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import {
    ArrowDown,
    ArrowUp,
    ListMusic,
    Play,
    Plus,
    Trash2,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { formatDuration } from "@/lib/utils/format";
import { fetchCatalogBundle } from "@/services/catalog-service";
import {
    addTrackToPlaylist,
    deletePlaylist,
    getPlaylist,
    listPlaylistTracks,
    removeTrackFromPlaylist,
    swapPlaylistTrackPositions,
    updatePlaylist,
} from "@/services/library-service";
import { usePlayerStore } from "@/stores/player-store";

export default function PlaylistDetailPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const [draftName, setDraftName] = useState<string | null>(null);
    const [draftDescription, setDraftDescription] = useState<string | null>(null);
    const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const playlistQuery = useQuery({
        queryKey: ["playlist", id],
        queryFn: () => getPlaylist(id),
        enabled: Boolean(user && id),
    });

    const entriesQuery = useQuery({
        queryKey: ["playlist-tracks", id],
        queryFn: () => listPlaylistTracks(id),
        enabled: Boolean(user && id),
    });

    const catalogQuery = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
        enabled: Boolean(user),
    });

    const playlist = playlistQuery.data;


    if (!user) {
        return (
            <VStack gap={4} maxWidth={640}>
                <Heading level={1}>Playlist</Heading>
                <Text color="secondary">Sign in to view and manage your playlists.</Text>
                <HStack>
                    <Button as={NextLink} href="/login" label="Sign in" variant="primary" />
                </HStack>
            </VStack>
        );
    }

    if (playlistQuery.isLoading) {
        return <Text color="secondary">Loading playlist...</Text>;
    }

    if (!playlist || playlistQuery.isError) {
        return (
            <VStack gap={4}>
                <Heading level={1}>Playlist not found</Heading>
                <Button as={NextLink} href="/library" label="Back to Library" variant="secondary" />
            </VStack>
        );
    }

    const editName = draftName ?? playlist.name;
    const editDescription = draftDescription ?? playlist.description ?? "";

    const entries = entriesQuery.data ?? [];
    const allPlayable = catalogQuery.data?.playableTracks ?? [];
    const playableMap = new Map(allPlayable.map((t) => [t.id, t]));

    const orderedPlayable = entries
        .map((entry) => ({ entry, track: playableMap.get(entry.trackId) }))
        .filter(
            (item): item is { entry: (typeof entries)[number]; track: NonNullable<typeof item.track> } =>
                Boolean(item.track)
        );

    const existingIds = new Set(entries.map((e) => e.trackId));
    const addableOptions = allPlayable
        .filter((t) => !existingIds.has(t.id))
        .map((t) => ({ value: t.id, label: `${t.title} — ${t.artistName}` }));

    const refreshPlaylist = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["playlist", id] }),
            queryClient.invalidateQueries({ queryKey: ["playlist-tracks", id] }),
            queryClient.invalidateQueries({ queryKey: ["playlists", user.$id] }),
        ]);
    };

    const handleSaveDetails = async (e: FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        setIsSaving(true);
        try {
            await updatePlaylist({
                id: playlist.$id,
                name: editName,
                description: editDescription,
            });
            await refreshPlaylist();
            setDraftName(null);
            setDraftDescription(null);
            setFeedback({ type: "success", text: "Playlist updated." });
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to update playlist.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleAddTrack = async () => {
        if (!selectedTrackId) return;
        setFeedback(null);
        try {
            const nextPos =
                entries.length > 0 ? Math.max(...entries.map((e) => e.position)) + 1 : 0;
            await addTrackToPlaylist({
                userId: user.$id,
                playlistId: playlist.$id,
                trackId: selectedTrackId,
                position: nextPos,
            });
            setSelectedTrackId(null);
            await refreshPlaylist();
        } catch (err) {
            setFeedback({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to add track.",
            });
        }
    };

    const handleRemoveTrack = async (entryId: string) => {
        await removeTrackFromPlaylist(entryId);
        await refreshPlaylist();
    };

    const handleMove = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= orderedPlayable.length) return;
        await swapPlaylistTrackPositions(
            orderedPlayable[index].entry,
            orderedPlayable[targetIndex].entry
        );
        await refreshPlaylist();
    };

    const handleDeletePlaylist = async () => {
        await deletePlaylist(playlist.$id);
        await queryClient.invalidateQueries({ queryKey: ["playlists", user.$id] });
        router.push("/library");
    };

    return (
        <VStack gap={8} maxWidth={1120}>
            <HStack gap={6} vAlign="end" wrap="wrap">
                <VStack
                    hAlign="center"
                    vAlign="center"
                    className="h-40 w-40 rounded-lg bg-muted text-secondary"
                >
                    <ListMusic size={52} />
                </VStack>
                <VStack gap={2}>
                    <Text color="secondary" size="xsm" weight="semibold">
                        PLAYLIST
                    </Text>
                    <Heading level={1}>{playlist.name}</Heading>
                    {playlist.description && (
                        <Text color="secondary">{playlist.description}</Text>
                    )}
                    <HStack gap={3}>
                        {orderedPlayable.length > 0 && (
                            <Button
                                label="Play playlist"
                                variant="primary"
                                icon={<Play size={16} />}
                                onClick={() =>
                                    playTrack(
                                        orderedPlayable[0].track,
                                        orderedPlayable.map((i) => i.track)
                                    )
                                }
                            />
                        )}
                        <Button
                            label="Delete playlist"
                            variant="secondary"
                            icon={<Trash2 size={16} />}
                            onClick={handleDeletePlaylist}
                        />
                    </HStack>
                </VStack>
            </HStack>

            {feedback && (
                <Banner
                    status={feedback.type}
                    title={feedback.type === "success" ? "Saved" : "Error"}
                    description={feedback.text}
                    isDismissable
                    onDismiss={() => setFeedback(null)}
                />
            )}

            <Card padding={5} maxWidth={640}>
                <VStack gap={4} width="100%">
                    <Heading level={3}>Add tracks</Heading>
                    <HStack gap={3} vAlign="end" wrap="wrap" width="100%">
                        <Selector
                            label="Choose a track"
                            isLabelHidden
                            hasClear
                            hasSearch
                            placeholder="Select a track to add..."
                            options={addableOptions}
                            value={selectedTrackId}
                            onChange={setSelectedTrackId}
                            width={320}
                        />
                        <Button
                            label="Add"
                            variant="primary"
                            icon={<Plus size={16} />}
                            isDisabled={!selectedTrackId}
                            onClick={handleAddTrack}
                        />
                    </HStack>
                </VStack>
            </Card>

            <VStack gap={3} width="100%">
                <Heading level={2}>Tracks ({orderedPlayable.length})</Heading>
                {orderedPlayable.length === 0 ? (
                    <Text color="secondary">
                        This playlist is empty. Pick a track above to add it!
                    </Text>
                ) : (
                    <List hasDividers>
                        {orderedPlayable.map(({ entry, track }, index) => (
                            <ListItem
                                key={entry.$id}
                                label={track.title}
                                description={`${track.artistName} · ${formatDuration(track.durationSeconds)}`}
                                startContent={
                                    <Avatar
                                        src={track.artworkUrl}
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
                                            onClick={() =>
                                                playTrack(
                                                    track,
                                                    orderedPlayable.map((i) => i.track)
                                                )
                                            }
                                        />
                                        <IconButton
                                            icon={<ArrowUp size={16} />}
                                            label={`Move ${track.title} up`}
                                            variant="ghost"
                                            size="sm"
                                            isDisabled={index === 0}
                                            onClick={() => handleMove(index, -1)}
                                        />
                                        <IconButton
                                            icon={<ArrowDown size={16} />}
                                            label={`Move ${track.title} down`}
                                            variant="ghost"
                                            size="sm"
                                            isDisabled={index === orderedPlayable.length - 1}
                                            onClick={() => handleMove(index, 1)}
                                        />
                                        <IconButton
                                            icon={<Trash2 size={16} />}
                                            label={`Remove ${track.title}`}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleRemoveTrack(entry.$id)}
                                        />
                                    </HStack>
                                }
                            />
                        ))}
                    </List>
                )}
            </VStack>

            <Card padding={5} maxWidth={640}>
                <form onSubmit={handleSaveDetails}>
                    <VStack gap={4} width="100%">
                        <Heading level={3}>Edit playlist details</Heading>
                        <TextInput
                            label="Playlist name"
                            isRequired
                            value={editName}
                            onChange={setDraftName}
                        />
                        <TextArea
                            label="Description"
                            isOptional
                            rows={2}
                            value={editDescription}
                            onChange={setDraftDescription}
                        />
                        <HStack>
                            <Button
                                type="submit"
                                label="Save changes"
                                variant="secondary"
                                isLoading={isSaving}
                                isDisabled={!editName.trim()}
                            />
                        </HStack>
                    </VStack>
                </form>
            </Card>
        </VStack>
    );
}