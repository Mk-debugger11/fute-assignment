"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type DragEvent } from "react";
import { Icon } from "./icon";

const MAX_BYTES = 2 * 1024 * 1024;
type Picked = { file: File; text?: string; url?: string };

// Quick checks for a fast answer. The server checks everything again.
function problemWith(file: File) {
  if (!/\.(txt|pdf)$/i.test(file.name)) return "Only TXT and PDF files can be uploaded.";
  if (file.size > MAX_BYTES) return "This file is larger than 2 MB.";
  if (file.size === 0) return "This file is empty.";
}

export function BriefUpload({ action, nextVersion }: { action: string; nextVersion: number }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Picked>();
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<number>(); // 0 to 100 while sending
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<number>();
  const busy = progress !== undefined;

  // Frees the PDF preview when another file is chosen.
  useEffect(() => () => { if (picked?.url) URL.revokeObjectURL(picked.url); }, [picked]);

  async function choose(file?: File) {
    if (!file || busy) return;
    setSaved(undefined);
    const problem = problemWith(file);
    setError(problem);
    if (problem) return setPicked(undefined);
    if (/\.pdf$/i.test(file.name)) setPicked({ file, url: URL.createObjectURL(new Blob([file], { type: "application/pdf" })) });
    else setPicked({ file, text: (await file.text()).trim().slice(0, 600) });
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    void choose(event.dataTransfer.files[0]);
  }

  // XMLHttpRequest, because fetch cannot report upload progress.
  function upload() {
    if (!picked) return;
    const body = new FormData();
    body.set("file", picked.file);
    const request = new XMLHttpRequest();
    request.open("POST", action);
    request.responseType = "json";
    request.upload.onprogress = (event) => setProgress(Math.round((event.loaded / event.total) * 100));
    request.onload = () => {
      setProgress(undefined);
      if (request.status !== 201) return setError(request.response?.error ?? "Something went wrong. Please try again.");
      setPicked(undefined);
      setSaved(request.response.number);
      router.refresh();
    };
    request.onerror = () => {
      setProgress(undefined);
      setError("The server could not be reached. Please try again.");
    };
    setError(undefined);
    setProgress(0);
    request.send(body);
  }

  return (
    <div className="space-y-3">
      <label
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`flex cursor-pointer items-center gap-4 rounded-lg border border-dashed p-4 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lamp ${over ? "border-lamp bg-lamp/12" : "border-paper/30 hover:border-lamp/70"}`}
      >
        <Icon name="upload" className="size-7 text-lamp" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{over ? "Drop to choose this file" : (picked?.file.name ?? "Drop a brief here, or browse")}</span>
          <span className="block text-sm text-stone">
            {picked ? `${Math.max(1, Math.round(picked.file.size / 1024))} KB. Click to choose another.` : "TXT or PDF with real text, up to 2 MB"}
          </span>
        </span>
        <input
          type="file"
          accept=".txt,.pdf"
          disabled={busy}
          className="sr-only"
          onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }}
        />
      </label>

      <AnimatePresence initial={false}>
        {picked && (
          <motion.div key="preview" className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {picked.url ? (
              <iframe src={`${picked.url}#toolbar=0`} title="Preview of the PDF" className="h-52 w-full rounded-lg bg-paper" />
            ) : (
              <p className="max-h-36 overflow-y-auto rounded-lg bg-paper p-4 font-display whitespace-pre-wrap text-ink">{picked.text || "This file has no text."}</p>
            )}
            <button type="button" onClick={upload} disabled={busy} className="button main mt-3 w-full">
              {busy ? (progress < 100 ? `Uploading ${progress}%` : "Reading the document…") : `Upload as version ${nextVersion}`}
            </button>
            {busy && <span aria-hidden className="mt-2 block h-0.5 origin-left bg-lamp transition-transform" style={{ transform: `scaleX(${progress / 100})` }} />}
          </motion.div>
        )}
      </AnimatePresence>
      {error && <p role="alert" className="notice">{error}</p>}
      {saved && <p role="status" className="flex items-center gap-2 text-lamp"><Icon name="check" /> Version {saved} is saved.</p>}
    </div>
  );
}
