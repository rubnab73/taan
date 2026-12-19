"use client";

import NextLink from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Mic2, Play } from "lucide-react";
import { AlbumCard } from "@/components/music/album-card";
import { TrackList } from "@/components/music/track-list";
import { getArtworkUrl } from "@/lib/appwrite/media";
import { fetchCatalogBundle } from "@/services/catalog-service";
import { usePlayerStore } from "@/stores/player-store";

export default function ArtistDetailPage() {
    const { id } = useParams<{ id: string }>();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const { data, isLoading } = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
    });

    if (isLoading) {
        return <Text color="secondary">Loading artist...</Text>;
    }

    const artist = data?.artistMap.get(id);
    if (!artist) {
        return (
            <VStack gap={4}>
                <Heading level={1}>Artist not found</Heading>
                <Button as={NextLink} href="/explore" label="Back to Explore" variant="secondary" />
            </VStack>
        );
    }

    const artistTracks = (data?.playableTracks ?? []).filter(
        (t) => t.artistId === artist.$id
    );
    const artistAlbums = (data?.albums ?? []).filter(
        (a) => a.artistId === artist.$id
    );
    const imageUrl = getArtworkUrl(artist.imageFileId);

    return (
        <VStack gap={8} maxWidth={1120}>
            <HStack gap={6} vAlign="end" wrap="wrap">
                {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={imageUrl}
                        alt={artist.name}
                        className="h-44 w-44 rounded-full object-cover shadow-md"
                    />
                ) : (
                    <VStack
                        hAlign="center"
                        vAlign="center"
                        className="h-44 w-44 rounded-full bg-muted text-secondary"
                    >
                        <Mic2 size={52} />
                    </VStack>
                )}

                <VStack gap={2} maxWidth={640}>
                    <Text color="secondary" size="xsm" weight="semibold">
                        ARTIST
                    </Text>
                    <Heading level={1}>{artist.name}</Heading>
                    {artist.bio && <Text color="secondary">{artist.bio}</Text>}
                    {artistTracks.length > 0 && (
                        <HStack gap={3}>
                            <Button
                                label="Play artist"
                                variant="primary"
                                icon={<Play size={16} />}
                                onClick={() => playTrack(artistTracks[0], artistTracks)}
                            />
                        </HStack>
                    )}
                </VStack>
            </HStack>

            <VStack gap={3} width="100%">
                <Heading level={2}>Tracks</Heading>
                <TrackList
                    tracks={artistTracks}
                    emptyMessage="No published tracks for this artist yet."
                />
            </VStack>

            {artistAlbums.length > 0 && (
                <VStack gap={3} width="100%">
                    <Heading level={2}>Albums</Heading>
                    <Grid columns={{ minWidth: 170 }} gap={4} width="100%">
                        {artistAlbums.map((album) => (
                            <AlbumCard
                                key={album.$id}
                                album={album}
                                artistName={artist.name}
                            />
                        ))}
                    </Grid>
                </VStack>
            )}
        </VStack>
    );
}