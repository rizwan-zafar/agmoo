import { NextResponse } from "next/server";
import { saveUploadedImage } from "@/lib/uploadImage";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const result = await saveUploadedImage(file);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ url: result.url }, { status: result.status });
  } catch (error) {
    console.error("Customer shop pic upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}