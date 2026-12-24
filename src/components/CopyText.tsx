"use client";
import { useState } from "react";

export function CopyText({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed"); // Blocked by the browser. The text can still be selected.
    }
  }
  return (
    <button type="button" className="btn btn-quiet text-sm" onClick={copy}>
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select the text to copy it" : "Copy"}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
