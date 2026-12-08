# KSVID Chat Application

## Interface redesign

Additional workspace features:

- Light/dark toggle in the top bar, with the selected theme remembered in this browser.
- Favorite conversations: star people, keep them at the top, and use the Favorites filter.
- Text drafts saved on this device per account and conversation, restored after navigation or refresh, and cleared after successful sending. Attachments must be selected again after leaving a conversation.
- In-app photo viewer from message previews and the shared-photo panel, with zoom, previous/next controls, arrow-key navigation, Escape to close, and an original-image link.

Favorites and drafts are local browser preferences; they do not sync across devices. Their persistence, filtering, send clearing, and photo-viewer interactions were checked with isolated browser fixtures alongside the existing UI checks.

The login page is preserved. The rest of the interface uses a scoped blue-and-slate design system in `CHAT/src/styles/messenger.css`, shared `Brand`, `Avatar`, and native `Dialog` components, and dedicated message/composer components.

- Chat workspace: searchable contacts, connection status, mobile conversation navigation, and profile controls.
- Conversations: searchable history, date separators, message timestamps, photo previews, audio/video players, upload progress, retained drafts after failures, and a shared-media details panel.
- Onboarding: redesigned registration and an avatar picker with preview, shuffle, and skip actions.
- Calls: matching voice/video dialogs, media controls, and explicit permission/connection feedback.
- Performance: chat, registration, avatar selection, emoji, and calling load in separate bundles. The large welcome GIF is replaced with lightweight CSS artwork.

The redesign was checked in headless Edge with isolated API fixtures, including desktop and 320/390/768px layouts. Fixture checks cover search, message send/retry, attachments, emoji, call permission errors, profile dialogs, avatar saving, registration, and navigation. These checks do not establish live two-device call connectivity or replace the production-readiness work below.

## Review status — December 8, 2026

This is a one-to-one chat prototype, not a production-ready messenger. The review covered the frontend pages and components, routing, styles, socket events, API controllers, database models, uploads, and voice/video signaling. No live service was deployed or modified.

| Area | Result and remaining work |
| --- | --- |
| Registration and navigation | Fixed the registration response field, added `/login` and a fallback route, and handled malformed saved user data on the chat page. |
| Authentication and privacy | **Release blocker:** password checking exists, but protected HTTP routes and sockets do not authenticate the caller. Client-supplied IDs can be impersonated. Add server sessions or verified tokens, ownership checks, and rate limits before real use. |
| Direct messaging | Added sender information to socket messages, conversation filtering, listener cleanup, history cancellation protection, and history/live-message deduplication using message IDs. Failed sends retain the draft. Delivery still depends on the client emitting after persistence; server-driven delivery and reconnect recovery are needed. |
| Groups | **Not implemented.** There is no group model, membership API, group UI, or group authorization. The message schema explicitly requires two participants. Group calls are also absent. |
| Voice and video | Replaced duplicated implementations with `CallSession`. Incoming offers survive answering; listeners and media tracks are cleaned up; permission and connection errors are displayed. Still requires a two-device test, TURN configuration, and a server-managed call/session lifecycle for reliable production use. |
| Photos and files | Added a 10 MB limit, unique temporary filenames, cleanup after provider failures, and corrected the audio resource type. Files still use text-encoded Cloudinary URLs; structured attachment metadata, access controls, file inspection, and retention rules remain work. |
| Avatars and contacts | Restored avatar display, keyboard-accessible contact buttons, consistent branding, and visible logout. Avatar saving has validation and error feedback. |
| Layout and accessibility | Removed conflicting global theme styles and page-wide scrolling restrictions. Simplified the mobile chat panels and incoming-call dialog, added focus indicators and reduced-motion support. Visual testing, focus trapping, and screen-reader testing remain required. |
| Structure and scale | Frontend pages/components and backend routes/controllers/models are separated. Calling now shares one lifecycle. Centralized authentication, typed request contracts, paginated histories/contacts, unread state, and removal of unused `_clean` duplicates should follow. |
| Performance | Production build succeeds but reports a large JavaScript bundle. Lazy-load calling/emoji features and replace the large welcome GIF before optimizing for mobile networks. |

### Configuration after the review

- Copy `server/.env.example` to `server/.env` and provide MongoDB and Cloudinary values.
- **Rotate the previously committed Cloudinary secret.** Removing it from current code does not remove it from Git history or revoke it.
- Copy `CHAT/.env.example` to `CHAT/.env`; set `VITE_API_URL` to the backend URL. Rebuild the frontend after changing it.
- Deploy frontend and backend together: the `msg-receive` event now includes sender and message ID fields.
- Use a Node version supported by the installed dependencies; the upload tests require Node 20 or newer. The old Node 14 prerequisite below is outdated.
- `server`: `npm start` runs Node; `npm run dev` runs nodemon; `npm test` runs upload integration tests with a mocked Cloudinary provider.

### Verification and limits

Frontend ESLint and the Vite production build passed during the review. Four backend upload tests passed: successful audio upload/cleanup, failed upload/cleanup, oversized attachment rejection, and missing-file rejection. These tests make no real Cloudinary uploads.

