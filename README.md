# Taan

> Your music, your space.

A dark-first, personal music streaming web app inspired by Spotify. Built with Next.js, TypeScript, Astryx by Meta, Tailwind CSS, and Appwrite.

## Features

- **Continuous Audio Playback** — Root-mounted HTML5 audio engine stays alive across every route with play/pause, seek, previous/next, shuffle, repeat (`off` / `all` / `one`), volume, and mute. Resets cleanly on logout.
- **Audio Streaming Proxy** — Streams tracks via `/api/audio/[fileId]` with proper `audio/*` MIME types and HTTP `Range` support for smooth seeking.
- **Music Discovery** — Personalized home feed, Explore page with genre filters, live search, and dedicated Album & Artist pages.
- **Personal Library** — Auth-backed likes, Liked Songs collection, and playlists with create, edit, add/remove, reorder, and delete (enforced by per-user Appwrite row permissions).
- **Admin Dashboard (`/admin`)** — Server-verified via Appwrite JWT + `TAAN_ADMIN_USER_IDS`. Create, edit (with image replacement), publish/unpublish, and delete artists, albums, and tracks. Auto-detects track duration and extracts embedded cover art with `music-metadata`.
- **Custom Dark Theme** — Precompiled SSR-safe Astryx theme (`#121212`, `#181818`, `#242424`, `#1ED760`).

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Astryx, Tailwind CSS v4, Lucide React
- **State & Forms:** Zustand, TanStack Query, React Hook Form, Zod
- **Backend & Hosting:** Appwrite (Auth, `TablesDB`, Storage, Sites SSR)
- **Media & Testing:** `music-metadata`, Vitest

## Quick Start

```bash
git clone https://github.com/rubnab73/taan.git
cd taan
npm install
cp .env.example .env.local
```

1. Create an [Appwrite Cloud](https://cloud.appwrite.io) project with a Web platform for `localhost`, Email/Password auth enabled, and a **TablesDB** database with ID `taan`.
2. Create the `profiles` table (`userId`, `displayName`, `avatarFileId?`, `createdAt`) with a unique index on `userId` (`Any` read, `Users` create).
3. Create a server API key with read/write scopes for `tables`, `columns`, `indexes`, `rows`, `buckets`, `files`, and `users.read`.
4. Fill in `.env.local`:

```env
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://YOUR-REGION.cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=
NEXT_PUBLIC_APPWRITE_DATABASE_ID=taan
NEXT_PUBLIC_APPWRITE_AUDIO_BUCKET_ID=audio
NEXT_PUBLIC_APPWRITE_ARTWORK_BUCKET_ID=artwork
APPWRITE_API_KEY=
TAAN_ADMIN_USER_IDS=
```

5. Bootstrap the remaining tables and storage buckets, then start the app:

```bash
node --env-file=.env.local scripts/setup-appwrite.mjs
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Register an account, copy your User ID from Appwrite Auth into `TAAN_ADMIN_USER_IDS`, and restart `npm run dev` to access `/admin`.

## Scripts

```bash
npm run dev    # Start development server
npm run build  # Production build
npm test       # Run Vitest unit tests
npm run lint   # Run ESLint
```

## Deployment

Deploy as a **Next.js (SSR)** site on [Appwrite Sites](https://appwrite.io/docs/products/sites):

- **Install:** `npm install` · **Build:** `npm run build` · **Output:** `./.next`
- Add all environment variables from `.env.local` in Site Settings (mark `APPWRITE_API_KEY` as secret).
- Add the generated production domain under **Overview → Platforms → Web**.

## License

MIT for source code. Uploaded audio and artwork remain separate from the software license.
