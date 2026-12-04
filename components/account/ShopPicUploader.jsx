"use client";

import { useRef, useState } from "react";
import { useToast } from "@/components/common/ToastContext";
import { publicUploadUrl } from "@/lib/utils";

export default function ShopPicUploader({ value, onChange, error, onUploadingChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const setUploadingState = (next) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setUploadingState(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/auth/customer/upload-shop-pic", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed", "error");
        return;
      }
      onChange(data.url);
    } catch {
      showToast("Upload failed. Please try again.", "error");
    } finally {
      setUploadingState(false);
    }
  };

  const previewSrc = value ? publicUploadUrl(value) : "";

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-stone-700">Shop photo</span>
      <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-3">
        <div className="h-20 w-20 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center flex-shrink-0">
          {previewSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="Shop preview" className="h-full w-full object-cover" />
          ) : (
            <span className="text-2xl text-stone-300" aria-hidden>
              🏪
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 min-w-0">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60 text-left"
          >
            {uploading ? "Uploading…" : value ? "Change photo" : "Upload shop photo"}
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => onChange("")}
              disabled={uploading}
              className="text-xs text-red-600 hover:text-red-800 text-left disabled:opacity-60"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}