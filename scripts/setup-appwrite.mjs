import {
    Client,
    OrderBy,
    Permission,
    Role,
    Storage,
    TablesDB,
    TablesDBIndexType,
} from "node-appwrite";

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "taan";
const audioBucketId = process.env.NEXT_PUBLIC_APPWRITE_AUDIO_BUCKET_ID || "audio";
const artworkBucketId =
    process.env.NEXT_PUBLIC_APPWRITE_ARTWORK_BUCKET_ID || "artwork";
const apiKey = process.env.APPWRITE_API_KEY;

if (!endpoint || !projectId || !apiKey) {
    console.error(
        "Missing env vars. Ensure NEXT_PUBLIC_APPWRITE_ENDPOINT, NEXT_PUBLIC_APPWRITE_PROJECT_ID, and APPWRITE_API_KEY are set in .env.local."
    );
    process.exit(1);
}

const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

const tablesDB = new TablesDB(client);
const storage = new Storage(client);

async function ignoreConflict(label, fn) {
    try {
        await fn();
        console.log(`✓ Created: ${label}`);
    } catch (error) {
        if (error?.code === 409) {
            console.log(`• Exists:  ${label}`);
            return;
        }
        console.error(`✗ Failed:  ${label}`);
        console.error(error?.message || error);
        process.exit(1);
    }
}

async function createColumn(tableId, col) {
    const label = `${tableId}.${col.key}`;
    await ignoreConflict(label, async () => {
        if (col.type === "string") {
            await tablesDB.createStringColumn({
                databaseId,
                tableId,
                key: col.key,
                size: col.size,
                required: col.required,
            });
        } else if (col.type === "integer") {
            await tablesDB.createIntegerColumn({
                databaseId,
                tableId,
                key: col.key,
                required: col.required,
                min: col.min,
                max: col.max,
            });
        } else if (col.type === "datetime") {
            await tablesDB.createDatetimeColumn({
                databaseId,
                tableId,
                key: col.key,
                required: col.required,
            });
        } else if (col.type === "boolean") {
            await tablesDB.createBooleanColumn({
                databaseId,
                tableId,
                key: col.key,
                required: col.required,
            });
        }
    });
}

async function createIndexWithRetry(tableId, idx) {
    const label = `${tableId} index ${idx.key}`;
    for (let attempt = 1; attempt <= 10; attempt++) {
        try {
            await tablesDB.createIndex({
                databaseId,
                tableId,
                key: idx.key,
                type: idx.type,
                columns: idx.columns,
                orders: idx.columns.map(() => OrderBy.Asc),
            });
            console.log(`✓ Created: ${label}`);
            return;
        } catch (error) {
            if (error?.code === 409) {
                console.log(`• Exists:  ${label}`);
                return;
            }
            if (attempt < 10) {
                await new Promise((r) => setTimeout(r, 1500));
                continue;
            }
            console.error(`✗ Failed:  ${label}`);
            console.error(error?.message || error);
            process.exit(1);
        }
    }
}

