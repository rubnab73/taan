"use client";

import { LikeButton } from "@/components/music/like-button";
import type { ReactNode } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Pause, Play } from "lucide-react";
import { formatDuration } from "@/lib/utils/format";
import { usePlayerStore } from "@/stores/player-store";
import type { PlayableTrack } from "@/types/database";

type TrackListProps = {
    tracks: PlayableTrack[];
    emptyMessage?: string;
    renderActions?: (track: PlayableTrack) => ReactNode;
};

export function TrackList({
    tracks,
    emptyMessage = "No tracks available yet.",
    renderActions,
}: TrackListProps) {
    const currentTrack = usePlayerStore((s) => s.currentTrack);
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const playTrack = usePlayerStore((s) => s.playTrack);
    const togglePlay = usePlayerStore((s) => s.togglePlay);

    if (tracks.length === 0) {
        return <Text color="secondary">{emptyMessage}</Text>;
    }

    return (
        <List hasDividers>
            {tracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                const isTrackPlaying = isCurrent && isPlaying;

                const handlePlayClick = () => {
                    if (isCurrent) {
                        togglePlay();
                    } else {
                        playTrack(track, tracks);
                    }
                };

                return (
                    <ListItem
                        key={track.id}
                        label={
                            <Text
                                weight={isCurrent ? "semibold" : "medium"}
                                color={isCurrent ? "accent" : "primary"}
                                maxLines={1}
                            >
                                {track.title}
                            </Text>
                        }
                        description={
                            <Text color="secondary" size="sm" maxLines={1}>
                                {track.artistName}
                                {track.albumTitle ? ` · ${track.albumTitle}` : ""}
                            </Text>
                        }
                        startContent={
                            <Avatar
                                src={track.artworkUrl}
                                name={track.title}
                                shape="rounded"
                                size="sm"
                            />
                        }
                        endContent={
                            <HStack gap={2} vAlign="center">
                                <LikeButton trackId={track.id} />
                                {renderActions?.(track)}
                                <Text color="secondary" size="xsm" hasTabularNumbers>
                                    {formatDuration(track.durationSeconds)}
                                </Text>
                                <IconButton
                                    icon={isTrackPlaying ? <Pause size={16} /> : <Play size={16} />}
                                    label={
                                        isTrackPlaying
                                            ? `Pause ${track.title}`
                                            : `Play ${track.title}`
                                    }
                                    variant={isCurrent ? "primary" : "ghost"}
                                    size="sm"
                                    onClick={handlePlayClick}
                                />
                            </HStack>
                        }
                    />
                );
            })}
        </List>
    );
}