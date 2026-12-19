"use client";

import NextLink from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Disc3, Play } from "lucide-react";
import { TrackList } from "@/components/music/track-list";
import { getArtworkUrl } from "@/lib/appwrite/media";
import { fetchCatalogBundle } from "@/services/catalog-service";
import { usePlayerStore } from "@/stores/player-store";

export default function AlbumDetailPage() {
    const { id } = useParams<{ id: string }>();
    const playTrack = usePlayerStore((s) => s.playTrack);

    const { data, isLoading } = useQuery({
        queryKey: ["catalog", "published"],
        queryFn: () => fetchCatalogBundle({ onlyPublished: true }),
    });

    if (isLoading) {
        return <Text color="secondary">Loading album...</Text>;
    }

    const album = data?.albumMap.get(id);
    if (!album) {
        return (
            <VStack gap={4}>
                <Heading level={1}>Album not found</Heading>
                <Button as={NextLink} href="/explore" label="Back to Explore" variant="secondary" />
            </VStack>
        );
    }

    const artist = data?.artistMap.get(album.artistId);
    const albumTracks = (data?.playableTracks ?? []).filter(
        (t) => t.albumId === album.$id
    );
    const coverUrl = getArtworkUrl(album.coverFileId);
    const year = album.releaseDate
        ? new Date(album.releaseDate).getFullYear()
        : undefined;

    return (
        <VStack gap={8} maxWidth={1120}>
            <HStack gap={6} vAlign="end" wrap="wrap">
                {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={coverUrl}
                        alt={album.title}
                        className="h-48 w-48 rounded-lg object-cover shadow-md"
                    />
                ) : (
                    <VStack
                        hAlign="center"
                        vAlign="center"
                        className="h-48 w-48 rounded-lg bg-muted text-secondary"
                    >
                        <Disc3 size={56} />
                    </VStack>
                )}

                <VStack gap={2}>
                    <Text color="secondary" size="xsm" weight="semibold">
                        ALBUM
                    </Text>
                    <Heading level={1}>{album.title}</Heading>
                    <HStack gap={2} vAlign="center">
                        {artist ? (
                            <Link as={NextLink} href={`/artist/${artist.$id}`} weight="semibold">
                                {artist.name}
                            </Link>
                        ) : (
                            <Text color="secondary">Unknown artist</Text>
                        )}
                        {year && <Text color="secondary">· {year}</Text>}
                        <Text color="secondary">
                            · {albumTracks.length} {albumTracks.length === 1 ? "song" : "songs"}
                        </Text>
                    </HStack>

                    {albumTracks.length > 0 && (
                        <HStack gap={3}>
                            <Button
                                label="Play album"
                                variant="primary"
                                icon={<Play size={16} />}
                                onClick={() => playTrack(albumTracks[0], albumTracks)}
                            />
                        </HStack>
                    )}
                </VStack>
            </HStack>

            <TrackList
                tracks={albumTracks}
                emptyMessage="No published tracks in this album yet."
            />
        </VStack>
    );
}