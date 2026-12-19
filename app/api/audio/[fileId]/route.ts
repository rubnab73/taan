import { NextResponse } from "next/server";
import { APPWRITE_CONFIG } from "@/lib/appwrite/config";

const MIME_BY_EXT: Record<string, string> = {
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    wav: "audio/wav",
    ogg: "audio/ogg",
    flac: "audio/flac",
};

function resolveAudioMime(contentDisposition: string | null, upstreamType: string | null): string {
    if (upstreamType && upstreamType.startsWith("audio/")) {
        return upstreamType === "audio/x-m4a" ? "audio/mp4" : upstreamType;
    }

    if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^";]+)"?/i);
        const filename = match?.[1] ?? "";
        const ext = filename.split(".").pop()?.toLowerCase() ?? "";
        if (ext && MIME_BY_EXT[ext]) {
            return MIME_BY_EXT[ext];
        }
    }

    return "audio/mp4";
}

export async function GET(
    request: Request,
    context: { params: Promise<{ fileId: string }> }
) {
    const { fileId } = await context.params;

    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(fileId)) {
        return NextResponse.json({ error: "Invalid file id." }, { status: 400 });
    }

    const endpoint = APPWRITE_CONFIG.endpoint.replace(/\/+$/, "");
    const upstreamUrl = `${endpoint}/storage/buckets/${APPWRITE_CONFIG.audioBucketId}/files/${fileId}/view?project=${encodeURIComponent(APPWRITE_CONFIG.projectId)}`;

    const forwardHeaders = new Headers();
    const range = request.headers.get("range");
    if (range) {
        forwardHeaders.set("Range", range);
    }

    const upstream = await fetch(upstreamUrl, {
        method: "GET",
        headers: forwardHeaders,
        cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
        return NextResponse.json(
            { error: "Audio file could not be loaded." },
            { status: upstream.status === 404 ? 404 : 502 }
        );
    }

    const headers = new Headers();
    const contentType = resolveAudioMime(
        upstream.headers.get("content-disposition"),
        upstream.headers.get("content-type")
    );
    headers.set("Content-Type", contentType);
    headers.set("Accept-Ranges", upstream.headers.get("accept-ranges") ?? "bytes");
    headers.set("Cache-Control", "public, max-age=86400");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);

    return new NextResponse(upstream.body, {
        status: upstream.status,
        headers,
    });
}