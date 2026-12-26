# Taan — Your music, your space.

A dark-first, personal music streaming web application built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Astryx by Meta**, **Tailwind CSS v4**, and **Appwrite (TablesDB, Auth, Storage, Sites)**.

Inspired by modern streaming platforms like Spotify, Taan pairs seamless cross-page audio playback with personal libraries, playlists, favorites, and a server-verified administrator dashboard.

---

## Features

- **Authentication & Profiles** — Email/password registration, login, logout, persistent sessions, and editable user profiles backed by Appwrite Auth and `TablesDB`.
- **Seamless Persistent Music Player** — A single root-mounted `<AudioEngine />` stays alive across **every route** (including `/admin`, `/login`, and `/register`) with play/pause, previous/next, seeking, volume/mute, shuffle, and repeat (`off` / `all` / `one`). Resets cleanly on logout.
- **Audio Streaming Proxy** — Streams tracks through `/api/audio/[fileId]` with proper `audio/*` MIME types (including `.m4a` → `audio/mp4`) and full HTTP `Range` byte-seeking support.
- **Music Discovery** — Personalized Home page, Explore page with genre filtering, live Search across songs/artists/albums/genres, plus Album and Artist detail pages.
- **Personal Library & Likes** — Like/unlike tracks (enforced unique per user/track), view Liked Songs, create/rename/delete playlists, add/remove tracks, and reorder tracks with per-user row-level Appwrite permissions.
- **Server-Verified Admin Dashboard (`/admin`)** — Protected by Appwrite JWT verification against `TAAN_ADMIN_USER_IDS`. Create, edit (with modal dialogs and artwork replacement), publish/unpublish, and delete artists, albums, and tracks. Automatically extracts embedded cover art from uploaded audio files with `music-metadata` (and auto-detects track duration).
- **Custom Dark-First Theme** — Built on Astryx's `neutral` theme extended into a precompiled SSR-safe `taan` theme (`#121212`, `#181818`, `#242424`, `#1ED760`).

---

## Tech Stack

| Category | Technology |
|---|---|
| Framework | Next.js `16.5.3` (App Router, Turbopack, SSR) |
| Language | TypeScript `5` |
| UI Library | React `19.3.1` |
| Design System | Astryx (`@astryxdesign/core` `0.7.29`, `@stylexjs/stylex`) |
| Styling | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) |
| Icons | Lucide React |
| Backend | Appwrite (`TablesDB`, Auth, Storage) — `appwrite` `30.x` & `node-appwrite` `33.x` |
| State & Data | Zustand `5`, TanStack Query `5` |
| Forms & Validation | React Hook Form `7`, Zod `4` |
| Audio Metadata | `music-metadata` `13` |
| Testing | Vitest `5` |
| Hosting | Appwrite Sites (SSR) |

---

## Routes & API Endpoints

### Pages

| Route | Purpose |
|---|---|
| `/` | Home discovery feed (greeting, recently added tracks, featured albums, artists) |
| `/explore` | Full catalog with Tracks / Albums / Artists tabs and genre filter |
| `/search` | Live search across songs, artists, albums, and genres |
| `/album/[id]` | Album details, artwork, and tracklist |
| `/artist/[id]` | Artist profile, bio, tracks, and albums |
| `/library` | User library and playlist creation |
| `/liked` | Saved favorite tracks |
| `/playlist/[id]` | Playlist details, track management, reordering, editing, and deletion |
| `/profile` | View and update display name, sign out |
| `/login` | Sign in |
| `/register` | Create an account |
| `/admin` | Admin dashboard (artists, albums, track upload/edit/delete) |

