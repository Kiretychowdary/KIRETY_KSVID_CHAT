# Android release preparation

The current project is a responsive web application. It does not yet contain an
Android project or a signed Android App Bundle, so it cannot be uploaded to
Google Play as it stands.

## Before creating the Android package

1. Deploy the frontend and API to HTTPS origins. Set `VITE_API_URL` to the
   public HTTPS API URL at build time. Allow the deployed frontend origin in
   `server/app.js` and `server/realtime.js`.
2. Rotate the MongoDB password previously shared in chat and keep the new
   connection string only in the server environment. Never include it in the
   frontend build or an Android package.
3. Configure a production TURN server for WebRTC. The current peer connection
   can fail on mobile networks and restrictive NATs without TURN.
4. Run the frontend and backend tests against a test MongoDB database. The
   database integration tests skip when no test database is configured.
5. Test sign in, groups, photos, audio and video calls, call history, session
   expiry, and Android camera/microphone permissions on real Android devices.
6. Wrap the deployed app with an Android WebView or Trusted Web Activity,
   provide launcher icons, signing key, privacy policy, store listing, and
   generate an Android App Bundle. Review current Google Play requirements
   immediately before submission.

Call history saves participants, call type, status, and timestamps in MongoDB.
It does not record audio or video content.
