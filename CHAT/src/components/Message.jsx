import {
  FiFile,
  FiArrowDownRight,
  FiExternalLink,
  FiCornerUpLeft,
  FiCheck,
} from "react-icons/fi";

import { getAttachment } from "../utils/attachments";

export default function Message({ message, onOpenPhoto, onReply, isGroup }) {
  const attachment = getAttachment(message.message);
  const date = new Date(message.timestamp);
  const time = Number.isNaN(date.getTime())
    ? null
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <article
      className={`message-row ${message.fromSelf ? "sent" : "received"}`}
    >
      <div
        className={`message-bubble ${attachment?.type === "image" ? "photo-bubble" : ""}`}
      >
        {isGroup && !message.fromSelf && (
          <strong className="message-author">
            {message.senderName || "Member"}
          </strong>
        )}
        {message.reply && (
          <blockquote className="quoted-message">
            <strong>{message.reply.senderName}</strong>
            <p>
              {message.reply.text.startsWith("File: ")
                ? "Attachment"
                : message.reply.text}
            </p>
          </blockquote>
        )}
        {attachment ? (
          <>
            {attachment.type === "image" ? (
              <a
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                className="photo-link"
                onClick={(event) => {
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
                    event.preventDefault();
                    onOpenPhoto(attachment.url);
                  }
                }}
              >
                <img
                  src={attachment.url}
                  alt="Shared photo"
                  loading="lazy"
                  width="320"
                  height="240"
                />
                <span>
                  Open photo <FiExternalLink />
                </span>
              </a>
            ) : attachment.type === "video" ? (
              <video
                controls
                preload="metadata"
                src={attachment.url}
                aria-label="Shared video"
              />
            ) : attachment.type === "audio" ? (
              <audio
                controls
                preload="metadata"
                src={attachment.url}
                aria-label="Shared audio"
              />
            ) : (
              <a
                className="attachment-card"
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="file-symbol">
                  <FiFile />
                </span>
                <span>
                  <strong>{attachment.name}</strong>
                  <small>Open attachment</small>
                </span>
                <FiArrowDownRight />
              </a>
            )}
          </>
        ) : (
          <p>{message.message}</p>
        )}
        <div className="message-meta">
          {time && <time dateTime={date.toISOString()}>{time}</time>}
          {message.fromSelf && (
            <span
              className={`receipt receipt-${message.status || "sent"}`}
              title={
                isGroup
                  ? `Read by ${message.readCount || 0} of ${message.recipientCount || 0} members`
                  : undefined
              }
              aria-label={
                message.status === "read"
                  ? "Read"
                  : message.status === "delivered"
                    ? "Delivered"
                    : "Sent"
              }
            >
              <FiCheck />
              {["read", "delivered"].includes(message.status) && <FiCheck />}
              <span>
                {message.status === "read"
                  ? "Read"
                  : message.status === "delivered"
                    ? "Delivered"
                    : "Sent"}
              </span>
            </span>
          )}
          <button
            className="message-reply-button"
            onClick={onReply}
            aria-label="Reply to message"
            title="Reply"
          >
            <FiCornerUpLeft />
          </button>
        </div>
      </div>
    </article>
  );
}
