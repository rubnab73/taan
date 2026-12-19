"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, ListMusic, Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
    createPlaylist,
    listUserLikes,
    listUserPlaylists,
} from "@/services/library-service";

export default function LibraryPage() {
    const { user, isLoading: authLoading } = useAuth();
    const queryClient = useQueryClient();

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const playlistsQuery = useQuery({
        queryKey: ["playlists", user?.$id],
        queryFn: () => listUserPlaylists(user!.$id),
        enabled: Boolean(user),
    });

    const likesQuery = useQuery({
        queryKey: ["likes", user?.$id],
        queryFn: () => listUserLikes(user!.$id),
        enabled: Boolean(user),
    });

    const handleCreatePlaylist = async (e: FormEvent) => {
        e.preventDefault();
        if (!user || !name.trim()) return;
        setErrorMessage(null);
        setIsCreating(true);
        try {
            await createPlaylist({
                userId: user.$id,
                name,
                description: description || undefined,
            });
            setName("");
            setDescription("");
            await queryClient.invalidateQueries({ queryKey: ["playlists", user.$id] });
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "Failed to create playlist."
            );
        } finally {
            setIsCreating(false);
        }
    };

    if (authLoading) {
        return <Text color="secondary">Loading...</Text>;
    }

    if (!user) {
        return (
            <VStack gap={6} maxWidth={640}>
                <Heading level={1}>Your Library</Heading>
                <Card padding={6}>
                    <VStack gap={4}>
                        <Heading level={3}>Sign in to build your library</Heading>
                        <Text color="secondary">
                            Create playlists, reorder tracks, and keep your liked songs synced
                            to your account.
                        </Text>
                        <HStack gap={3}>
                            <Button as={NextLink} href="/login" label="Sign in" variant="primary" />
                            <Button
                                as={NextLink}
                                href="/register"
                                label="Create account"
                                variant="secondary"
                            />
                        </HStack>
                    </VStack>
                </Card>
            </VStack>
        );
    }

    const playlists = playlistsQuery.data ?? [];
    const likedCount = likesQuery.data?.length ?? 0;

    return (
        <VStack gap={8} maxWidth={1120}>
            <VStack gap={1}>
                <Heading level={1}>Your Library</Heading>
                <Text color="secondary">Your playlists and saved music.</Text>
            </VStack>

            <Card padding={6} maxWidth={560}>
                <form onSubmit={handleCreatePlaylist}>
                    <VStack gap={4} width="100%">
                        <Heading level={3}>Create a playlist</Heading>
                        {errorMessage && (
                            <Banner
                                status="error"
                                title="Could not create playlist"
                                description={errorMessage}
                            />
                        )}
                        <TextInput
                            label="Playlist name"
                            placeholder="e.g. Late Night Coding"
                            isRequired
                            value={name}
                            onChange={setName}
                        />
                        <TextArea
                            label="Description"
                            placeholder="Optional mood or notes"
                            isOptional
                            rows={2}
                            value={description}
                            onChange={setDescription}
                        />
                        <HStack>
                            <Button
                                type="submit"
                                label="Create playlist"
                                variant="primary"
                                icon={<Plus size={16} />}
                                isLoading={isCreating}
                                isDisabled={!name.trim()}
                            />
                        </HStack>
                    </VStack>
                </form>
            </Card>

            <Grid columns={{ minWidth: 190 }} gap={4} width="100%">
                <NextLink href="/liked" className="block no-underline">
                    <Card padding={5}>
                        <VStack gap={3}>
                            <VStack
                                hAlign="center"
                                vAlign="center"
                                width="100%"
                                className="aspect-square rounded-md bg-accent-muted text-accent"
                            >
                                <Heart size={40} fill="currentColor" />
                            </VStack>
                            <VStack gap={0}>
                                <Text weight="semibold">Liked Songs</Text>
                                <Text color="secondary" size="sm">
                                    {likedCount} {likedCount === 1 ? "song" : "songs"}
                                </Text>
                            </VStack>
                        </VStack>
                    </Card>
                </NextLink>

                {playlists.map((playlist) => (
                    <NextLink
                        key={playlist.$id}
                        href={`/playlist/${playlist.$id}`}
                        className="block no-underline"
                    >
                        <Card padding={5}>
                            <VStack gap={3}>
                                <VStack
                                    hAlign="center"
                                    vAlign="center"
                                    width="100%"
                                    className="aspect-square rounded-md bg-muted text-secondary"
                                >
                                    <ListMusic size={40} />
                                </VStack>
                                <VStack gap={0}>
                                    <Text weight="semibold" maxLines={1}>
                                        {playlist.name}
                                    </Text>
                                    <Text color="secondary" size="sm" maxLines={1}>
                                        {playlist.description || "Playlist"}
                                    </Text>
                                </VStack>
                            </VStack>
                        </Card>
                    </NextLink>
                ))}
            </Grid>
        </VStack>
    );
}