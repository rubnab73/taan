"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/player-store";

let activeAudioElement: HTMLAudioElement | null = null;

export function seekAudio(seconds: number) {
    if (activeAudioElement) {
        activeAudioElement.currentTime = seconds;
    }
}

export function restartAudio() {
    if (activeAudioElement) {
        activeAudioElement.currentTime = 0;
    }
}

export function AudioEngine() {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const loadedTrackIdRef = useRef<string | null>(null);

    const currentTrack = usePlayerStore((s) => s.currentTrack);
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const volume = usePlayerStore((s) => s.volume);
    const isMuted = usePlayerStore((s) => s.isMuted);
    const repeatMode = usePlayerStore((s) => s.repeatMode);

    const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
    const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
    const setDuration = usePlayerStore((s) => s.setDuration);
    const playNext = usePlayerStore((s) => s.playNext);

    useEffect(() => {
        activeAudioElement = audioRef.current;
        return () => {
            activeAudioElement = null;
        };
    }, []);

    // Load audio source only when track ID actually changes
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        if (!currentTrack) {
            loadedTrackIdRef.current = null;
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
            return;
        }

        if (loadedTrackIdRef.current === currentTrack.id) return;

        loadedTrackIdRef.current = currentTrack.id;
        const resolvedUrl = new URL(
            currentTrack.audioUrl,
            window.location.origin
        ).href;
        audio.src = resolvedUrl;
    }, [currentTrack]);

    // Sync play/pause state without reloading source
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !currentTrack) return;

        if (isPlaying) {
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch((err: unknown) => {
                    if (err instanceof DOMException && err.name === "AbortError") return;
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

    const handleEnded = () => {
        if (repeatMode === "one" && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => setIsPlaying(false));
            return;
        }
        playNext();
    };

    return (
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
    );
}