Live MongoDB flows, two-user messaging, actual Cloudinary uploads, camera/microphone calls, cross-network connectivity, and visual browser/device behavior have **not** been validated. Before release, test registration, refresh/logout, rapid conversation switching, send failures, upload retries, accept/decline/end calls, denied media permissions, offline recipients, and phone-sized screens with two separate accounts.

A real-time chat application built with React.js frontend and Node.js/Express backend, using Socket.io for real-time messaging and MongoDB for data storage.

## 🚀 Features

- **Real-time messaging** with Socket.io
- **User authentication** (Register/Login)
- **User avatar system** (optional)
- **Responsive design** for mobile and desktop
- **Professional UI/UX** with styled-components
- **Secure password hashing** with bcrypt
- **MongoDB database** for data persistence
- **CORS enabled** for cross-origin requests

## 🛠️ Tech Stack

### Frontend
- React.js
- React Router DOM
- Styled Components
- Socket.io Client
- Axios
- React Toastify
- Multiavatar

### Backend
- Node.js
- Express.js
- Socket.io
- MongoDB with Mongoose
- bcrypt for password hashing
- CORS middleware
- dotenv for environment variables

## 📁 Project Structure

```
KIRETY_KSVID_CHAT/
├── CHAT/                          # Frontend (React)
│   ├── public/
│   ├── src/
│   │   ├── assets/               # Images and static files
│   │   ├── components/           # Reusable React components
│   │   │   ├── ChatContainer.jsx
│   │   │   ├── ChatInput.jsx
│   │   │   ├── Contacts.jsx
│   │   │   ├── Logout.jsx
│   │   │   └── Message.jsx
│   │   ├── pages/               # Page components
│   │   │   ├── Chat.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── SetAvatar.jsx
│   │   ├── utils/               # Utility functions
│   │   │   └── APIRoutes.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── server/                       # Backend (Node.js)
    ├── controllers/              # Route controllers
    │   ├── messagesController.js
    │   └── userController.js
    ├── model/                   # Database models
    │   ├── messageModel.js
    │   └── userModel.js
    ├── routes/                  # API routes
    │   ├── messagesRoutes.js
    │   └── userRoutes.js
    ├── index.js                 # Server entry point
    └── package.json
```

## ⚙️ Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB database
- Git

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Kiretychowdary/KIRETY_KSVID_CHAT.git
   cd KIRETY_KSVID_CHAT/server
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment variables**
   Create a `.env` file in the server directory:
   ```env
   MONGODB_URL=your_mongodb_connection_string
   PORT=5000
   ```

4. **Start the server**
   ```bash
   npm start
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd ../CHAT
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Update API configuration**
   In `src/utils/APIRoutes.js`, update the host URL:
   ```javascript
   // For local development
   export const host = "http://localhost:5000";

   // For production
   export const host = "https://your-deployed-backend-url.com";
   ```

4. **Start the frontend**
   ```bash
   npm run dev
   ```

## 🌐 API Endpoints

### Authentication Routes
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/setAvatar/:id` - Set user avatar
- `GET /api/auth/allusers/:id` - Get all users except current user

### Message Routes
- `POST /api/messages/addmsg` - Send new message
- `POST /api/messages/getmsg` - Get messages between two users

## 🔧 Configuration

### Environment Variables
- `MONGODB_URL` - MongoDB connection string
- `PORT` - Server port (default: 5000)

### CORS Configuration
The server is configured to accept requests from:
- `https://nmkrspvlidata.netlify.app` (production)
- `http://localhost:5173` (development)

## 📱 Features Overview

### User Authentication
- Secure user registration and login
- Password hashing with bcrypt
- Input validation and error handling

### Real-time Chat
- Instant messaging with Socket.io
- Online user tracking
- Message history persistence

### Avatar System
- Optional user avatar selection
- Multiavatar integration for default avatars
- Avatar can be skipped (users go directly to chat)

### Responsive Design
- Mobile-first approach
- Professional UI with smooth animations
- Toast notifications for user feedback

## 🚀 Deployment

### Backend Deployment (Render/Heroku)
1. Create a new service on your hosting platform
2. Connect your GitHub repository
3. Set environment variables
4. Deploy the `server` directory

### Frontend Deployment (Netlify/Vercel)
1. Create a new site from your repository
2. Set build directory to `CHAT`
3. Update API routes to point to deployed backend
4. Deploy

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add proper documentation
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 👨‍💻 Author

**Kirety**
- GitHub: [@Kiretychowdary](https://github.com/Kiretychowdary)

## 🔗 Live Demo

- **Frontend**: [https://nmkrspvlidata.netlify.app](https://nmkrspvlidata.netlify.app)
- **Backend**: [https://kirety-ksvid-chat.onrender.com](https://kirety-ksvid-chat.onrender.com)

---

## 📋 Development Notes

### Code Quality
- Clean, readable code with proper comments
- Consistent naming conventions
- Error handling and validation
- Professional file structure

### Security Features
- Password hashing with salt rounds
- Input validation and sanitization
- CORS protection
- Environment variable security

### Performance Optimizations
- Database indexing for better query performance
- Efficient Socket.io event handling
- Optimized frontend bundle with Vite
- Proper error boundaries and loading states

---

**Built with ❤️ by Kirety for the KSVID Chat community**
