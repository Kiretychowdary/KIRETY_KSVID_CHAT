import { FiMessageCircle } from "react-icons/fi";

export default function Brand({ compact = false }) {
  return (
    <div className="brand-mark">
      <span className="brand-symbol">
        <FiMessageCircle />
      </span>
      {!compact && (
        <span>
          ksvid<span className="brand-dot">.</span>
          <small>A little closer.</small>
        </span>
      )}
    </div>
  );
}
