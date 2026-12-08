import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  FiPaperclip,
  FiSmile,
  FiSend,
  FiX,
  FiFile,
  FiLoader,
} from "react-icons/fi";
import axios from "axios";
import { toast } from "react-toastify";
import { uploadFileRoute } from "../utils/APIRoutes";
import useLocalPreference from "../hooks/useLocalPreference";
const EmojiPicker = lazy(() => import("emoji-picker-react"));

export default function ChatInput({
  handleSendMsg,
  name,
  draftKey,
  theme,
  replyTo,
  onCancelReply,
  onTyping,
}) {
  const [draft, setDraft] = useLocalPreference(
    draftKey,
    "",
    (value) => typeof value === "string" && value.length <= 1000,
  );
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const fileInput = useRef(null);
  const emojiArea = useRef(null);
  const busyRef = useRef(false);
  const uploadedUrl = useRef(null);
  const textarea = useRef(null);

  useEffect(() => {
    if (!file?.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    const close = (event) => {
      if (!emojiArea.current?.contains(event.target)) setEmojiOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") setEmojiOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const clearFile = () => {
    setFile(null);
    uploadedUrl.current = null;
    if (fileInput.current) fileInput.current.value = "";
  };
  const selectFile = (event) => {
    const next = event.target.files[0];
    if (!next) return;
    if (next.size > 10 * 1024 * 1024) {
      toast.error("Please choose a file smaller than 10 MB.");
      event.target.value = "";
      return;
    }
    uploadedUrl.current = null;
    setFile(next);
  };
  const send = async (event) => {
    event?.preventDefault();
    if (busyRef.current || (!file && !draft.trim())) return;
    busyRef.current = true;
    setBusy(true);
    setEmojiOpen(false);
    try {
      if (file) {
        if (!uploadedUrl.current) {
          const body = new FormData();
          body.append("file", file);
          const { data } = await axios.post(uploadFileRoute, body, {
            onUploadProgress: (event) =>
              setProgress(
                event.total
                  ? Math.round((event.loaded / event.total) * 100)
                  : 0,
              ),
          });
          if (!data.fileUrl) throw new Error("Missing upload URL");
          uploadedUrl.current = data.fileUrl;
        }
        await handleSendMsg({ url: uploadedUrl.current });
        clearFile();
      }
      if (draft.trim()) {
        await handleSendMsg(draft);
        setDraft("");
      }
      textarea.current?.focus();
    } catch {
      toast.error(
        "Message not sent. Your draft is here when you’re ready to retry.",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
      setProgress(0);
    }
  };
  return (
    <div className="composer-wrap">
      <form className="composer" onSubmit={send}>
        {replyTo && (
          <div className="reply-preview">
            <div>
              <strong>
                Replying to{" "}
                {replyTo.senderName || (replyTo.fromSelf ? "yourself" : name)}
              </strong>
              <p>
                {replyTo.message.startsWith("File: ")
                  ? "Attachment"
                  : replyTo.message}
              </p>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Cancel reply"
              onClick={onCancelReply}
            >
              <FiX />
            </button>
          </div>
        )}
        {file && (
          <div className="attachment-preview">
            {preview ? (
              <img src={preview} alt="Selected attachment" />
            ) : (
              <span className="file-symbol">
                <FiFile />
              </span>
            )}
            <div>
              <strong>{file.name}</strong>
              <small>
                {busy
                  ? `Uploading · ${progress}%`
                  : `${(file.size / 1024 / 1024).toFixed(1)} MB · Ready to send`}
              </small>
            </div>
            <button
              className="icon-button"
              type="button"
              disabled={busy}
              aria-label="Remove attachment"
              onClick={clearFile}
            >
              <FiX />
            </button>
          </div>
        )}
        <textarea
          ref={textarea}
          rows={1}
          maxLength={1000}
          aria-label="Message"
          placeholder={`Message ${name}…`}
          value={draft}
          disabled={busy}
          onChange={(event) => {
            setDraft(event.target.value);
            onTyping?.(!!event.target.value.trim());
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="composer-toolbar">
          <div className="composer-tools">
            <button
              className="icon-button"
              type="button"
              aria-label="Attach a photo or file"
              title="Attach a photo or file"
              disabled={busy}
              onClick={() => fileInput.current.click()}
            >
              <FiPaperclip />
            </button>
            <input
              hidden
              ref={fileInput}
              type="file"
              onChange={selectFile}
              disabled={busy}
            />
            <div ref={emojiArea} className="emoji-area">
              <button
                className="icon-button"
                type="button"
                aria-label="Choose emoji"
                title="Choose emoji"
                aria-expanded={emojiOpen}
                disabled={busy}
                onClick={() => setEmojiOpen(!emojiOpen)}
              >
                <FiSmile />
              </button>
              {emojiOpen && (
                <div className="emoji-popover">
                  <Suspense fallback={<p>Loading emoji…</p>}>
                    <EmojiPicker
                      theme={theme}
                      width="100%"
                      height={350}
                      onEmojiClick={(emoji) =>
                        setDraft((value) =>
                          (value + emoji.emoji).slice(0, 1000),
                        )
                      }
                    />
                  </Suspense>
                </div>
              )}
            </div>
            <span className="composer-hint">Shift + Enter for a new line</span>
          </div>
          <button
            className="send-button"
            type="submit"
            disabled={busy || (!file && !draft.trim())}
            aria-label="Send message"
          >
            {busy ? (
              <FiLoader className="spin" />
            ) : (
              <>
                <span>Send</span>
                <FiSend />
              </>
            )}
          </button>
        </div>
      </form>
      <div className="composer-footer">
        <span>
          {draft
            ? "Draft saved on this device"
            : "Make a little room for connection."}
        </span>
        <span>{draft.length}/1000</span>
      </div>
    </div>
  );
}
