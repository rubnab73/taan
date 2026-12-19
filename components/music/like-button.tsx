"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Heart } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
    likeTrack,
    listUserLikes,
    unlikeTrack,
} from "@/services/library-service";

type LikeButtonProps = {
    trackId: string;
};

export function LikeButton({ trackId }: LikeButtonProps) {
    const router = useRouter();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [isUpdating, setIsUpdating] = useState(false);

    const likesQuery = useQuery({
        queryKey: ["likes", user?.$id],
        queryFn: () => listUserLikes(user!.$id),
        enabled: Boolean(user),
    });

    const existingLike = likesQuery.data?.find((l) => l.trackId === trackId);
    const isLiked = Boolean(existingLike);

    const handleToggle = async () => {
        if (!user) {
            router.push("/login");
            return;
        }
        if (isUpdating) return;
        setIsUpdating(true);
        try {
            if (existingLike) {
                await unlikeTrack(existingLike.$id);
            } else {
                await likeTrack(user.$id, trackId);
            }
            await queryClient.invalidateQueries({ queryKey: ["likes", user.$id] });
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <IconButton
            icon={<Heart size={16} fill={isLiked ? "currentColor" : "none"} />}
            label={isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
            variant={isLiked ? "secondary" : "ghost"}
            size="sm"
            isDisabled={isUpdating}
            onClick={handleToggle}
        />
    );
}