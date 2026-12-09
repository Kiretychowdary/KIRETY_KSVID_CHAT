import { useState } from "react";
import {
  FiSearch,
  FiArrowUpRight,
  FiMessageCircle,
  FiRefreshCw,
  FiStar,
  FiUsers,
  FiPlus,
} from "react-icons/fi";
import Avatar from "./Avatar";
import useLocalPreference from "../hooks/useLocalPreference";

export default function Contacts({
  contacts,
  currentUser,
  currentChat,
  changeChat,
  loading,
  error,
  retry,
  unread = {},
  onCreateGroup,
}) {
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [groupsOnly, setGroupsOnly] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [favorites, setFavorites] = useLocalPreference(
    `ksvid-favorites:${currentUser._id}`,
    [],
    (value) =>
      Array.isArray(value) && value.every((id) => typeof id === "string"),
  );
  const favoriteCount = contacts.filter((contact) =>
    favorites.includes(contact._id),
  ).length;
  const filtered = contacts
    .filter(
      (contact) =>
        contact.username.toLowerCase().includes(query.toLowerCase()) &&
        (!favoritesOnly || favorites.includes(contact._id)) &&
        (!groupsOnly || contact.isGroup) &&
        (!unreadOnly || unread[contact._id] > 0),
    )
    .sort(
      (a, b) =>
        Number(favorites.includes(b._id)) - Number(favorites.includes(a._id)),
    );
  return (
    <aside className="conversation-sidebar" aria-label="Conversations">
      <div className="sidebar-heading">
        <div>
          <span className="eyebrow">YOUR SPACE</span>
          <h1>
            Messages<span className="count-badge">{contacts.length}</span>
          </h1>
        </div>
        <button
          className="heading-icon new-group-button"
          aria-label="Create a group"
          title="Create a group"
          onClick={onCreateGroup}
        >
          <FiPlus />
        </button>
      </div>
      <label className="search-box">
        <FiSearch />
        <input
          type="search"
          aria-label="Search people"
          placeholder="Search people…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <kbd>⌕</kbd>
      </label>
      <div
        className="conversation-filters"
        role="group"
        aria-label="Filter conversations"
      >
        <button
          className={!favoritesOnly && !groupsOnly && !unreadOnly ? "selected" : ""}
          aria-pressed={!favoritesOnly && !groupsOnly && !unreadOnly}
          onClick={() => {
            setFavoritesOnly(false);
            setGroupsOnly(false);
            setUnreadOnly(false);
          }}
        >
          All chats
        </button>
        <button
          className={unreadOnly ? "selected" : ""}
          aria-pressed={unreadOnly}
          onClick={() => { setUnreadOnly(true); setFavoritesOnly(false); setGroupsOnly(false); }}
        >
          Unread
        </button>
        <button
          className={favoritesOnly ? "selected" : ""}
          aria-pressed={favoritesOnly}
          onClick={() => {
            setFavoritesOnly(true);
            setGroupsOnly(false);
            setUnreadOnly(false);
          }}
        >
          <FiStar /> Favorites <span>{favoriteCount}</span>
        </button>
        <button
          className={groupsOnly ? "selected" : ""}
          aria-pressed={groupsOnly}
          onClick={() => {
            setGroupsOnly(true);
            setFavoritesOnly(false);
            setUnreadOnly(false);
          }}
        >
          <FiUsers /> Groups
        </button>
      </div>
      <div className="list-heading">
        <span>
          {unreadOnly
            ? "Unread conversations"
            : groupsOnly
            ? "Your groups"
            : favoritesOnly
              ? "Your favorite people"
              : "All conversations"}
        </span>
        <span>{filtered.length}</span>
      </div>
      <div className="contact-list">
        {loading && (
          <div className="sidebar-empty" role="status">
            Finding your people…
          </div>
        )}
        {error && (
          <div className="sidebar-empty" role="alert">
            <p>We couldn’t load your contacts.</p>
            <button className="text-button" onClick={retry}>
              <FiRefreshCw /> Try again
            </button>
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="sidebar-empty">
            <FiSearch />
            <h3>
              {query
                ? "No matches yet"
                : unreadOnly
                  ? "All caught up"
                  : favoritesOnly
                  ? "Keep your people close"
                  : "Room for someone new"}
            </h3>
            <p>
              {query
                ? "Try a different name."
                : unreadOnly
                  ? "New messages will appear here."
                  : favoritesOnly
                  ? "Star a conversation to find it here."
                  : "Other registered members will appear here."}
            </p>
          </div>
        )}
        {filtered.map((contact) => (
          <div className="contact-item" key={contact._id}>
            <button
              type="button"
              key={contact._id}
              className={`contact-row ${currentChat?._id === contact._id ? "is-selected" : ""}`}
              onClick={() => changeChat(contact)}
              aria-pressed={currentChat?._id === contact._id}
            >
              <Avatar user={contact} />
              <span className="contact-copy">
                <strong>
                  {contact.username}
                  {unread[contact._id] > 0 && (
                    <span
                      className="unread-badge"
                      aria-label={`${unread[contact._id]} unread messages`}
                    >
                      {unread[contact._id] > 99 ? "99+" : unread[contact._id]}
                    </span>
                  )}
                </strong>
                <span>
                  {currentChat?._id === contact._id
                    ? "Conversation open"
                    : contact.isGroup
                      ? `${contact.members.length} members`
                      : "Say hello, start something"}
                </span>
              </span>
              <FiArrowUpRight className="contact-arrow" />
            </button>
            <button
              className={`favorite-button ${favorites.includes(contact._id) ? "is-favorite" : ""}`}
              aria-label={
                favorites.includes(contact._id)
                  ? `Remove ${contact.username} from favorites`
                  : `Add ${contact.username} to favorites`
              }
              aria-pressed={favorites.includes(contact._id)}
              title="Favorite conversation"
              onClick={() =>
                setFavorites(
                  favorites.includes(contact._id)
                    ? favorites.filter((id) => id !== contact._id)
                    : [...favorites, contact._id],
                )
              }
            >
              <FiStar />
            </button>
          </div>
        ))}
      </div>
      <div className="sidebar-note">
        <span className="note-spark">✦</span>
        <div>
          <strong>Good conversations start here.</strong>
          <p>A quick hello can make someone’s day.</p>
        </div>
      </div>
      <div className="sidebar-account">
        <Avatar user={currentUser} size="small" />
        <div>
          <strong>{currentUser.username}</strong>
          <span>Your personal space</span>
        </div>
        <span className="account-label">YOU</span>
      </div>
    </aside>
  );
}
