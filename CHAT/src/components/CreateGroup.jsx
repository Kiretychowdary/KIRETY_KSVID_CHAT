import { useState } from "react";
import { FiX, FiUsers, FiSearch, FiCheck } from "react-icons/fi";
import axios from "axios";
import Dialog from "./Dialog";
import Avatar from "./Avatar";
import { groupsRoute } from "../utils/APIRoutes";

export default function CreateGroup({ contacts, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim() || !selected.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(groupsRoute, {
        name: name.trim(),
        members: selected,
      });
      onCreated(data.data);
      onClose();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Could not create the group. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      className="create-group-dialog"
      label="Create a group"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <button
        className="icon-button dialog-close"
        onClick={onClose}
        disabled={busy}
        aria-label="Close group creation"
      >
        <FiX />
      </button>
      <div className="group-symbol">
        <FiUsers />
      </div>
      <h2>Bring your people together.</h2>
      <p>A shared space for plans, photos, and everyday moments.</p>
      <form onSubmit={submit}>
        <label className="group-name-label">
          Group name
          <input
            required
            maxLength={60}
            placeholder="Weekend plans"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
          />
        </label>
        <label className="search-box">
          <FiSearch />
          <input
            type="search"
            placeholder="Find people to add…"
            aria-label="Find group members"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div
          className="member-picker"
          role="group"
          aria-label="Choose group members"
        >
          {contacts
            .filter((contact) =>
              contact.username.toLowerCase().includes(query.toLowerCase()),
            )
            .map((contact) => (
              <button
                type="button"
                className={`member-option ${selected.includes(contact._id) ? "selected" : ""}`}
                key={contact._id}
                aria-pressed={selected.includes(contact._id)}
                disabled={
                  busy ||
                  (!selected.includes(contact._id) && selected.length >= 49)
                }
                onClick={() =>
                  setSelected(
                    selected.includes(contact._id)
                      ? selected.filter((id) => id !== contact._id)
                      : [...selected, contact._id],
                  )
                }
              >
                <Avatar user={contact} size="small" />
                <span>{contact.username}</span>
                <span className="member-checkbox">
                  {selected.includes(contact._id) && <FiCheck />}
                </span>
              </button>
            ))}
          {contacts.length === 0 && (
            <p>No other members yet. Invite someone to register first.</p>
          )}
        </div>
        <p className="group-selection-note">
          {selected.length} selected · You are included as the group creator.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button
          className="primary-button"
          type="submit"
          disabled={busy || !name.trim() || !selected.length}
        >
          <FiUsers />
          {busy ? "Creating…" : "Create group"}
        </button>
      </form>
    </Dialog>
  );
}
