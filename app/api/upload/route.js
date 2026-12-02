import { NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { saveUploadedImage, UPLOAD_ALLOWED_TYPES } from "@/lib/uploadImage";

const ADMIN_ALLOWED_TYPES = [...UPLOAD_ALLOWED_TYPES, "image/svg+xml"];

export async function POST(request) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ADMIN_ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 422 });
  }

  const result = await saveUploadedImage(file);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ url: result.url }, { status: result.status });
}