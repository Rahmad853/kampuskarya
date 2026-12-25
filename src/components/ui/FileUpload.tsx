"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { storage } from "@/data";
import { MAX_UPLOAD_MB } from "@/lib/constants";
import { errorMessage } from "@/lib/utils";
import type { Attachment } from "@/types";
import { Button } from "./Button";

export function FileUpload({
  label,
  helper,
  folder,
  accept = "image/*,.pdf,.zip",
  multiple = false,
  maxFiles = 5,
  value,
  onChange,
}: {
  label?: string;
  helper?: string;
  folder: string;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  value: Attachment[];
  onChange: (files: Attachment[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const incoming = Array.from(fileList);
    if (!multiple && incoming.length > 1) {
      incoming.splice(1);
    }
    if (multiple && value.length + incoming.length > maxFiles) {
      setError(`Maksimal ${maxFiles} file.`);
      return;
    }

    for (const f of incoming) {
      if (f.size > MAX_UPLOAD_MB * 1024 * 1024) {
        setError(`Ukuran file "${f.name}" melebihi batas ${MAX_UPLOAD_MB} MB.`);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: Attachment[] = [];
      for (const f of incoming) {
        uploaded.push(await storage.upload(folder, f));
      }
      onChange(multiple ? [...value, ...uploaded] : uploaded);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const removeAt = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      {label && <label className="block text-sm font-medium text-slate-800">{label}</label>}
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button
          variant="secondary"
          size="sm"
          loading={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {!uploading && <Upload className="h-4 w-4" />}
          {uploading ? "Mengunggah..." : multiple ? "Pilih File" : value.length > 0 ? "Ganti File" : "Unggah File"}
        </Button>
        {helper && <span className="text-xs text-slate-500">{helper}</span>}
      </div>

      {error && <p className="text-xs font-medium text-red-700">{error}</p>}

      {value.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {value.map((att, idx) => {
            const isImg =
              att.contentType?.startsWith("image/") ||
              /\.(png|jpe?g|webp|gif|svg)$/i.test(att.name) ||
              att.url.startsWith("data:image/");
            return (
              <div
                key={`${att.name}-${idx}`}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2"
              >
                {isImg ? (
                  <img src={att.url} alt={att.name} className="h-12 w-12 rounded object-cover border border-slate-200 bg-white" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded border border-slate-200 bg-white text-slate-500">
                    <FileText className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-800">{att.name}</p>
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-navy-700 hover:underline"
                  >
                    Lihat file
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Hapus ${att.name}`}
                  className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
