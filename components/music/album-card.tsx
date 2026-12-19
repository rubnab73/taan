"use client";

import NextLink from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Disc3 } from "lucide-react";
import { getArtworkUrl } from "@/lib/appwrite/media";
import type { Album } from "@/types/database";

type AlbumCardProps = {
    album: Album;
    artistName: string;
};

export function AlbumCard({ album, artistName }: AlbumCardProps) {
    const coverUrl = getArtworkUrl(album.coverFileId);

    return (
        <NextLink href={`/album/${album.$id}`} className="block no-underline">
            <Card padding={4}>
                <VStack gap={3} width="100%">
                    {coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={coverUrl}
                            alt={album.title}
                            className="aspect-square w-full rounded-md object-cover"
                        />
                    ) : (
                        <VStack
                            hAlign="center"
                            vAlign="center"
                            width="100%"
                            className="aspect-square rounded-md bg-muted text-secondary"
                        >
                            <Disc3 size={36} />
                        </VStack>
                    )}
                    <VStack gap={1} width="100%">
                        <Text weight="semibold" maxLines={1}>
                            {album.title}
                        </Text>
                        <Text color="secondary" size="sm" maxLines={1}>
                            {artistName}
                        </Text>
                    </VStack>
                </VStack>
            </Card>
        </NextLink>
    );
}