const schema = [
    {
        id: "artists",
        name: "Artists",
        permissions: [Permission.read(Role.any())],
        rowSecurity: false,
        columns: [
            { key: "name", type: "string", size: 120, required: true },
            { key: "bio", type: "string", size: 2000, required: false },
            { key: "imageFileId", type: "string", size: 64, required: false },
            { key: "createdAt", type: "datetime", required: true },
        ],
        indexes: [],
    },
    {
        id: "albums",
        name: "Albums",
        permissions: [Permission.read(Role.any())],
        rowSecurity: false,
        columns: [
            { key: "title", type: "string", size: 160, required: true },
            { key: "artistId", type: "string", size: 64, required: true },
            { key: "coverFileId", type: "string", size: 64, required: false },
            { key: "releaseDate", type: "datetime", required: false },
            { key: "createdAt", type: "datetime", required: true },
        ],
        indexes: [
            { key: "idx_artistId", type: TablesDBIndexType.Key, columns: ["artistId"] },
        ],
    },
    {
        id: "tracks",
        name: "Tracks",
        permissions: [Permission.read(Role.any())],
        rowSecurity: false,
        columns: [
            { key: "title", type: "string", size: 160, required: true },
            { key: "artistId", type: "string", size: 64, required: true },
            { key: "albumId", type: "string", size: 64, required: false },
            { key: "audioFileId", type: "string", size: 64, required: true },
            { key: "artworkFileId", type: "string", size: 64, required: false },
            { key: "durationSeconds", type: "integer", required: true, min: 0, max: 86400 },
            { key: "genre", type: "string", size: 60, required: false },
            { key: "status", type: "string", size: 20, required: true },
            { key: "createdAt", type: "datetime", required: true },
        ],
        indexes: [
            { key: "idx_status", type: TablesDBIndexType.Key, columns: ["status"] },
            { key: "idx_artistId", type: TablesDBIndexType.Key, columns: ["artistId"] },
            { key: "idx_albumId", type: TablesDBIndexType.Key, columns: ["albumId"] },
        ],
    },
    {
        id: "playlists",
        name: "Playlists",
        permissions: [Permission.create(Role.users())],
        rowSecurity: true,
        columns: [
            { key: "userId", type: "string", size: 64, required: true },
            { key: "name", type: "string", size: 120, required: true },
            { key: "description", type: "string", size: 500, required: false },
            { key: "coverFileId", type: "string", size: 64, required: false },
            { key: "isPublic", type: "boolean", required: true },
            { key: "createdAt", type: "datetime", required: true },
            { key: "updatedAt", type: "datetime", required: true },
        ],
        indexes: [
            { key: "idx_userId", type: TablesDBIndexType.Key, columns: ["userId"] },
        ],
    },
    {
        id: "playlist_tracks",
        name: "Playlist Tracks",
        permissions: [Permission.create(Role.users())],
        rowSecurity: true,
        columns: [
            { key: "playlistId", type: "string", size: 64, required: true },
            { key: "trackId", type: "string", size: 64, required: true },
            { key: "position", type: "integer", required: true, min: 0, max: 100000 },
            { key: "addedAt", type: "datetime", required: true },
        ],
        indexes: [
            {
                key: "idx_playlistId",
                type: TablesDBIndexType.Key,
                columns: ["playlistId"],
            },
        ],
    },
    {
        id: "likes",
        name: "Likes",
        permissions: [Permission.create(Role.users())],
        rowSecurity: true,
        columns: [
            { key: "userId", type: "string", size: 64, required: true },
            { key: "trackId", type: "string", size: 64, required: true },
            { key: "createdAt", type: "datetime", required: true },
        ],
        indexes: [
            {
                key: "idx_user_track",
                type: TablesDBIndexType.Unique,
                columns: ["userId", "trackId"],
            },
        ],
    },
];

async function run() {
    console.log(`Setting up Appwrite database "${databaseId}"...\n`);

    for (const table of schema) {
        await ignoreConflict(`table ${table.id}`, async () => {
            await tablesDB.createTable({
                databaseId,
                tableId: table.id,
                name: table.name,
                permissions: table.permissions,
                rowSecurity: table.rowSecurity,
            });
        });

        for (const col of table.columns) {
            await createColumn(table.id, col);
        }

        for (const idx of table.indexes) {
            await createIndexWithRetry(table.id, idx);
        }

        console.log("");
    }

    console.log("Setting up Storage buckets...\n");

    await ignoreConflict(`bucket ${audioBucketId}`, async () => {
        await storage.createBucket({
            bucketId: audioBucketId,
            name: "Audio",
            permissions: [Permission.read(Role.any())],
            fileSecurity: false,
            enabled: true,
            maximumFileSize: 25 * 1024 * 1024, // 25 MB
            allowedFileExtensions: ["mp3", "m4a", "wav", "ogg", "flac"],
        });
    });

    await ignoreConflict(`bucket ${artworkBucketId}`, async () => {
        await storage.createBucket({
            bucketId: artworkBucketId,
            name: "Artwork",
            permissions: [Permission.read(Role.any())],
            fileSecurity: false,
            enabled: true,
            maximumFileSize: 5 * 1024 * 1024, // 5 MB
            allowedFileExtensions: ["jpg", "jpeg", "png", "webp"],
        });
    });

    console.log("\n✅ Appwrite setup complete!");
}

run();