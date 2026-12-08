export function getAttachment(text) {
  if (typeof text !== "string" || !text.startsWith("File: ")) return null;
  try {
    const url = new URL(text.slice(6).trim());
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com")
      return null;
    const name = decodeURIComponent(url.pathname.split("/").pop());
    const extension = name.split(".").pop().toLowerCase();
    const type = /^(png|jpe?g|gif|webp|bmp|svg|avif)$/.test(extension)
      ? "image"
      : /^(mp4|webm|mov)$/.test(extension)
        ? "video"
        : /^(mp3|wav|ogg|m4a|flac)$/.test(extension)
          ? "audio"
          : "file";
    return { url: url.href, name, type };
  } catch {
    return null;
  }
}
