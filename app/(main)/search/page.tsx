"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Search as SearchIcon } from "lucide-react";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistCard } from "@/components/music/artist-card";
import { TrackList } from "@/components/music/track-list";
import { fetchCatalogBundle } from "@/services/catalog-service";

export default function SearchPage() {
    const [query, setQuery] = useState("");
    const normalized = query.trim().toLowerCase();

    const { data, isLoading } = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
    });

    const matchingTracks = useMemo(() => {
        const all = data?.playableTracks ?? [];
        if (!normalized) return all.slice(0, 6);
        return all.filter(
            (t) =>
                t.title.toLowerCase().includes(normalized) ||
                t.artistName.toLowerCase().includes(normalized) ||
                (t.albumTitle?.toLowerCase().includes(normalized) ?? false) ||
                (t.genre?.toLowerCase().includes(normalized) ?? false)
        );
    }, [data?.playableTracks, normalized]);

    const matchingArtists = useMemo(() => {
        const all = data?.artists ?? [];
        if (!normalized) return [];
        return all.filter((a) => a.name.toLowerCase().includes(normalized));
    }, [data?.artists, normalized]);

    const matchingAlbums = useMemo(() => {
        const all = data?.albums ?? [];
        const artistMap = data?.artistMap;
        if (!normalized) return [];
        return all.filter((a) => {
            const artistName = artistMap?.get(a.artistId)?.name.toLowerCase() ?? "";
            return (
                a.title.toLowerCase().includes(normalized) ||
                artistName.includes(normalized)
            );
        });
    }, [data?.albums, data?.artistMap, normalized]);

    const noResults =
        normalized.length > 0 &&
        !isLoading &&
        matchingTracks.length === 0 &&
        matchingArtists.length === 0 &&
        matchingAlbums.length === 0;

    return (
        <VStack gap={6} maxWidth={1120}>
            <VStack gap={3} width="100%" maxWidth={560}>
                <Heading level={1}>Search</Heading>
                <TextInput
                    label="Search music"
                    isLabelHidden
                    type="search"
                    placeholder="Search songs, artists, albums, or genres..."
                    startIcon={<SearchIcon size={16} />}
                    hasClear
                    value={query}
                    onChange={setQuery}
                    width="100%"
                />
            </VStack>

            {isLoading && <Text color="secondary">Loading catalog...</Text>}

            {noResults && (
                <Text color="secondary">
                    No results found for &ldquo;{query.trim()}&rdquo;.
                </Text>
            )}

            {!isLoading && matchingTracks.length > 0 && (
                <VStack gap={3} width="100%">
                    <Heading level={2}>{normalized ? "Songs" : "Popular tracks"}</Heading>
                    <TrackList tracks={matchingTracks} />
                </VStack>
            )}

            {matchingArtists.length > 0 && (
                <VStack gap={3} width="100%">
                    <Heading level={2}>Artists</Heading>
                    <Grid columns={{ minWidth: 160 }} gap={4} width="100%">
                        {matchingArtists.map((artist) => (
                            <ArtistCard key={artist.$id} artist={artist} />
                        ))}
                    </Grid>
                </VStack>
            )}

            {matchingAlbums.length > 0 && (
                <VStack gap={3} width="100%">
                    <Heading level={2}>Albums</Heading>
                    <Grid columns={{ minWidth: 170 }} gap={4} width="100%">
                        {matchingAlbums.map((album) => (
                            <AlbumCard
                                key={album.$id}
                                album={album}
                                artistName={
                                    data?.artistMap.get(album.artistId)?.name ?? "Unknown artist"
                                }
                            />
                        ))}
                    </Grid>
                </VStack>
            )}
        </VStack>
    );
}