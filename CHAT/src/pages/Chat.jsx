import { lazy, Suspense, useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiMessageSquare,
  FiUser,
  FiLogOut,
  FiArrowUpRight,
  FiPhone,
  FiVideo,
  FiX,
  FiArrowRight,
  FiImage,
  FiMoon,
  FiSun,
  FiUsers,
} from "react-icons/fi";
import CreateGroup from "../components/CreateGroup";
import Contacts from "../components/Contacts";
import ChatContainer from "../components/ChatContainer";
import Brand from "../components/Brand";
import Avatar from "../components/Avatar";
import Dialog from "../components/Dialog";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import {
  allUsersRoute,
  host,
  groupsRoute,
  unreadRoute,
  logoutRoute,
  callsRoute,
} from "../utils/APIRoutes";
import { io } from "socket.io-client";
import useLocalPreference from "../hooks/useLocalPreference";
const CallSession = lazy(() => import("../components/CallSession"));

export default function Chat() {
  const [theme, setTheme] = useLocalPreference(
    "ksvid-theme",
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
    (value) => ["dark", "light"].includes(value),
  );
  const socket = useRef();
  const callRef = useRef(null);
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [unread, setUnread] = useState({});
  const unreadTotal = Object.values(unread).reduce((sum, count) => sum + Number(count || 0), 0);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentChat, setCurrentChat] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [contactsError, setContactsError] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [retry, setRetry] = useState(0);
  const [connected, setConnected] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [view, setView] = useState("chats");
  const [callHistory, setCallHistory] = useState([]);
  const [callsLoading, setCallsLoading] = useState(false);
  const [callsError, setCallsError] = useState(false);
  useEffect(() => {
    document.title = unreadTotal ? `(${unreadTotal > 99 ? "99+" : unreadTotal}) KSVID Chat` : "KSVID Chat";
    return () => { document.title = "KSVID Chat"; };
  }, [unreadTotal]);
  const refreshCalls = async () => {
    setCallsLoading(true);
    setCallsError(false);
    try {
      const { data } = await axios.get(callsRoute);
      setCallHistory(data.data);
    } catch {
      setCallsError(true);
    } finally {
      setCallsLoading(false);
    }
  };
  useEffect(() => {
    if (view === "calls" && currentUser) refreshCalls();
  }, [view, currentUser]);
  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("chat-app-user"));
      if (!user?._id || !user.token) throw new Error("Missing user");
      setCurrentUser(user);
    } catch {
      localStorage.removeItem("chat-app-user");
      navigate("/login", { replace: true });
    }
  }, [navigate]);
  useEffect(() => {
    if (!currentUser) return;
    const connection = io(host, { auth: { token: currentUser.token } });
    socket.current = connection;
    let refreshTimer;
    const refreshUnread = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(
        () =>
          axios
            .get(unreadRoute)
            .then(({ data }) => setUnread(data.data))
            .catch(() => {}),
        100,
      );
    };
    connection.on("msg-receive", (data) => {
      if (data.from !== currentUser._id)
        connection.emit("message-delivered", { id: data.id });
      refreshUnread();
    });
    connection.on("message-status", refreshUnread);
    connection.on("call-history-updated", () => {
      axios.get(callsRoute).then(({ data }) => setCallHistory(data.data)).catch(() => {});
    });
    connection.on("call-error", ({ message }) => toast.error(message));
    connection.on("group-created", (group) =>
      setGroups((previous) =>
        previous.some((item) => item._id === group._id)
          ? previous
          : [group, ...previous],
      ),
    );
    connection.on("group-updated", (group) => {
      setGroups((previous) => previous.map((item) => item._id === group._id ? group : item));
      setCurrentChat((previous) => previous?._id === group._id ? group : previous);
    });
    window.addEventListener("focus", refreshUnread);
    connection.on("connect", () => {
      refreshUnread();
      setConnected(true);
    });
    connection.on("disconnect", () => setConnected(false));
    connection.on("connect_error", (error) => {
      setConnected(false);
      if (error.message === "Authentication required") {
        localStorage.removeItem("chat-app-user");
        navigate("/login", { replace: true });
      }
    });
    const incoming = (type) => (data) => {
      if (!data.signal || !data.fromUserId) return;
      if (callRef.current) {
        connection.emit("reject-call", {
          to: data.fromUserId,
          callId: data.callId,
        });
        return;
      }
      callRef.current = data.fromUserId;
      setIncomingCall({ ...data, type });
    };
    connection.on("incoming-voice-call", incoming("voice"));
    connection.on("incoming-video-call", incoming("video"));
    connection.on("call-ended", ({ from }) => {
      if (callRef.current === from) {
        callRef.current = null;
        setIncomingCall(null);
        setActiveCall(null);
      }
    });
    return () => {
      clearTimeout(refreshTimer);
      window.removeEventListener("focus", refreshUnread);
      connection.disconnect();
      socket.current = null;
    };
  }, [currentUser, navigate]);
  useEffect(() => {
    if (!currentUser) return;
    const controller = new AbortController();
    setLoadingContacts(true);
    setContactsError(false);
    Promise.all([
      axios.get(allUsersRoute + "/" + currentUser._id, {
        signal: controller.signal,
      }),
      axios.get(groupsRoute, { signal: controller.signal }),
    ])
      .then(([people, rooms]) => {
        setContacts(people.data.data);
        setGroups(rooms.data.data);
      })
      .catch((error) => {
        if (error.code !== "ERR_CANCELED") setContactsError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingContacts(false);
      });
    return () => controller.abort();
  }, [currentUser, retry]);
  const endCall = () => {
    callRef.current = null;
    setActiveCall(null);
    setIncomingCall(null);
  };
  const startCall = (type) => {
    if (!socket.current?.connected) {
      toast.error("Connect to chat before calling.");
      return;
    }
    if (callRef.current || !currentChat || currentChat.isGroup) return;
    callRef.current = currentChat._id;
    setActiveCall({ type, contact: currentChat, isIncoming: false, callId: crypto.randomUUID() });
  };
  const answer = () => {
    const contact = contacts.find(
      (user) => user._id === incomingCall.fromUserId,
    ) || { _id: incomingCall.fromUserId, username: incomingCall.from };
    setActiveCall({
      type: incomingCall.type,
      contact,
      isIncoming: true,
      signal: incomingCall.signal,
      callId: incomingCall.callId,
    });
    setView("chats");
    setCurrentChat(contact);
    setIncomingCall(null);
  };
  const reject = () => {
    socket.current?.emit("reject-call", {
      to: incomingCall.fromUserId,
      callId: incomingCall.callId,
    });
    endCall();
  };
  const logout = async () => {
    try {
      await axios.post(logoutRoute, {}, { timeout: 3000 });
    } catch {
      /* Always clear the local session. */
    }
    socket.current?.disconnect();
    localStorage.removeItem("chat-app-user");
    navigate("/login");
  };
  if (!currentUser)
    return (
      <div className="ksvid-ui app-loading" role="status">
        <Brand />
        <p>Opening your space…</p>
      </div>
    );
  return (
    <div
      data-theme={theme}
      className={`ksvid-ui workspace ${view === "chats" && currentChat ? "has-conversation" : ""} ${view === "calls" ? "showing-calls" : ""}`}
    >
      <ToastContainer position="top-right" theme={theme} />
      <nav className="navigation-rail" aria-label="Main navigation">
        <button
          className="rail-brand"
          onClick={() => { setView("chats"); setCurrentChat(null); }}
          aria-label="KSVID home"
        >
          <Brand compact />
        </button>
        <div className="rail-middle">
          <button
            className={`rail-button ${view === "chats" ? "selected" : ""}`}
            aria-label="Messages"
            title="Messages"
            onClick={() => { setView("chats"); setCurrentChat(null); }}
          >
            <FiMessageSquare />
            <span>Chats</span>
            {unreadTotal > 0 && <span className="rail-unread-badge" aria-label={`${unreadTotal} unread messages`}>{unreadTotal > 99 ? "99+" : unreadTotal}</span>}
          </button>
          <button
            className={`rail-button ${view === "calls" ? "selected" : ""}`}
            aria-label="Call history"
            title="Call history"
            onClick={() => setView("calls")}
          >
            <FiPhone />
            <span>Calls</span>
          </button>
          <button
            className={`rail-button ${profileOpen ? "selected" : ""}`}
            aria-label="Your profile"
            title="Your profile"
            onClick={() => setProfileOpen(true)}
          >
            <FiUser />
            <span>Profile</span>
          </button>
        </div>
        <div className="rail-bottom">
          <button
            className="rail-button"
            aria-label="Log out"
            title="Log out"
            onClick={logout}
          >
            <FiLogOut />
          </button>
          <button
            className="rail-profile"
            onClick={() => setProfileOpen(true)}
            aria-label="Open your profile"
          >
            <Avatar user={currentUser} size="small" />
          </button>
        </div>
      </nav>
      <div className="workspace-body">
        <header className="workspace-topbar">
          <Brand />
          <div className="topbar-right">
            <button
              className="icon-button mobile-calls"
              onClick={() => setView(view === "calls" ? "chats" : "calls")}
              aria-label={view === "calls" ? "Show chats" : "Show call history"}
              title={view === "calls" ? "Chats" : "Calls"}
            >
              {view === "calls" ? <FiMessageSquare /> : <FiPhone />}
            </button>
            {unreadTotal > 0 && <span className="mobile-unread-badge" aria-label={`${unreadTotal} unread messages`}>{unreadTotal > 99 ? "99+" : unreadTotal}</span>}
            <button
              className="icon-button theme-toggle"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={
                theme === "light"
                  ? "Switch to dark theme"
                  : "Switch to light theme"
              }
              title={theme === "light" ? "Dark theme" : "Light theme"}
            >
              {theme === "light" ? <FiMoon /> : <FiSun />}
            </button>
            <span
              className={`connection-pill ${connected ? "is-connected" : ""}`}
              role="status"
            >
              <i />
              {connected ? "Connected" : "Reconnecting…"}
            </span>
            <span className="topbar-divider" />
            <span className="topbar-greeting">
              Hello, <strong>{currentUser.username}</strong>
            </span>
            <button
              className="icon-button mobile-profile"
              onClick={() => setProfileOpen(true)}
              aria-label="Your profile"
            >
              <FiUser />
            </button>
          </div>
        </header>
        <div className="workspace-content">
          {view === "chats" && <Contacts
            contacts={[...groups, ...contacts]}
            unread={unread}
            onCreateGroup={() => setCreatingGroup(true)}
            currentUser={currentUser}
            currentChat={currentChat}
            changeChat={setCurrentChat}
            loading={loadingContacts}
            error={contactsError}
            retry={() => setRetry((value) => value + 1)}
          />}
          <main className="conversation-area">
            {view === "calls" ? (
              <div className="calls-page">
                <span className="eyebrow">STAY CONNECTED</span>
                <h2>Call history</h2>
                <p>Voice and video calls with your people.</p>
                {callsLoading && <p role="status">Loading calls…</p>}
                {callsError && <button className="text-button" onClick={refreshCalls}>Could not load calls. Try again</button>}
                {!callsLoading && !callsError && callHistory.length === 0 && <p>No calls yet. Open a chat to start one.</p>}
                <div className="calls-list">
                  {callHistory.map((call) => {
                    const outgoing = call.caller?._id === currentUser._id;
                    const person = outgoing ? call.callee : call.caller;
                    const canCall = person?._id && contacts.some((contact) => contact._id === person._id);
                    return (
                      <div className="call-history-item" key={call._id}>
                        <Avatar user={person || { username: "Unknown" }} size="small" />
                        <div>
                          <strong>{person?.username || "Unknown user"}</strong>
                          <span>{outgoing ? "Outgoing" : "Incoming"} {call.type} · {call.status}</span>
                        </div>
                        <time dateTime={call.createdAt}>{new Date(call.createdAt).toLocaleString()}</time>
                        {canCall && <button className="icon-button" aria-label={`Open chat with ${person.username}`} onClick={() => { setCurrentChat(contacts.find((contact) => contact._id === person._id)); setView("chats"); }}><FiArrowRight /></button>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : currentChat ? (
              <ChatContainer
                key={currentChat._id}
                currentChat={currentChat}
                currentUser={currentUser}
                socket={socket}
                connected={connected}
                theme={theme}
                onBack={() => setCurrentChat(null)}
                onVoiceCall={() => startCall("voice")}
                onVideoCall={() => startCall("video")}
                onGroupUpdated={(group) => {
                  setGroups((previous) => previous.map((item) => item._id === group._id ? group : item));
                  setCurrentChat(group);
                }}
              />
            ) : (
              <div className="welcome-space">
                <div className="welcome-topline">
                  <span className="eyebrow">
                    LESS DISTANCE. MORE CONNECTION.
                  </span>
                  <span>KSVID / CHAT</span>
                </div>
                <div className="welcome-content">
                  <div className="welcome-art" aria-hidden="true">
                    <div className="orbit orbit-one" />
                    <div className="orbit orbit-two" />
                    <span className="floating-note note-hello">
                      Hello there <span>✦</span>
                    </span>
                    <div className="welcome-symbol">
                      <FiMessageSquare />
                    </div>
                    <span className="floating-note note-reply">
                      So good to see you.
                    </span>
                    <span className="art-dot dot-one" />
                    <span className="art-dot dot-two" />
                  </div>
                  <span className="eyebrow">YOUR PEOPLE, ONE MESSAGE AWAY</span>
                  <h2>
                    A little hello.
                    <br />
                    <em>A lot of possibility.</em>
                  </h2>
                  <p>
                    Catch up, share the everyday, or simply be there.
                    <br />
                    Your next good conversation starts here.
                  </p>
                  {contacts.length > 0 && (
                    <button
                      className="primary-button"
                      onClick={() => setCurrentChat(contacts[0])}
                    >
                      Start a conversation <FiArrowRight />
                    </button>
                  )}
                </div>
                <div className="welcome-features">
                  <div>
                    <FiMessageSquare />
                    <span>Make it a message</span>
                  </div>
                  <div>
                    <FiPhone />
                    <span>Hear a familiar voice</span>
                  </div>
                  <div>
                    <FiImage />
                    <span>Share a little moment</span>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
        <footer className="workspace-footer">
          <span>Made for your everyday conversations.</span>
          <span>
            Stay close. <span className="footer-spark">✦</span>
          </span>
        </footer>
      </div>
      {creatingGroup && (
        <CreateGroup
          contacts={contacts}
          onClose={() => setCreatingGroup(false)}
          onCreated={(group) => {
            setGroups((previous) =>
              previous.some((item) => item._id === group._id)
                ? previous
                : [group, ...previous],
            );
            setCurrentChat(group);
          }}
        />
      )}
      {profileOpen && (
        <Dialog label="Your profile" onClose={() => setProfileOpen(false)}>
          <button
            className="dialog-close icon-button"
            aria-label="Close profile"
            onClick={() => setProfileOpen(false)}
          >
            <FiX />
          </button>
          <span className="eyebrow">YOUR CORNER OF KSVID</span>
          <Avatar user={currentUser} size="large" />
          <h2>{currentUser.username}</h2>
          <p className="profile-email">{currentUser.email}</p>
          <button
            className="primary-button"
            onClick={() => navigate("/avatar")}
          >
            Change your avatar <FiArrowUpRight />
          </button>
          <button className="text-button" onClick={logout}>
            <FiLogOut /> Log out
          </button>
        </Dialog>
      )}
      {incomingCall && (
        <Dialog
          label="Incoming call"
          onClose={reject}
          className="incoming-dialog"
        >
          <span className="eyebrow">SOMEONE’S REACHING OUT</span>
          <div className="incoming-avatar">
            <Avatar user={{ username: incomingCall.from }} size="large" />
          </div>
          <h2>{incomingCall.from}</h2>
          <p>Incoming {incomingCall.type} call</p>
          <div className="incoming-actions">
            <button className="decline-button" onClick={reject}>
              <FiX /> Decline
            </button>
            <button className="primary-button" onClick={answer}>
              {incomingCall.type === "video" ? <FiVideo /> : <FiPhone />} Answer
            </button>
          </div>
        </Dialog>
      )}
      {activeCall && (
        <Suspense
          fallback={
            <div className="call-loading" role="status">
              Preparing your call…
            </div>
          }
        >
          <CallSession
            socket={socket}
            currentUser={currentUser}
            currentChat={activeCall.contact}
            onEndCall={endCall}
            isIncoming={activeCall.isIncoming}
            callerSignal={activeCall.signal}
            video={activeCall.type === "video"}
            callId={activeCall.callId}
          />
        </Suspense>
      )}
    </div>
  );
}
