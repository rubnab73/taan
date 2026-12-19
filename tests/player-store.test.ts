import { beforeEach, describe, expect, it } from "vitest";
import { usePlayerStore } from "@/stores/player-store";
import type { PlayableTrack } from "@/types/database";

const sampleTracks: PlayableTrack[] = [
    {
        id: "t1",
        title: "Song One",
        artistId: "a1",
        artistName: "Artist A",
        audioUrl: "https://example.com/1.mp3",
        durationSeconds: 180,
    },
    {
        id: "t2",
        title: "Song Two",
        artistId: "a1",
        artistName: "Artist A",
        audioUrl: "https://example.com/2.mp3",
        durationSeconds: 200,
    },
];

describe("usePlayerStore", () => {
    beforeEach(() => {
        usePlayerStore.setState({
            currentTrack: null,
            queue: [],
            isPlaying: false,
            currentTime: 0,
            duration: 0,
            volume: 0.8,
            isMuted: false,
            isShuffle: false,
            repeatMode: "off",
        });
    });

    it("plays a track and sets queue", () => {
        usePlayerStore.getState().playTrack(sampleTracks[0], sampleTracks);
        const state = usePlayerStore.getState();
        expect(state.currentTrack?.id).toBe("t1");
        expect(state.queue).toHaveLength(2);
        expect(state.isPlaying).toBe(true);
    });

    it("advances to next track and stops at end when repeat is off", () => {
        usePlayerStore.getState().playTrack(sampleTracks[0], sampleTracks);
        usePlayerStore.getState().playNext();
        expect(usePlayerStore.getState().currentTrack?.id).toBe("t2");

        usePlayerStore.getState().playNext();
        expect(usePlayerStore.getState().isPlaying).toBe(false);
    });

    it("clamps volume between 0 and 1 and auto-mutes at 0", () => {
        usePlayerStore.getState().setVolume(1.5);
        expect(usePlayerStore.getState().volume).toBe(1);

        usePlayerStore.getState().setVolume(0);
        expect(usePlayerStore.getState().isMuted).toBe(true);
    });

    it("cycles repeat mode off -> all -> one -> off", () => {
        const store = usePlayerStore.getState();
        store.cycleRepeat();
        expect(usePlayerStore.getState().repeatMode).toBe("all");
        store.cycleRepeat();
        expect(usePlayerStore.getState().repeatMode).toBe("one");
        store.cycleRepeat();
        expect(usePlayerStore.getState().repeatMode).toBe("off");
    });
});