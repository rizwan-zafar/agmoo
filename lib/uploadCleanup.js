import { unlink } from "fs/promises";
import path from "path";
import { normalizeProductImages } from "@/lib/product";

function uploadsDir() {
  return path.join(process.cwd(), "public", "uploads");
}

export function uploadFilenameFromStoredPath(storedPath) {
  if (!storedPath || typeof storedPath !== "string") return null;
  const trimmed = storedPath.trim();
  if (!trimmed || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return null;
  if (trimmed.startsWith("/images/")) return null;

  let filename = null;
  const uploadsMatch = trimmed.match(/^\/uploads\/([^?#]+)$/);
  if (uploadsMatch) {
    filename = uploadsMatch[1].split("/").pop();
  } else {
    const apiMatch = trimmed.match(/^\/api\/files\/uploads\/([^?#]+)$/);
    if (apiMatch) {
      try {
        filename = decodeURIComponent(apiMatch[1]).split("/").pop();
      } catch {
        return null;
      }
    }
  }

  if (!filename) return null;
  const safe = path.basename(filename);
  if (!safe || safe !== filename) return null;
  return safe;
}

export function isManagedUploadPath(storedPath) {
  return uploadFilenameFromStoredPath(storedPath) != null;
}

export async function deleteManagedUploadFile(storedPath) {
  const filename = uploadFilenameFromStoredPath(storedPath);
  if (!filename) return;

  const filePath = path.join(uploadsDir(), filename);
  try {
    await unlink(filePath);
  } catch (err) {
    if (err?.code !== "ENOENT") {
      console.error("Failed to delete upload file:", filePath, err);
    }
  }
}

function normalizePathList(value) {
  if (Array.isArray(value)) return normalizeProductImages(value);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

export function collectRemovedUploadPaths(before, after) {
  const beforeList = normalizePathList(before);
  const afterSet = new Set(normalizePathList(after));
  return beforeList.filter((p) => !afterSet.has(p) && isManagedUploadPath(p));
}

async function isUploadPathStillReferenced(prisma, storedPath, ignore = {}) {
  const normalized = String(storedPath || "").trim();
  if (!normalized || !isManagedUploadPath(normalized)) return false;

  const categoryWhere = { image: normalized };
  if (ignore.categoryId != null) {
    categoryWhere.NOT = { id: ignore.categoryId };
  }
  const categoryRef = await prisma.category.findFirst({
    where: categoryWhere,
    select: { id: true },
  });
  if (categoryRef) return true;

  const products = await prisma.product.findMany({
    where: {
      ...(ignore.productId != null ? { id: { not: ignore.productId } } : {}),
      images: { not: null },
    },
    select: { images: true },
  });

  for (const product of products) {
    const images = normalizePathList(product.images);
    if (images.includes(normalized)) return true;
  }

  return false;
}

export async function releaseUploadPaths(prisma, paths, ignore = {}) {
  const unique = [...new Set((paths || []).filter((p) => typeof p === "string" && p.trim()))];
  for (const storedPath of unique) {
    if (!isManagedUploadPath(storedPath)) continue;
    const inUse = await isUploadPathStillReferenced(prisma, storedPath, ignore);
    if (inUse) continue;
    await deleteManagedUploadFile(storedPath);
  }
}