### API Routes

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/audio/[fileId]` | `GET` | Streams audio from Appwrite Storage with proper MIME type and `Range` support |
| `/api/admin/me` | `GET` | Verifies admin access via Appwrite JWT |
| `/api/admin/artists` | `POST`, `PATCH`, `DELETE` | Manage artists (and optional image upload/replacement) |
| `/api/admin/albums` | `POST`, `PATCH`, `DELETE` | Manage albums (and optional cover upload/replacement) |
| `/api/admin/tracks` | `POST`, `PATCH`, `DELETE` | Upload tracks (auto-extracts embedded cover art), edit metadata/status, delete |

---

## Project Structure

```text
taan/
├── app/
│   ├── (auth)/              # login, register (centered auth layout)
│   ├── (main)/              # home, explore, search, library, liked, profile, album/[id], artist/[id], playlist/[id]
│   ├── admin/               # admin dashboard page
│   ├── api/
│   │   ├── admin/           # JWT-verified admin API routes (me, artists, albums, tracks)
│   │   └── audio/[fileId]/  # audio streaming proxy with MIME & Range headers
│   ├── layers.css           # explicit CSS @layer order (imported first for Turbopack)
│   ├── globals.css          # Tailwind v4 + Astryx + compiled taan theme CSS
│   └── layout.tsx           # root layout mounting AppProviders
├── components/
│   ├── admin/               # AdminDashboard (tabs + edit dialogs)
│   ├── layout/              # TaanShell (AppShell + collapsible SideNav + footer)
│   ├── music/               # TrackList, AlbumCard, ArtistCard, LikeButton
│   ├── player/              # AudioEngine (root <audio>) & GlobalPlayer (controls)
│   └── providers/           # AppProviders (QueryClient, Theme, LinkProvider, AuthProvider, AudioEngine)
├── lib/
│   ├── appwrite/            # config, browser client, server client, admin JWT guard, media URLs
│   ├── utils/               # formatting helpers
│   └── validations/         # Zod schemas for auth & catalog
├── scripts/
│   └── setup-appwrite.mjs   # idempotent Appwrite TablesDB & Storage bucket bootstrap script
├── services/                # auth-services, catalog-service, admin-service, library-service
├── stores/                  # player-store (Zustand)
├── themes/taan/             # custom Astryx theme source + built CSS/JS artifacts
├── tests/                   # Vitest unit tests
└── types/                   # TypeScript types for TablesDB rows & PlayableTrack
```

---

## Architecture Highlights

- **Uninterrupted Playback Across Routes:** `<AudioEngine />` is mounted once inside `AppProviders` (`app/layout.tsx`), and Astryx's `<LinkProvider component={NextLink}>` routes every Astryx link/button through Next.js client-side navigation.
- **File ID Storage Strategy:** Only Appwrite Storage file IDs are stored in `TablesDB`. Audio URLs resolve to `/api/audio/[fileId]` and artwork URLs are constructed dynamically via `lib/appwrite/media.ts`, keeping storage providers easy to swap later (e.g., to Cloudflare R2).
- **Server-Side Admin Authorization:** Admin mutations require an `Authorization: Bearer <jwt>` obtained from `account.createJWT()`. The server verifies the JWT with Appwrite and checks membership in `TAAN_ADMIN_USER_IDS` before executing writes with the server-only `APPWRITE_API_KEY`.
- **Idempotent Database Setup:** `scripts/setup-appwrite.mjs` creates the `artists`, `albums`, `tracks`, `playlists`, `playlist_tracks`, and `likes` tables, indexes, and the `audio` / `artwork` storage buckets safely (skipping resources that already exist).

---

## Getting Started

### Prerequisites

- Node.js 22+ (tested on Node 24)
- npm
- An [Appwrite Cloud](https://cloud.appwrite.io) project (using **TablesDB**)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Appwrite Console

1. Create a project in Appwrite Cloud.
2. Add a **Web Platform** with hostname `localhost`.
3. Under **Auth → Settings**, confirm **Email/Password** is enabled.
4. Under **Databases**, create a **TablesDB** database with ID `taan`.
5. Inside `taan`, create a **`profiles`** table (ID: `profiles`) with:
   - `userId` (`string`, size `64`, required, **Unique** index `idx_userId`)
   - `displayName` (`string`, size `100`, required)
   - `avatarFileId` (`string`, size `64`, optional)
   - `createdAt` (`datetime`, required)
   - Permissions: `Any` → Read, `Users` → Create
6. Under **Overview → API Keys**, create a server API key with scopes:
   - `users.read`
   - `tables.read`, `tables.write`, `columns.read`, `columns.write`, `indexes.read`, `indexes.write`, `rows.read`, `rows.write`
   - `buckets.read`, `buckets.write`, `files.read`, `files.write`

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```env
# Appwrite public configuration
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://YOUR-REGION.cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=
NEXT_PUBLIC_APPWRITE_DATABASE_ID=taan
NEXT_PUBLIC_APPWRITE_AUDIO_BUCKET_ID=audio
NEXT_PUBLIC_APPWRITE_ARTWORK_BUCKET_ID=artwork

# Server-only configuration (never expose to browser)
APPWRITE_API_KEY=
TAAN_ADMIN_USER_IDS=
```

### 4. Bootstrap Tables & Storage Buckets

```bash
node --env-file=.env.local scripts/setup-appwrite.mjs
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Register an account at `/register`, copy your user ID from **Appwrite Console → Auth → Users**, add it to `TAAN_ADMIN_USER_IDS` in `.env.local`, and restart `npm run dev` to unlock `/admin`.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests |
| `npx astryx theme build themes/taan/taanTheme.ts` | Rebuild the custom Astryx theme artifacts |
| `npx astryx doctor --built .next` | Run Astryx diagnostics on the production build |

---

## Deployment (Appwrite Sites — SSR)

1. Push the repository to GitHub (`main` branch).
2. In Appwrite Console, open **Sites → Create site** and connect the repository.
3. Configure build settings:
   - **Framework:** Next.js (SSR — do **not** use static export)
   - **Install command:** `npm install`
   - **Build command:** `npm run build`
   - **Output directory:** `./.next`
4. Add all 7 environment variables from `.env.local` in **Settings → Environment variables** (mark `APPWRITE_API_KEY` as secret).
5. After deployment, add the generated production domain (without `https://`) under **Overview → Platforms → Web** so browser authentication and CORS work properly.

---

## Security

- Never commit `.env.local` or expose `APPWRITE_API_KEY` to client code.
- Admin writes verify the caller's Appwrite JWT and `TAAN_ADMIN_USER_IDS` membership on the server before using privileged credentials.
- Personal `likes`, `playlists`, and `playlist_tracks` rows use per-user Appwrite row permissions (`Role.user(userId)`).
- Uploaded audio and artwork files are validated by type, extension, and size before storage.

---

## License

Source code is licensed under the MIT License. Audio files, album artwork, and other media assets are separate from the software license and remain the property of their respective rights holders.
