/**
 * API Routes Configuration
 * KSVID Chat Application
 * Author: Kirety
 */

// Base server URL - change this based on your environment
// export const host = "https://kirety-ksvid-chat.onrender.com";
// For local development, uncomment the line below:
export const host = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// Authentication routes
export const registerRoute = `${host}/api/auth/register`;
export const loginRoute = `${host}/api/auth/login`;
export const setAvatarRoute = `${host}/api/auth/setAvatar`;
export const allUsersRoute = `${host}/api/auth/allusers`;

// Message routes
export const sendMessageRoute = `${host}/api/messages/addmsg`;
export const getMessagesRoute = `${host}/api/messages/getmsg`;

// File upload route
export const uploadFileRoute = `${host}/api/files/upload`;

export const groupsRoute = `${host}/api/groups`;
export const unreadRoute = `${host}/api/messages/unread`;
export const readMessagesRoute = `${host}/api/messages/read`;
export const logoutRoute = `${host}/api/auth/logout`;
export const callsRoute = `${host}/api/calls`;
