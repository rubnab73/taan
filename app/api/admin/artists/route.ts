import { NextResponse } from "next/server";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { requireAdmin } from "@/lib/appwrite/admin-guard";
import { APPWRITE_CONFIG, TABLES } from "@/lib/appwrite/config";
import {
    artistSchema,
    artistUpdateSchema,
    validateImageFile,
} from "@/lib/validations/catalog";

export async function POST(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    try {
        const formData = await request.formData();
        const parsed = artistSchema.safeParse({
            name: String(formData.get("name") ?? ""),
            bio: String(formData.get("bio") ?? "") || undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid artist data." },
                { status: 400 }
            );
        }

        const imageEntry = formData.get("image");
        let imageFileId: string | undefined;

        if (imageEntry instanceof File && imageEntry.size > 0) {
            const fileError = validateImageFile(imageEntry);
            if (fileError) {
                return NextResponse.json({ error: fileError }, { status: 400 });
            }
            const buffer = new Uint8Array(await imageEntry.arrayBuffer());
            const uploaded = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(buffer, imageEntry.name),
            });
            imageFileId = uploaded.$id;
        }

        const artist = await auth.ctx.admin.tablesDB.createRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.artists,
            rowId: ID.unique(),
            data: {
                name: parsed.data.name,
                bio: parsed.data.bio,
                imageFileId,
                createdAt: new Date().toISOString(),
            },
        });

        return NextResponse.json({ artist }, { status: 201 });
    } catch (error) {
        console.error("Create artist error:", error);
        return NextResponse.json(
            { error: "Failed to create artist." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    try {
        const formData = await request.formData();
        const parsed = artistUpdateSchema.safeParse({
            id: String(formData.get("id") ?? ""),
            name: String(formData.get("name") ?? ""),
            bio: String(formData.get("bio") ?? "") || undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Invalid artist update." },
                { status: 400 }
            );
        }

        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.artists,
            rowId: parsed.data.id,
        });

        let nextImageFileId =
            typeof existing.imageFileId === "string" ? existing.imageFileId : undefined;
        const oldImageFileId = nextImageFileId;

        const imageEntry = formData.get("image");
        if (imageEntry instanceof File && imageEntry.size > 0) {
            const fileError = validateImageFile(imageEntry);
            if (fileError) {
                return NextResponse.json({ error: fileError }, { status: 400 });
            }
            const buffer = new Uint8Array(await imageEntry.arrayBuffer());
            const uploaded = await auth.ctx.admin.storage.createFile({
                bucketId: APPWRITE_CONFIG.artworkBucketId,
                fileId: ID.unique(),
                file: InputFile.fromBuffer(buffer, imageEntry.name),
            });
            nextImageFileId = uploaded.$id;
        }

        const artist = await auth.ctx.admin.tablesDB.updateRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.artists,
            rowId: parsed.data.id,
            data: {
                name: parsed.data.name,
                bio: parsed.data.bio ?? "",
                imageFileId: nextImageFileId ?? null,
            },
        });

        if (oldImageFileId && nextImageFileId !== oldImageFileId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: oldImageFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ artist });
    } catch (error) {
        console.error("Update artist error:", error);
        return NextResponse.json(
            { error: "Failed to update artist." },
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
        return NextResponse.json({ error: "Missing artist id." }, { status: 400 });
    }

    try {
        const existing = await auth.ctx.admin.tablesDB.getRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.artists,
            rowId: id,
        });

        await auth.ctx.admin.tablesDB.deleteRow({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: TABLES.artists,
            rowId: id,
        });

        const imageFileId =
            typeof existing.imageFileId === "string" ? existing.imageFileId : undefined;
        if (imageFileId) {
            await auth.ctx.admin.storage
                .deleteFile({
                    bucketId: APPWRITE_CONFIG.artworkBucketId,
                    fileId: imageFileId,
                })
                .catch(() => undefined);
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Delete artist error:", error);
        return NextResponse.json(
            { error: "Failed to delete artist." },
            { status: 500 }
        );
    }
}