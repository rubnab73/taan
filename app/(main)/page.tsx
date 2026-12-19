"use client";

import NextLink from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistCard } from "@/components/music/artist-card";
import { TrackList } from "@/components/music/track-list";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchCatalogBundle } from "@/services/catalog-service";

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
}

export default function HomePage() {
    const { user, profile } = useAuth();
    const displayName = profile?.displayName || user?.name;

    const { data, isLoading, isError } = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
    });

    const albums = data?.albums ?? [];
    const artists = data?.artists ?? [];
    const playableTracks = data?.playableTracks ?? [];
    const artistMap = data?.artistMap;

    const isEmpty =
        !isLoading &&
        !isError &&
        albums.length === 0 &&
        artists.length === 0 &&
        playableTracks.length === 0;

    return (
        <VStack gap={8} maxWidth={1120}>
            <VStack gap={1}>
                <Heading level={1}>
                    {displayName ? `${getGreeting()}, ${displayName}` : getGreeting()}
                </Heading>
                <Text color="secondary">Discover your music space on Taan.</Text>
            </VStack>

            {isError && (
                <Banner
                    status="error"
                    title="Could not load catalog"
                    description="Check your Appwrite connection and try refreshing the page."
                />
            )}

            {isLoading && <Text color="secondary">Loading your music catalog...</Text>}

            {isEmpty && (
                <Card padding={6}>
                    <VStack gap={3}>
                        <Heading level={3}>Your catalog is empty</Heading>
                        <Text color="secondary">
                            Head to the Admin Dashboard to add artists, albums, and upload
                            your first tracks.
                        </Text>
                        <HStack gap={3}>
                            <Button
                                as={NextLink}
                                href="/admin"
                                label="Open Admin Dashboard"
                                variant="primary"
                            />
                        </HStack>
                    </VStack>
                </Card>
            )}

            {playableTracks.length > 0 && (
                <VStack gap={4} width="100%">
                    <HStack hAlign="between" vAlign="center" width="100%">
                        <Heading level={2}>Recently added</Heading>
                        <Button
                            as={NextLink}
                            href="/explore"
                            label="Explore all"
                            variant="ghost"
                            size="sm"
                        />
                    </HStack>
                    <TrackList tracks={playableTracks.slice(0, 8)} />
                </VStack>
            )}

            {albums.length > 0 && (
                <VStack gap={4} width="100%">
                    <Heading level={2}>Featured albums</Heading>
                    <Grid columns={{ minWidth: 170 }} gap={4} width="100%">
                        {albums.slice(0, 8).map((album) => (
                            <AlbumCard
                                key={album.$id}
                                album={album}
                                artistName={
                                    artistMap?.get(album.artistId)?.name ?? "Unknown artist"
                                }
                            />
                        ))}
                    </Grid>
                </VStack>
            )}

            {artists.length > 0 && (
                <VStack gap={4} width="100%">
                    <Heading level={2}>Artists</Heading>
                    <Grid columns={{ minWidth: 160 }} gap={4} width="100%">
                        {artists.slice(0, 8).map((artist) => (
                            <ArtistCard key={artist.$id} artist={artist} />
                        ))}
                    </Grid>
                </VStack>
            )}
        </VStack>
    );
}