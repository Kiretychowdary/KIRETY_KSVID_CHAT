# KSVID Chat

A React and Node.js chat app with MongoDB, Socket.IO, and Cloudinary uploads. The existing login screen is preserved; the chat, group, registration, avatar, and call screens use the shared design in `CHAT/src/styles/messenger.css`.

## Features

- Direct messages and persistent group conversations. A group creator selects 1–49 other registered users. Only members can view or send group messages. Group calls are not implemented.
- Live messages, typing indicators, unread counts, quoted replies, and sent/delivered/read states. Group messages show a full Read state when every recipient has read them.
- Voice and video calls for direct conversations, photo/file uploads up to 10 MB, an in-app photo viewer, emoji, message search, and shared-media details.
- Favorite conversations, local drafts per conversation, and a light/dark theme. These preferences stay in the current browser and do not sync across devices.
- Seven-day server sessions. API requests and socket connections require a valid session, and logout revokes it. Users must log in again after upgrading from the earlier version.

## Run locally

Use Node.js 20 or newer. You need a running MongoDB instance or an Atlas connection string. The frontend is served by Vite on port 5174 and the backend defaults to port 5000.

1. In `server`, run `Copy-Item .env.example .env` if `.env` does not exist. Set `MONGODB_URL` and the Cloudinary variables in `.env`. Never commit this file. Start with `npm install` and `npm run dev`.
2. In another terminal, enter `CHAT`. Run `Copy-Item .env.example .env` if needed, set `VITE_API_URL=http://localhost:5000`, then run `npm install` and `npm run dev`.
3. Open `http://localhost:5174`. Register at least two users to test direct chats. Create a group with the + button beside Messages. Use a second browser or private window to test messaging between users.

The server starts listening only after MongoDB connects. If it exits, check `MONGODB_URL`, database/network access, and Atlas IP allowlisting. Cloudinary credentials are needed for uploads; ordinary text messaging works without them. Browser camera and microphone access require localhost or HTTPS.

## Project layout

- `CHAT/src/pages`: login, registration, avatar selection, chat workspace.
- `CHAT/src/components`: conversations, message composer, groups, photo viewer, calls, shared UI.
- `CHAT/src/utils`: API routes, authenticated HTTP client, attachment parsing.
- `server/model`: users, sessions, groups, and messages.
- `server/controllers` and `server/routes`: authentication, conversations, groups, and uploads.
- `server/realtime.js`: authenticated socket events for typing, calls, and delivery receipts.
- `server/services/conversations.js`: conversation access, message projection, broadcasts, and receipts.

## Checks

- `cd CHAT; npm run lint; npm run build`
- `cd server; npm test` runs upload tests. Database integration tests run only when `TEST_MONGODB_URL` points to a disposable **local** `ksvid_test` database. Never point tests at Atlas or production.
- Direct and group flows were exercised in two headless Edge sessions backed by a disposable local MongoDB instance: live delivery, replies, typing, unread counts, group membership, read receipts, refresh, and a 390px mobile layout. Cloudinary and real voice/video connections were not exercised.

## Important limitations

This is not a complete WhatsApp replacement. Group calls, push notifications, end-to-end encryption, device sync, message deletion/editing, and large-history pagination are not implemented. File URLs are stored in message text; structured attachment metadata and private upload authorization would be needed before sensitive file sharing. Voice/video calls still need TURN service configuration and real device/network testing. Rate limits and an abuse policy are also needed for a public deployment.

The earlier Cloudinary API secret and MongoDB password were exposed in the project or conversation. Rotate both credentials. `server/.env` was removed from Git tracking while retaining the local file, but previously committed secrets remain in Git history. Set fresh credentials before deploying. Deploy frontend and backend together because the authenticated API and socket event formats changed.
