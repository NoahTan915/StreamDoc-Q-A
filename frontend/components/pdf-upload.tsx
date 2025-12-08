"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, FileText, CheckCircle2, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type UploadStatus = "idle" | "dragging" | "uploading" | "success" | "error";

interface UploadResult {
  filename: string;
  chunks_indexed: number;
  message: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface PdfUploadProps {
  onUploadSuccess?: () => void;
}

export function PdfUpload({ onUploadSuccess }: PdfUploadProps) {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const resetState = useCallback(() => {
    setStatus("idle");
    setFileName(null);
    setResult(null);
    setErrorMessage(null);
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setStatus("error");
      setErrorMessage("Only PDF files are accepted.");
      return;
    }

    setStatus("uploading");
    setFileName(file.name);
    setResult(null);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.detail ?? `Upload failed (${res.status})`);
      }

      const data: UploadResult = await res.json();
      setResult(data);
      setStatus("success");
      onUploadSuccess?.();
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Network error — is the backend running?",
      );
    }
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    setStatus("dragging");
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setStatus((s) => (s === "dragging" ? "idle" : s));
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounterRef.current = 0;

      const file = e.dataTransfer.files[0];
      if (file) uploadFile(file);
    },
    [uploadFile],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) uploadFile(file);
      e.target.value = "";
    },
    [uploadFile],
  );

  const isDragging = status === "dragging";
  const isUploading = status === "uploading";
  const isSuccess = status === "success";
  const isError = status === "error";

  return (
    <div className="w-full">
      <div
        id="pdf-drop-zone"
        role="button"
        tabIndex={0}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!isUploading) fileInputRef.current?.click();
          }
        }}
        className={`
          group relative cursor-pointer
          rounded-2xl border border-dashed
          transition-all duration-300 ease-out
          ${isDragging
            ? "border-blue-500 bg-blue-500/5 scale-[1.01]"
            : isUploading
              ? "border-blue-500/50 bg-blue-500/[0.03]"
              : isSuccess
                ? "border-emerald-500/50 bg-emerald-500/5"
                : isError
                  ? "border-destructive/50 bg-destructive/5"
                  : "border-white/10 hover:border-white/20 bg-transparent"
          }
        `}
      >
        <input
          ref={fileInputRef}
          id="pdf-file-input"
          type="file"
          accept=".pdf,application/pdf"
          className="sr-only"
          onChange={handleFileChange}
          disabled={isUploading}
        />

        <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
          {/* Icon */}
          <div
            className={`
              size-10 rounded-full flex items-center justify-center
              transition-all duration-300
              ${isDragging
                ? "bg-blue-500/15 text-blue-500 scale-110"
                : isUploading
                  ? "bg-blue-500/10 text-blue-500 animate-pulse"
                  : isSuccess
                    ? "bg-emerald-500/15 text-emerald-500"
                    : isError
                      ? "bg-destructive/15 text-destructive"
                      : "bg-white/5 text-zinc-300 group-hover:bg-white/10"
              }
            `}
          >
            {isSuccess ? (
              <CheckCircle2 className="size-6" />
            ) : isError ? (
              <AlertCircle className="size-6" />
            ) : (
              <Upload
                className={`size-6 transition-transform duration-300 ${isDragging ? "-translate-y-1" : ""}`}
              />
            )}
          </div>

          {/* Text */}
          {isUploading ? (
            <div className="space-y-1">
              <p className="text-sm font-medium text-primary">
                Uploading…
              </p>
              <p className="text-xs text-muted-foreground truncate max-w-[240px]">
                <FileText className="inline size-3.5 mr-1 -mt-0.5" />
                {fileName}
              </p>
            </div>
          ) : isSuccess && result ? (
            <div className="space-y-1">
              <p className="text-sm font-medium text-emerald-500">
                Upload successful!
              </p>
              <p className="text-xs text-muted-foreground">
                <FileText className="inline size-3.5 mr-1 -mt-0.5" />
                {result.filename} — {result.chunks_indexed} chunks indexed
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 text-xs h-7"
                onClick={(e) => {
                  e.stopPropagation();
                  resetState();
                }}
              >
                Upload another
              </Button>
            </div>
          ) : isError ? (
            <div className="space-y-1">
              <p className="text-sm font-medium text-destructive">
                {errorMessage}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 text-xs h-7"
                onClick={(e) => {
                  e.stopPropagation();
                  resetState();
                }}
              >
                <X className="size-3 mr-1" />
                Dismiss
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-300">
                {isDragging ? "Drop your PDF here" : "Click to upload or drag and drop"}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">
                PDF, TXT, MD or DOCX (max. 10MB)
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
