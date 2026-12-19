import { create } from "zustand";
import type { PlayableTrack } from "@/types/database";

export type RepeatMode = "off" | "all" | "one";

type PlayerState = {
    currentTrack: PlayableTrack | null;
    queue: PlayableTrack[];
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    isMuted: boolean;
    isShuffle: boolean;
    repeatMode: RepeatMode;

    playTrack: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
    setQueue: (queue: PlayableTrack[]) => void;
    togglePlay: () => void;
    setIsPlaying: (isPlaying: boolean) => void;
    setCurrentTime: (time: number) => void;
    setDuration: (duration: number) => void;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    toggleShuffle: () => void;
    cycleRepeat: () => void;
    playNext: () => void;
    playPrevious: () => void;
};

export const usePlayerStore = create<PlayerState>((set, get) => ({
    currentTrack: null,
    queue: [],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
    isShuffle: false,
    repeatMode: "off",

    playTrack: (track, queue) =>
        set((state) => ({
            currentTrack: track,
            queue: queue ?? (state.queue.length > 0 ? state.queue : [track]),
            isPlaying: true,
            currentTime: 0,
            duration: track.durationSeconds,
        })),

    setQueue: (queue) => set({ queue }),

    togglePlay: () =>
        set((state) => {
            if (!state.currentTrack) return state;
            return { isPlaying: !state.isPlaying };
        }),

    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setCurrentTime: (currentTime) => set({ currentTime }),
    setDuration: (duration) => set({ duration }),

    setVolume: (volume) => {
        const clamped = Math.max(0, Math.min(1, volume));
        set({ volume: clamped, isMuted: clamped === 0 });
    },

    toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

    cycleRepeat: () =>
        set((state) => {
            const order: RepeatMode[] = ["off", "all", "one"];
            const next = order[(order.indexOf(state.repeatMode) + 1) % order.length];
            return { repeatMode: next };
        }),

    playNext: () => {
        const { currentTrack, queue, isShuffle, repeatMode } = get();
        if (!currentTrack || queue.length === 0) return;

        if (repeatMode === "one") {
            set({ currentTime: 0, isPlaying: true });
            return;
        }

        const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);

        if (isShuffle && queue.length > 1) {
            let nextIndex = currentIndex;
            while (nextIndex === currentIndex) {
                nextIndex = Math.floor(Math.random() * queue.length);
            }
            const nextTrack = queue[nextIndex];
            set({
                currentTrack: nextTrack,
                currentTime: 0,
                duration: nextTrack.durationSeconds,
                isPlaying: true,
            });
            return;
        }

        const nextIndex = currentIndex + 1;
        if (nextIndex < queue.length) {
            const nextTrack = queue[nextIndex];
            set({
                currentTrack: nextTrack,
                currentTime: 0,
                duration: nextTrack.durationSeconds,
                isPlaying: true,
            });
        } else if (repeatMode === "all") {
            const first = queue[0];
            set({
                currentTrack: first,
                currentTime: 0,
                duration: first.durationSeconds,
                isPlaying: true,
            });
        } else {
            set({ isPlaying: false, currentTime: 0 });
        }
    },

    playPrevious: () => {
        const { currentTrack, queue, currentTime } = get();
        if (!currentTrack || queue.length === 0) return;

        // Restart current track if more than 3 seconds in (standard Spotify UX)
        if (currentTime > 3) {
            set({ currentTime: 0 });
            return;
        }

        const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
        const prevTrack = queue[prevIndex];
        set({
            currentTrack: prevTrack,
            currentTime: 0,
            duration: prevTrack.durationSeconds,
            isPlaying: true,
        });
    },
}));