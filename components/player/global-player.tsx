"use client";

import { LikeButton } from "@/components/music/like-button";
import { useEffect, useRef } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import {
    Pause,
    Play,
    Repeat,
    Repeat1,
    Shuffle,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
} from "lucide-react";
import { formatDuration } from "@/lib/utils/format";
import { usePlayerStore } from "@/stores/player-store";

export function GlobalPlayer() {
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const currentTrack = usePlayerStore((s) => s.currentTrack);
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const currentTime = usePlayerStore((s) => s.currentTime);
    const duration = usePlayerStore((s) => s.duration);
    const volume = usePlayerStore((s) => s.volume);
    const isMuted = usePlayerStore((s) => s.isMuted);
    const isShuffle = usePlayerStore((s) => s.isShuffle);
    const repeatMode = usePlayerStore((s) => s.repeatMode);

    const togglePlay = usePlayerStore((s) => s.togglePlay);
    const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
    const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
    const setDuration = usePlayerStore((s) => s.setDuration);
    const setVolume = usePlayerStore((s) => s.setVolume);
    const toggleMute = usePlayerStore((s) => s.toggleMute);
    const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
    const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
    const playNext = usePlayerStore((s) => s.playNext);
    const playPrevious = usePlayerStore((s) => s.playPrevious);

    // Load source and sync play/pause in one effect (prevents AbortError race)
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        if (!currentTrack) {
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
            return;
        }

        const resolvedUrl = new URL(
            currentTrack.audioUrl,
            window.location.origin
        ).href;

        if (audio.src !== resolvedUrl) {
            audio.src = resolvedUrl;
        }

        if (isPlaying) {
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch((err: unknown) => {
                    if (err instanceof DOMException && err.name === "AbortError") {
                        return;
                    }
                    console.error("Audio playback failed:", err);
                    setIsPlaying(false);
                });
            }
        } else {
            audio.pause();
        }
    }, [currentTrack, isPlaying, setIsPlaying]);

    // Sync volume & mute
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.volume = isMuted ? 0 : volume;
    }, [volume, isMuted]);

    const handleSeek = (value: number | [number, number]) => {
        if (typeof value !== "number") return;
        const audio = audioRef.current;
        if (audio) {
            audio.currentTime = value;
        }
        setCurrentTime(value);
    };

    const handleVolumeChange = (value: number | [number, number]) => {
        if (typeof value !== "number") return;
        setVolume(value / 100);
    };

    const handlePrevious = () => {
        const audio = audioRef.current;
        if (audio && currentTime > 3) {
            audio.currentTime = 0;
            setCurrentTime(0);
            return;
        }
        playPrevious();
    };

    const handleEnded = () => {
        if (repeatMode === "one" && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => setIsPlaying(false));
            return;
        }
        playNext();
    };

    const hasTrack = Boolean(currentTrack);
    const safeDuration = Math.max(duration, currentTrack?.durationSeconds ?? 0, 1);
    const repeatLabel =
        repeatMode === "one"
            ? "Repeat one"
            : repeatMode === "all"
                ? "Repeat all"
                : "Repeat off";

    return (
        <HStack
            gap={4}
            vAlign="center"
            hAlign="between"
            width="100%"
            className="min-w-0"
        >
            <audio
                ref={audioRef}
                preload="metadata"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration)) {
                        setDuration(e.currentTarget.duration);
                    }
                }}
                onEnded={handleEnded}
                onError={(e) => {
                    console.error("Audio element error:", e.currentTarget.error);
                    setIsPlaying(false);
                }}
            />

            {/* Left: Now Playing */}
            <HStack gap={3} vAlign="center" className="min-w-0 flex-1">
                {currentTrack ? (
                    <>
                        <Avatar
                            src={currentTrack.artworkUrl}
                            name={currentTrack.title}
                            shape="rounded"
                            size="md"
                        />
                        <VStack gap={0} className="min-w-0">
                            <Text weight="semibold" maxLines={1}>
                                {currentTrack.title}
                            </Text>
                            <Text color="secondary" size="sm" maxLines={1}>
                                {currentTrack.artistName}
                            </Text>
                        </VStack>
                        <LikeButton trackId={currentTrack.id} />
                    </>
                ) : (
                    <VStack gap={0} className="min-w-0">
                        <Text color="secondary" size="sm">
                            Nothing playing
                        </Text>
                        <Text color="disabled" size="xsm">
                            Select a track to start listening
                        </Text>
                    </VStack>
                )}
            </HStack>

            {/* Center: Playback controls & seek bar */}
            <StackItem size="fill" className="min-w-0 max-w-xl">
                <VStack gap={1} hAlign="center" width="100%">
                    <HStack gap={2} vAlign="center">
                        <IconButton
                            icon={<Shuffle size={16} />}
                            label={isShuffle ? "Disable shuffle" : "Enable shuffle"}
                            variant={isShuffle ? "secondary" : "ghost"}
                            size="sm"
                            isDisabled={!hasTrack}
                            onClick={toggleShuffle}
                        />
                        <IconButton
                            icon={<SkipBack size={18} />}
                            label="Previous track"
                            variant="ghost"
                            size="sm"
                            isDisabled={!hasTrack}
                            onClick={handlePrevious}
                        />
                        <IconButton
                            icon={isPlaying ? <Pause size={18} /> : <Play size={18} />}
                            label={isPlaying ? "Pause" : "Play"}
                            variant="primary"
                            size="md"
                            isDisabled={!hasTrack}
                            onClick={togglePlay}
                        />
                        <IconButton
                            icon={<SkipForward size={18} />}
                            label="Next track"
                            variant="ghost"
                            size="sm"
                            isDisabled={!hasTrack}
                            onClick={playNext}
                        />
                        <IconButton
                            icon={
                                repeatMode === "one" ? (
                                    <Repeat1 size={16} />
                                ) : (
                                    <Repeat size={16} />
                                )
                            }
                            label={repeatLabel}
                            variant={repeatMode !== "off" ? "secondary" : "ghost"}
                            size="sm"
                            isDisabled={!hasTrack}
                            onClick={cycleRepeat}
                        />
                    </HStack>

                    <HStack gap={2} vAlign="center" width="100%">
                        <Text size="xsm" color="secondary" hasTabularNumbers>
                            {formatDuration(currentTime)}
                        </Text>
                        <StackItem size="fill">
                            <Slider
                                label="Seek playback position"
                                isLabelHidden
                                valueDisplay="none"
                                min={0}
                                max={safeDuration}
                                step={1}
                                value={Math.min(currentTime, safeDuration)}
                                isDisabled={!hasTrack}
                                formatValue={formatDuration}
                                onChange={handleSeek}
                                width="100%"
                            />
                        </StackItem>
                        <Text size="xsm" color="secondary" hasTabularNumbers>
                            {formatDuration(hasTrack ? safeDuration : 0)}
                        </Text>
                    </HStack>
                </VStack>
            </StackItem>

            {/* Right: Volume */}
            <HStack
                gap={2}
                vAlign="center"
                hAlign="end"
                className="hidden md:flex flex-1"
            >
                <IconButton
                    icon={
                        isMuted || volume === 0 ? (
                            <VolumeX size={18} />
                        ) : (
                            <Volume2 size={18} />
                        )
                    }
                    label={isMuted ? "Unmute" : "Mute"}
                    variant="ghost"
                    size="sm"
                    onClick={toggleMute}
                />
                <Slider
                    label="Volume"
                    isLabelHidden
                    valueDisplay="none"
                    min={0}
                    max={100}
                    step={1}
                    value={isMuted ? 0 : Math.round(volume * 100)}
                    onChange={handleVolumeChange}
                    width={110}
                />
            </HStack>
        </HStack>
    );
}