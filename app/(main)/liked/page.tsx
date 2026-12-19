"use client";

import NextLink from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, Play } from "lucide-react";
import { TrackList } from "@/components/music/track-list";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchCatalogBundle } from "@/services/catalog-service";
import { listUserLikes } from "@/services/library-service";
import { usePlayerStore } from "@/stores/player-store";

export default function LikedSongsPage() {
    const { user, isLoading: authLoading } = useAuth();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const likesQuery = useQuery({
        queryKey: ["likes", user?.$id],
        queryFn: () => listUserLikes(user!.$id),
        enabled: Boolean(user),
    });

    const catalogQuery = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
        enabled: Boolean(user),
    });

    if (authLoading) {
        return <Text color="secondary">Loading...</Text>;
    }

    if (!user) {
        return (
            <VStack gap={6} maxWidth={640}>
                <Heading level={1}>Liked Songs</Heading>
                <Card padding={6}>
                    <VStack gap={4}>
                        <Heading level={3}>Sign in to save your favorites</Heading>
                        <Text color="secondary">
                            Like any track and access all of your favorites in one place.
                        </Text>
                        <HStack>
                            <Button as={NextLink} href="/login" label="Sign in" variant="primary" />
                        </HStack>
                    </VStack>
                </Card>
            </VStack>
        );
    }

    const trackMap = new Map(
        (catalogQuery.data?.playableTracks ?? []).map((t) => [t.id, t])
    );

    const likedTracks = (likesQuery.data ?? [])
        .map((like) => trackMap.get(like.trackId))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const isLoading = likesQuery.isLoading || catalogQuery.isLoading;

    return (
        <VStack gap={8} maxWidth={1120}>
            <HStack gap={6} vAlign="end" wrap="wrap">
                <VStack
                    hAlign="center"
                    vAlign="center"
                    className="h-40 w-40 rounded-lg bg-accent-muted text-accent"
                >
                    <Heart size={52} fill="currentColor" />
                </VStack>

                <VStack gap={2}>
                    <Text color="secondary" size="xsm" weight="semibold">
                        COLLECTION
                    </Text>
                    <Heading level={1}>Liked Songs</Heading>
                    <Text color="secondary">
                        {likedTracks.length} {likedTracks.length === 1 ? "song" : "songs"}
                    </Text>
                    {likedTracks.length > 0 && (
                        <HStack gap={3}>
                            <Button
                                label="Play all"
                                variant="primary"
                                icon={<Play size={16} />}
                                onClick={() => playTrack(likedTracks[0], likedTracks)}
                            />
                        </HStack>
                    )}
                </VStack>
            </HStack>

            {isLoading ? (
                <Text color="secondary">Loading liked songs...</Text>
            ) : (
                <TrackList
                    tracks={likedTracks}
                    emptyMessage="You haven't liked any tracks yet. Tap the heart icon on any song to save it here."
                />
            )}
        </VStack>
    );
}