import { FiUsers } from "react-icons/fi";
export default function Avatar({ user, size = "medium" }) {
  const name = user?.username || "You";
  const hue =
    [...name].reduce((value, letter) => value + letter.charCodeAt(0), 0) % 5;
  return (
    <span
      className={`person-avatar avatar-${size} avatar-tone-${hue}`}
      aria-hidden="true"
    >
      {user?.isGroup ? (
        <FiUsers />
      ) : user?.avatarImage ? (
        <img src={`data:image/svg+xml;base64,${user.avatarImage}`} alt="" />
      ) : (
        name.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}
