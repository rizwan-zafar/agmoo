"use client";

import { useRef, useState } from "react";
import Button from "@/components/common/Button";
import { useToast } from "@/components/common/ToastContext";
import { orderReceiptUrl } from "@/lib/orderReceipt";

async function fetchReceiptFile(ids) {
  const res = await fetch(orderReceiptUrl(ids));
  if (!res.ok) throw new Error("Receipt request failed");
  const name = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1];
  return new File([await res.blob()], name || "agmoo-orders.pdf", { type: "application/pdf" });
}

function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Sends the receipt PDF itself to the device's share menu (WhatsApp and others).
 * Where files cannot be shared, the PDF is downloaded to be attached by hand.
 * Give it a key per set of ids, so a prepared file is never reused for other orders.
 */
export default function ShareReceiptButton({ ids }) {
  const { showToast } = useToast();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  const share = async () => {
    setBusy(true);
    setReady(false);
    try {
      fileRef.current ||= await fetchReceiptFile(ids);
      const data = { files: [fileRef.current] };

      if (!navigator.canShare?.(data)) {
        downloadFile(fileRef.current);
        showToast("This browser can't share files. PDF downloaded, attach it in WhatsApp.");
        return;
      }

      await navigator.share(data);
    } catch (error) {
      if (error?.name === "AbortError") return; // The customer closed the share menu.
      if (error?.name === "NotAllowedError" && fileRef.current) {
        // Some phones only open the menu directly from a tap; the PDF is ready for the next one.
        setReady(true);
        return;
      }
      showToast("Could not share the receipt. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" className="w-full" loading={busy} disabled={ids.length === 0} onClick={share}>
      {ready ? "PDF ready, tap to share" : "Share on WhatsApp"}
    </Button>
  );
}
