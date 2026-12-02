import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const UPLOAD_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const UPLOAD_MAX_SIZE = 5 * 1024 * 1024;

export async function saveUploadedImage(file) {
  if (!file || typeof file === "string") {
    return { error: "No file provided", status: 400 };
  }
  if (!UPLOAD_ALLOWED_TYPES.includes(file.type)) {
    return { error: "Unsupported file type", status: 422 };
  }
  if (file.size > UPLOAD_MAX_SIZE) {
    return { error: "File is too large (max 5MB)", status: 422 };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const ext = path.extname(file.name) || "";
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(uploadsDir, safeName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return { url: `/uploads/${safeName}`, status: 201 };
}