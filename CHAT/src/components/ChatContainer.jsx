import { useState, useEffect, useRef } from "react";
import {
  FiPhone,
  FiVideo,
  FiInfo,
  FiSearch,
  FiX,
  FiArrowLeft,
  FiMessageCircle,
  FiImage,
  FiFile,
  FiRefreshCw,
} from "react-icons/fi";
import axios from "axios";
import ChatInput from "./ChatInput";
import Message from "./Message";
import PhotoViewer from "./PhotoViewer";
import { getAttachment } from "../utils/attachments";
import Avatar from "./Avatar";
import { uploadIcon } from "../utils/iconUpload";
import {
  sendMessageRoute,
  getMessagesRoute,
  readMessagesRoute,
  groupsRoute,
} from "../utils/APIRoutes";

export default function ChatContainer({
  currentChat,
  currentUser,
  socket,
  onVoiceCall,
  onVideoCall,
  onBack,
  connected,
  theme,
  onGroupUpdated,
}) {
  const [photoIndex, setPhotoIndex] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [details, setDetails] = useState(false);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconError, setIconError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [typers, setTypers] = useState({});
  const scrollRef = useRef();
  const pendingReads = useRef(new Set());
  const typingTimer = useRef();
  const isGroup = !!currentChat.isGroup;
  useEffect(() => {
    let active = true;
    let loadingHistory = true;
    const pending = new Map();
    const statusUpdates = new Map();
    const typingTimeouts = new Map();
    const connection = socket.current;
    const fits = (data) =>
      isGroup
        ? data.groupId === currentChat._id
        : !data.groupId && data.conversationId === currentChat._id;
    setLoading(true);
    setError(false);
    setTypers({});
    const receive = (data) => {
      if (!fits(data)) return;
      if (loadingHistory) pending.set(data.id, data);
      else
        setMessages((previous) =>
          previous.some((item) => item.id === data.id)
            ? previous
            : [...previous, data],
        );
    };
    const status = (data) => {
      if (!fits(data)) return;
      if (loadingHistory) statusUpdates.set(data.id, data);
      setMessages((previous) =>
        previous.map((message) =>
          message.id === data.id ? { ...message, ...data } : message,
        ),
      );
    };
    const typing = (data) => {
      if (
        isGroup
          ? data.groupId !== currentChat._id
          : data.groupId || data.from !== currentChat._id
      )
        return;
      clearTimeout(typingTimeouts.get(data.from));
      const remove = () =>
        setTypers((previous) => {
          const next = { ...previous };
          delete next[data.from];
          return next;
        });
      if (!data.typing) {
        remove();
        return;
      }
      setTypers((previous) => ({ ...previous, [data.from]: data.name }));
      typingTimeouts.set(data.from, setTimeout(remove, 4500));
    };
    const reload = () => setRetry((value) => value + 1);
    connection?.on("msg-receive", receive);
    connection?.on("message-status", status);
    connection?.on("typing", typing);
    connection?.on("connect", reload);
    axios
      .post(
        getMessagesRoute,
        isGroup ? { groupId: currentChat._id } : { to: currentChat._id },
      )
      .then(({ data }) => {
        if (!active) return;
        const merged = new Map(
          (data.data || []).map((message) => [message.id, message]),
        );
        pending.forEach((message, id) => merged.set(id, message));
        statusUpdates.forEach((message, id) => {
          if (merged.has(id)) merged.set(id, message);
        });
        setMessages(
          [...merged.values()].sort(
            (a, b) => new Date(a.timestamp) - new Date(b.timestamp),
          ),
        );
      })
      .catch(() => {
        if (active) {
          setMessages((previous) =>
            [...previous, ...pending.values()].filter(
              (message, index, all) =>
                all.findIndex((other) => other.id === message.id) === index,
            ),
          );
          setError(true);
        }
      })
      .finally(() => {
        loadingHistory = false;
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      connection?.off("msg-receive", receive);
      connection?.off("message-status", status);
      connection?.off("typing", typing);
      connection?.off("connect", reload);
      typingTimeouts.forEach(clearTimeout);
      clearTimeout(typingTimer.current);
      connection?.emit("typing", {
        ...(isGroup ? { groupId: currentChat._id } : { to: currentChat._id }),
        typing: false,
      });
    };
  }, [currentChat._id, isGroup, socket, retry]);
  useEffect(() => {
    const markVisibleRead = async () => {
      if (document.visibilityState !== "visible" || !document.hasFocus())
        return;
      const ids = messages
        .filter(
          (message) =>
            !message.fromSelf &&
            !(message.readBy || []).includes(currentUser._id) &&
            !pendingReads.current.has(message.id),
        )
        .map((message) => message.id);
      for (let offset = 0; offset < ids.length; offset += 200) {
        const batch = ids.slice(offset, offset + 200);
        batch.forEach((id) => pendingReads.current.add(id));
        try {
          await axios.post(readMessagesRoute, { ids: batch });
          setMessages((previous) =>
            previous.map((message) =>
              batch.includes(message.id)
                ? {
                    ...message,
                    readBy: [
                      ...new Set([...(message.readBy || []), currentUser._id]),
                    ],
                  }
                : message,
            ),
          );
        } catch {
          /* Retry on the next focus or message update. */
        } finally {
          batch.forEach((id) => pendingReads.current.delete(id));
        }
      }
    };
    markVisibleRead();
    window.addEventListener("focus", markVisibleRead);
    document.addEventListener("visibilitychange", markVisibleRead);
    return () => {
      window.removeEventListener("focus", markVisibleRead);
      document.removeEventListener("visibilitychange", markVisibleRead);
    };
  }, [messages, currentUser._id]);
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);
  const onTyping = (typing) => {
    const target = isGroup
      ? { groupId: currentChat._id }
      : { to: currentChat._id };
    socket.current?.emit("typing", { ...target, typing });
    clearTimeout(typingTimer.current);
    if (typing)
      typingTimer.current = setTimeout(
        () => socket.current?.emit("typing", { ...target, typing: false }),
        2000,
      );
  };
  const handleSendMsg = async (msg) => {
    const message = typeof msg === "object" ? "File: " + msg.url : msg.trim();
    const { data } = await axios.post(sendMessageRoute, {
      ...(isGroup ? { groupId: currentChat._id } : { to: currentChat._id }),
      message,
      replyTo: replyTo?.id,
    });
    setMessages((previous) =>
      previous.some((item) => item.id === data.data.id)
        ? previous
        : [...previous, data.data],
    );
    setReplyTo(null);
    onTyping(false);
  };
  const attachments = messages
    .map((message) => getAttachment(message.message))
    .filter(Boolean);
  const photos = attachments.filter((file) => file.type === "image");
  const visible = messages.filter((message) =>
    message.message.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="conversation-layout">
      {photoIndex !== null && photoIndex >= 0 && photos.length > 0 && (
        <PhotoViewer
          photos={photos}
          initialIndex={photoIndex}
          onClose={() => setPhotoIndex(null)}
        />
      )}
      <section
        className="conversation-main"
        aria-label={`Conversation with ${currentChat.username}`}
      >
        <header className="conversation-header">
          <button
            className="icon-button mobile-back"
            aria-label="Back to conversations"
            onClick={onBack}
          >
            <FiArrowLeft />
          </button>
          <Avatar user={currentChat} />
          <div className="conversation-title">
            <h2>{currentChat.username}</h2>
            <p
              className={Object.keys(typers).length ? "typing-indicator" : ""}
              role="status"
            >
              {Object.keys(typers).length
                ? Object.values(typers).join(", ") + " is typing…"
                : isGroup
                  ? currentChat.members.length + " members · Group conversation"
                  : "Direct conversation"}
            </p>
          </div>
          <div className="header-actions">
            <button
              className={`icon-button ${searchOpen ? "active" : ""}`}
              onClick={() => {
                setSearchOpen(!searchOpen);
                setQuery("");
              }}
              aria-label="Search messages"
              title="Search messages"
              aria-expanded={searchOpen}
            >
              <FiSearch />
            </button>
            {!isGroup && (
              <>
                <span className="action-divider" />
                <button
                  className="icon-button"
                  onClick={onVoiceCall}
                  disabled={!connected}
                  aria-label="Start voice call"
                  title="Voice call"
                >
                  <FiPhone />
                </button>
                <button
                  className="icon-button"
                  onClick={onVideoCall}
                  disabled={!connected}
                  aria-label="Start video call"
                  title="Video call"
                >
                  <FiVideo />
                </button>
              </>
            )}
            <button
              className={`icon-button ${details ? "active" : ""}`}
              onClick={() => setDetails(!details)}
              aria-label="Conversation details"
              title="Conversation details"
              aria-expanded={details}
            >
              <FiInfo />
            </button>
          </div>
        </header>
        {searchOpen && (
          <div className="message-search">
            <FiSearch />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find something in this conversation…"
              aria-label="Search in conversation"
            />
            <span>{visible.length} results</span>
            <button
              className="icon-button"
              aria-label="Close search"
              onClick={() => {
                setSearchOpen(false);
                setQuery("");
              }}
            >
              <FiX />
            </button>
          </div>
        )}
        <div
          className="message-stream"
          role="log"
          aria-label="Messages"
          aria-live="polite"
        >
          {loading ? (
            <div className="conversation-empty" role="status">
              <span className="loading-dots">•••</span>
              <p>Bringing your conversation back…</p>
            </div>
          ) : (
            <>
              {error && (
                <div className="inline-error" role="alert">
                  Couldn’t load the full conversation.
                  <button
                    onClick={() => setRetry((value) => value + 1)}
                    className="text-button"
                  >
                    <FiRefreshCw /> Retry
                  </button>
                </div>
              )}
              {!error && messages.length === 0 && (
                <div className="conversation-empty">
                  <Avatar user={currentChat} size="large" />
                  <h3>A fresh conversation.</h3>
                  <p>
                    This is the beginning of your chat with{" "}
                    <strong>{currentChat.username}</strong>.<br />A simple hello
                    is a great place to start.
                  </p>
                  <span className="empty-icon">
                    <FiMessageCircle />
                  </span>
                </div>
              )}
              {query && visible.length === 0 && (
                <div className="conversation-empty">
                  <FiSearch />
                  <h3>No messages found</h3>
                  <p>Try another word or phrase.</p>
                </div>
              )}
              {visible.map((message, index) => {
                const date = message.timestamp
                  ? new Date(message.timestamp).toLocaleDateString([], {
                      month: "long",
                      day: "numeric",
                    })
                  : null;
                const previousDate =
                  index > 0 && visible[index - 1].timestamp
                    ? new Date(visible[index - 1].timestamp).toLocaleDateString(
                        [],
                        { month: "long", day: "numeric" },
                      )
                    : null;
                return (
                  <div key={message.id || index}>
                    {date && date !== previousDate && (
                      <div className="date-divider">
                        <span>{date}</span>
                      </div>
                    )}
                    <Message
                      message={message}
                      isGroup={isGroup}
                      onReply={() => setReplyTo(message)}
                      onOpenPhoto={(url) =>
                        setPhotoIndex(
                          photos.findIndex((photo) => photo.url === url),
                        )
                      }
                    />
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </>
          )}
        </div>
        <ChatInput
          theme={theme}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onTyping={onTyping}
          draftKey={`ksvid-draft:${currentUser._id}:${currentChat._id}`}
          handleSendMsg={handleSendMsg}
          name={currentChat.username}
        />
      </section>
      {details && (
        <aside className="details-panel" aria-label="Conversation details">
          <div className="details-heading">
            <span>Conversation details</span>
            <button
              className="icon-button"
              onClick={() => setDetails(false)}
              aria-label="Close details"
            >
              <FiX />
            </button>
          </div>
          <div className="details-person">
            <Avatar user={currentChat} size="large" />
            <h3>{currentChat.username}</h3>
            <span>
              {isGroup ? "Group conversation" : "One-to-one conversation"}
            </span>
          </div>
          {isGroup && currentChat.admin?._id === currentUser._id && (
            <div className="details-icon-edit">
              <label className="icon-upload-label">
                Change group icon
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={iconBusy}
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setIconBusy(true);
                    setIconError("");
                    try {
                      const avatarImage = await uploadIcon(file);
                      const { data } = await axios.patch(`${groupsRoute}/${currentChat._id}/icon`, { avatarImage });
                      onGroupUpdated(data.data);
                    } catch (uploadError) {
                      setIconError(uploadError.response?.data?.message || uploadError.message);
                    } finally {
                      setIconBusy(false);
                      event.target.value = "";
                    }
                  }} />
              </label>
              {iconBusy && <span role="status">Saving icon…</span>}
              {iconError && <p role="alert" className="form-error">{iconError}</p>}
            </div>
          )}
          {isGroup && (
            <div className="group-members">
              <h4>Members · {currentChat.members.length}</h4>
              {currentChat.members.map((member) => (
                <div key={member._id}>
                  <Avatar user={member} size="small" />
                  <span>{member.username}</span>
                  {member._id === currentChat.admin?._id && (
                    <small>Creator</small>
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="details-stats">
            <div>
              <strong>{messages.length}</strong>
              <span>Messages</span>
            </div>
            <div>
              <strong>{attachments.length}</strong>
              <span>Attachments</span>
            </div>
          </div>
          <h4>
            <FiImage /> Shared photos <span>{photos.length}</span>
          </h4>
          {photos.length ? (
            <div className="shared-photos">
              {photos.map((photo, index) => (
                <a
                  key={`${photo.url}-${index}`}
                  href={photo.url}
                  onClick={(event) => {
                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
                      event.preventDefault();
                      setPhotoIndex(index);
                    }
                  }}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src={photo.url} alt="Shared photo" loading="lazy" />
                </a>
              ))}
            </div>
          ) : (
            <p className="details-empty">
              Photos you share will find a home here.
            </p>
          )}
          <h4>
            <FiFile /> Files & media
          </h4>
          {attachments
            .filter((file) => file.type !== "image")
            .map((file, index) => (
              <a
                className="shared-file"
                key={`${file.url}-${index}`}
                href={file.url}
                target="_blank"
                rel="noreferrer"
              >
                <FiFile />
                <span>{file.name}</span>
              </a>
            ))}
          {!attachments.some((file) => file.type !== "image") && (
            <p className="details-empty">No files shared yet.</p>
          )}
        </aside>
      )}
    </div>
  );
}
