import axios from "axios";
import { uploadFileRoute } from "./APIRoutes";

export async function uploadIcon(file) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("Choose an image smaller than 5 MB.");
  const form = new FormData();
  form.append("file", file);
  const { data } = await axios.post(uploadFileRoute, form);
  if (!data.fileUrl?.startsWith("https://res.cloudinary.com/"))
    throw new Error("Image upload failed.");
  return data.fileUrl;
}
