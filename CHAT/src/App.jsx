/**
 * KSVID Chat Application - Main App Component
 * Handles routing and navigation for the chat application
 * Author: Kirety
 */

import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import "./styles/messenger.css";

// Import components
import Login from "./pages/Login";
const Register = lazy(() => import("./pages/Register"));
const SetAvatar = lazy(() => import("./pages/SetAvatar"));
const Chat = lazy(() => import("./pages/Chat"));

function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="ksvid-ui app-loading" role="status">
            Opening your space…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/avatar" element={<SetAvatar />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
