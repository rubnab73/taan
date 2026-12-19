"use client";

import NextLink from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Mic2 } from "lucide-react";
import { getArtworkUrl } from "@/lib/appwrite/media";
import type { Artist } from "@/types/database";

type ArtistCardProps = {
    artist: Artist;
};

export function ArtistCard({ artist }: ArtistCardProps) {
    const imageUrl = getArtworkUrl(artist.imageFileId);

    return (
        <NextLink href={`/artist/${artist.$id}`} className="block no-underline">
            <Card padding={4}>
                <VStack gap={3} hAlign="center" width="100%">
                    {imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={imageUrl}
                            alt={artist.name}
                            className="aspect-square w-full rounded-full object-cover"
                        />
                    ) : (
                        <VStack
                            hAlign="center"
                            vAlign="center"
                            width="100%"
                            className="aspect-square rounded-full bg-muted text-secondary"
                        >
                            <Mic2 size={36} />
                        </VStack>
                    )}
                    <VStack gap={0} hAlign="center" width="100%">
                        <Text weight="semibold" maxLines={1}>
                            {artist.name}
                        </Text>
                        <Text color="secondary" size="xsm">
                            Artist
                        </Text>
                    </VStack>
                </VStack>
            </Card>
        </NextLink>
    );
}