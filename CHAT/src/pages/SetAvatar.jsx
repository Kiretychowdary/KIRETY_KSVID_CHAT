import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowRight,
  FiArrowLeft,
  FiCheck,
  FiRefreshCw,
} from "react-icons/fi";
import axios from "axios";
import multiavatar from "@multiavatar/multiavatar";
import Brand from "../components/Brand";
import Avatar from "../components/Avatar";
import { setAvatarRoute } from "../utils/APIRoutes";
import { uploadIcon } from "../utils/iconUpload";

const makeAvatars = () =>
  Array.from({ length: 8 }, () => btoa(multiavatar(crypto.randomUUID())));
export default function SetAvatar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [avatars, setAvatars] = useState(makeAvatars);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [customIcon, setCustomIcon] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("chat-app-user"));
      if (!saved?._id) throw new Error("Missing user");
      setUser(saved);
    } catch {
      navigate("/login", { replace: true });
    }
  }, [navigate]);
  const save = async () => {
    if ((selected === null && !customIcon) || busy || uploading) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(`${setAvatarRoute}/${user._id}`, {
        image: customIcon || avatars[selected],
      });
      if (!data.isSet) throw new Error("Avatar not saved");
      localStorage.setItem(
        "chat-app-user",
        JSON.stringify({
          ...user,
          isAvatarImageSet: true,
          avatarImage: data.image,
        }),
      );
      navigate("/chat");
    } catch {
      setError("Couldn’t save your avatar. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="ksvid-ui avatar-page">
      <header>
        <Brand />
        <button className="text-button" onClick={() => navigate("/chat")}>
          <FiArrowLeft /> Back to chat
        </button>
      </header>
      <div className="avatar-setup">
        <div className="setup-step">
          <span className="complete">
            <FiCheck />
          </span>
          <i />
          <span>2</span>
        </div>
        <span className="eyebrow">THE FINISHING TOUCH</span>
        <h1>A face for your hello.</h1>
        <p>
          Pick a little personality for your profile.
          <br />
          You can always change it later.
        </p>
        <div className="avatar-live-preview">
          <Avatar
            user={{
              ...user,
              avatarImage:
                customIcon || (selected === null ? user?.avatarImage : avatars[selected]),
            }}
            size="hero"
          />
          <strong>{user?.username || "Your profile"}</strong>
          <span>{selected === null ? "Make it yours" : "Looking good!"}</span>
        </div>
        <label className="icon-upload-label">
          Upload your photo
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || uploading}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setUploading(true);
              setError("");
              try {
                setCustomIcon(await uploadIcon(file));
                setSelected(null);
              } catch (uploadError) {
                setError(uploadError.message);
              } finally {
                setUploading(false);
                event.target.value = "";
              }
            }} />
        </label>
        <div
          className="avatar-options"
          role="group"
          aria-label="Choose your avatar"
        >
          {avatars.map((avatar, index) => (
            <button
              key={avatar}
              disabled={busy}
              aria-label={`Choose avatar ${index + 1}`}
              aria-pressed={selected === index}
              className={selected === index ? "chosen" : ""}
              onClick={() => { setSelected(index); setCustomIcon(""); }}
            >
              <img src={`data:image/svg+xml;base64,${avatar}`} alt="" />
              {selected === index && (
                <span>
                  <FiCheck />
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          className="text-button shuffle-button"
          disabled={busy}
          onClick={() => {
            setAvatars(makeAvatars());
            setSelected(null);
          }}
        >
          <FiRefreshCw /> Show me more
        </button>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary-button"
          onClick={save}
          disabled={!user || (selected === null && !customIcon) || busy || uploading}
        >
          {uploading ? "Uploading photo…" : busy ? "Saving your look…" : "This is me. Let’s chat."}
          <FiArrowRight />
        </button>
        <button
          className="text-button skip-button"
          disabled={busy}
          onClick={() => navigate("/chat")}
        >
          I’ll do this later
        </button>
      </div>
      <footer>One small detail. A little more you.</footer>
    </main>
  );
}
