import { NextResponse } from "next/server";
import { parseBuffer } from "music-metadata";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { requireAdmin } from "@/lib/appwrite/admin-guard";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import {
    trackMetadataSchema,
    trackUpdateSchema,
    validateAudioFile,
    validateImageFile,
} from "@/lib/validations/catalog";

export async function POST(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    let uploadedAudioId: string | undefined;
    let uploadedArtworkId: string | undefined;

    try {
        const formData = await request.formData();

        const audioEntry = formData.get("audio");
        if (!(audioEntry instanceof File) || audioEntry.size === 0) {
            return NextResponse.json(
                { error: "Please select an audio file." },
                { status: 400 }
            );
        }

        const audioError = validateAudioFile(audioEntry);
        if (audioError) {
            return NextResponse.json({ error: audioError }, { status: 400 });
        }

        const parsed = trackMetadataSchema.safeParse({
            title: String(formData.get("title") ?? ""),
            artistId: String(formData.get("artistId") ?? ""),
            albumId: String(formData.get("albumId") ?? "") || undefined,
            durationSeconds: formData.get("durationSeconds"),
            genre: String(formData.get("genre") ?? "") || undefined,
            status: String(formData.get("status") ?? "published"),
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid track data." },
                { status: 400 }
            );
        }

        const artworkEntry = formData.get("artwork");
        if (artworkEntry instanceof File && artworkEntry.size > 0) {
            const imageError = validateImageFile(artworkEntry);
            if (imageError) {
                return NextResponse.json({ error: imageError }, { status: 400 });
            }
            const artBuffer = new Uint8Array(await artworkEntry.arrayBuffer());
            const artFile = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(artBuffer, artworkEntry.name),
            });
            uploadedArtworkId = artFile.$id;
        }

        const audioBuffer = new Uint8Array(await audioEntry.arrayBuffer());

        // If no manual artwork was uploaded, try extracting embedded cover art from the audio file
        if (!uploadedArtworkId) {
            try {
                const metadata = await parseBuffer(audioBuffer, {
                    mimeType: audioEntry.type || undefined,
                    path: audioEntry.name,
                });
                const pic = metadata.common.picture?.[0];
                if (pic && pic.data.byteLength > 0 && pic.data.byteLength <= 5 * 1024 * 1024) {
                    const ext = pic.format === "image/png" ? "png" : pic.format === "image/webp" ? "webp" : "jpg";
                    const artFile = await auth.ctx.admin.storage.createFile({
                        bucketId: APPWRITE_CONFIG.artworkBucketId,
                        fileId: ID.unique(),
                        file: InputFile.fromBuffer(new Uint8Array(pic.data), `cover.${ext}`),
                    });
                    uploadedArtworkId = artFile.$id;
                }
            } catch (err) {
                console.warn("Could not extract embedded cover art:", err);
            }
        }

        const audioFile = await auth.ctx.admin.storage.createFile({
            bucketId: APPWRITE_CONFIG.audioBucketId,
            fileId: ID.unique(),
            file: InputFile.fromBuffer(audioBuffer, audioEntry.name),
        });
        uploadedAudioId = audioFile.$id;

        const track = await auth.ctx.admin.tablesDB.createRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.tracks,
            rowId: ID.unique(),
            data: {
                title: parsed.data.title,
                artistId: parsed.data.artistId,
                albumId: parsed.data.albumId,
                audioFileId: uploadedAudioId,
                artworkFileId: uploadedArtworkId,
                durationSeconds: parsed.data.durationSeconds,
                genre: parsed.data.genre,
                status: parsed.data.status,
                createdAt: new Date().toISOString(),
            },
        });

        return NextResponse.json({ track }, { status: 201 });
    } catch (error) {
        // Clean up orphaned uploads if DB row creation failed
        if (uploadedAudioId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.audioBucketId,
                    fileId: uploadedAudioId,
                })
                .catch(() => undefined);
        }
        if (uploadedArtworkId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: uploadedArtworkId,
                })
                .catch(() => undefined);
        }
        console.error("Create track error:", error);
        return NextResponse.json(
            { error: "Failed to upload track." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    try {
        const formData = await request.formData();
        const parsed = trackUpdateSchema.safeParse({
            id: String(formData.get("id") ?? ""),
            title: String(formData.get("title") ?? ""),
            artistId: String(formData.get("artistId") ?? ""),
            albumId: String(formData.get("albumId") ?? "") || undefined,
            genre: String(formData.get("genre") ?? "") || undefined,
            status: String(formData.get("status") ?? "published"),
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid track update." },
                { status: 400 }
            );
        }

        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.tracks,
            rowId: parsed.data.id,
        });

        let nextArtworkFileId =
            typeof existing.artworkFileId === "string"
                ? existing.artworkFileId
                : undefined;
        const oldArtworkFileId = nextArtworkFileId;

        const artworkEntry = formData.get("artwork");
        if (artworkEntry instanceof File && artworkEntry.size > 0) {
            const imageError = validateImageFile(artworkEntry);
            if (imageError) {
                return NextResponse.json({ error: imageError }, { status: 400 });
            }
            const artBuffer = new Uint8Array(await artworkEntry.arrayBuffer());
            const artFile = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(artBuffer, artworkEntry.name),
            });
            nextArtworkFileId = artFile.$id;
        }

        const track = await auth.ctx.admin.tablesDB.updateRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.tracks,
            rowId: parsed.data.id,
            data: {
                title: parsed.data.title,
                artistId: parsed.data.artistId,
                albumId: parsed.data.albumId ?? null,
                genre: parsed.data.genre ?? "",
                status: parsed.data.status,
                artworkFileId: nextArtworkFileId ?? null,
            },
        });

        if (oldArtworkFileId && nextArtworkFileId !== oldArtworkFileId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: oldArtworkFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ track });
    } catch (error) {
        console.error("Update track error:", error);
        return NextResponse.json(
            { error: "Failed to update track." },
            { status: 500 }
        );
    }
}

export async function DELETE(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
        return NextResponse.json({ error: "Missing track id." }, { status: 400 });
    }

    try {
        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.tracks,
            rowId: id,
        });

        await auth.ctx.admin.tablesDB.deleteRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.tracks,
            rowId: id,
        });

        if (typeof existing.audioFileId === "string") {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.audioBucketId,
                    fileId: existing.audioFileId,
                })
                .catch(() => undefined);
        }

        if (typeof existing.artworkFileId === "string") {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: existing.artworkFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Delete track error:", error);
        return NextResponse.json(
            { error: "Failed to delete track." },
            { status: 500 }
        );
    }
}