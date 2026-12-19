"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banner } from "@astryxdesign/core/Banner";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistCard } from "@/components/music/artist-card";
import { TrackList } from "@/components/music/track-list";
import { fetchCatalogBundle } from "@/services/catalog-service";

export default function ExplorePage() {
    const [activeTab, setActiveTab] = useState("tracks");
    const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
    });

    const albums = data?.albums ?? [];
    const artists = data?.artists ?? [];
    const artistMap = data?.artistMap;

    const genreOptions = useMemo(() => {
        const set = new Set<string>();
        for (const track of data?.playableTracks ?? []) {
            if (track.genre) set.add(track.genre);
        }
        return Array.from(set)
            .sort()
            .map((genre) => ({ value: genre, label: genre }));
    }, [data?.playableTracks]);

    const filteredTracks = useMemo(() => {
        const all = data?.playableTracks ?? [];
        if (!selectedGenre) return all;
        return all.filter((t) => t.genre === selectedGenre);
    }, [data?.playableTracks, selectedGenre]);

    return (
        <VStack gap={6} maxWidth={1120}>
            <VStack gap={1}>
                <Heading level={1}>Explore</Heading>
                <Text color="secondary">Browse every published track, album, and artist.</Text>
            </VStack>

            {isError && (
                <Banner
                    status="error"
                    title="Could not load catalog"
                    description="Please check your connection and try again."
                />
            )}

            <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4} width="100%">
                <TabList value={activeTab} onChange={setActiveTab} hasDivider>
                    <Tab value="tracks" label={`Tracks (${filteredTracks.length})`} />
                    <Tab value="albums" label={`Albums (${albums.length})`} />
                    <Tab value="artists" label={`Artists (${artists.length})`} />
                </TabList>

                {activeTab === "tracks" && genreOptions.length > 0 && (
                    <Selector
                        label="Filter by genre"
                        isLabelHidden
                        placeholder="All genres"
                        hasClear
                        options={genreOptions}
                        value={selectedGenre}
                        onChange={setSelectedGenre}
                        width={180}
                    />
                )}
            </HStack>

            {isLoading ? (
                <Text color="secondary">Loading catalog...</Text>
            ) : activeTab === "tracks" ? (
                <TrackList
                    tracks={filteredTracks}
                    emptyMessage="No tracks match this filter."
                />
            ) : activeTab === "albums" ? (
                albums.length === 0 ? (
                    <Text color="secondary">No albums published yet.</Text>
                ) : (
                    <Grid columns={{ minWidth: 170 }} gap={4} width="100%">
                        {albums.map((album) => (
                            <AlbumCard
                                key={album.$id}
                                album={album}
                                artistName={
                                    artistMap?.get(album.artistId)?.name ?? "Unknown artist"
                                }
                            />
                        ))}
                    </Grid>
                )
            ) : artists.length === 0 ? (
                <Text color="secondary">No artists added yet.</Text>
            ) : (
                <Grid columns={{ minWidth: 160 }} gap={4} width="100%">
                    {artists.map((artist) => (
                        <ArtistCard key={artist.$id} artist={artist} />
                    ))}
                </Grid>
            )}
        </VStack>
    );
}