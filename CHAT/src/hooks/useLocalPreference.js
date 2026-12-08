import { useState } from "react";

// Preferences are local to this browser. Callers use account-specific keys for personal data.
export default function useLocalPreference(
  key,
  fallback,
  validate = () => true,
) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return saved !== null && validate(saved) ? saved : fallback;
    } catch {
      return fallback;
    }
  });
  const update = (next) => {
    const resolved = typeof next === "function" ? next(value) : next;
    setValue(resolved);
    try {
      if (resolved === "") localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(resolved));
    } catch {
      /* Private browsing or full storage must not prevent using the UI. */
    }
  };
  return [value, update];
}
