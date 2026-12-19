import { NextResponse } from "next/server";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { requireAdmin } from "@/lib/appwrite/admin-guard";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import {
    albumSchema,
    albumUpdateSchema,
    validateImageFile,
} from "@/lib/validations/catalog";

export async function POST(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    try {
        const formData = await request.formData();
        const rawReleaseDate = String(formData.get("releaseDate") ?? "").trim();

        const parsed = albumSchema.safeParse({
            title: String(formData.get("title") ?? ""),
            artistId: String(formData.get("artistId") ?? ""),
            releaseDate: rawReleaseDate || undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid album data." },
                { status: 400 }
            );
        }

        const coverEntry = formData.get("cover");
        let coverFileId: string | undefined;

        if (coverEntry instanceof File && coverEntry.size > 0) {
            const fileError = validateImageFile(coverEntry);
            if (fileError) {
                return NextResponse.json({ error: fileError }, { status: 400 });
            }
            const buffer = new Uint8Array(await coverEntry.arrayBuffer());
            const uploaded = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(buffer, coverEntry.name),
            });
            coverFileId = uploaded.$id;
        }

        const album = await auth.ctx.admin.tablesDB.createRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.albums,
            rowId: ID.unique(),
            data: {
                title: parsed.data.title,
                artistId: parsed.data.artistId,
                coverFileId,
                releaseDate: parsed.data.releaseDate
                    ? new Date(parsed.data.releaseDate).toISOString()
                    : undefined,
                createdAt: new Date().toISOString(),
            },
        });

        return NextResponse.json({ album }, { status: 201 });
    } catch (error) {
        console.error("Create album error:", error);
        return NextResponse.json(
            { error: "Failed to create album." },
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
        return NextResponse.json({ error: "Missing album id." }, { status: 400 });
    }

    try {
        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.albums,
            rowId: id,
        });

        await auth.ctx.admin.tablesDB.deleteRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.albums,
            rowId: id,
        });

        const coverFileId =
            typeof existing.coverFileId === "string" ? existing.coverFileId : undefined;
        if (coverFileId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: coverFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Delete album error:", error);
        return NextResponse.json(
            { error: "Failed to delete album." },
            { status: 500 }
        );
    }
}


export async function PATCH(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    try {
        const formData = await request.formData();
        const rawReleaseDate = String(formData.get("releaseDate") ?? "").trim();

        const parsed = albumUpdateSchema.safeParse({
            id: String(formData.get("id") ?? ""),
            title: String(formData.get("title") ?? ""),
            artistId: String(formData.get("artistId") ?? ""),
            releaseDate: rawReleaseDate || undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid album update." },
                { status: 400 }
            );
        }

        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.albums,
            rowId: parsed.data.id,
        });

        let nextCoverFileId =
            typeof existing.coverFileId === "string" ? existing.coverFileId : undefined;
        const oldCoverFileId = nextCoverFileId;

        const coverEntry = formData.get("cover");
        if (coverEntry instanceof File && coverEntry.size > 0) {
            const fileError = validateImageFile(coverEntry);
            if (fileError) {
                return NextResponse.json({ error: fileError }, { status: 400 });
            }
            const buffer = new Uint8Array(await coverEntry.arrayBuffer());
            const uploaded = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(buffer, coverEntry.name),
            });
            nextCoverFileId = uploaded.$id;
        }

        const album = await auth.ctx.admin.tablesDB.updateRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.albums,
            rowId: parsed.data.id,
            data: {
                title: parsed.data.title,
                artistId: parsed.data.artistId,
                coverFileId: nextCoverFileId ?? null,
                releaseDate: parsed.data.releaseDate
                    ? new Date(parsed.data.releaseDate).toISOString()
                    : null,
            },
        });

        if (oldCoverFileId && nextCoverFileId !== oldCoverFileId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: oldCoverFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ album });
    } catch (error) {
        console.error("Update album error:", error);
        return NextResponse.json(
            { error: "Failed to update album." },
            { status: 500 }
        );
    }
}