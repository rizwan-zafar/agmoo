import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { uploadContentTypeFromFilename } from "@/lib/uploadImage";

export async function GET(_request, { params }) {
  const { filename: filenameParam } = await params;
  if (!filenameParam) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const safe = path.basename(filenameParam);
  if (!safe || safe !== filenameParam) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filePath = path.join(process.cwd(), "public", "uploads", safe);

  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": uploadContentTypeFromFilename(safe),
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}