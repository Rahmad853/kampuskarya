"use client";

import { useId, useRef, useState } from "react";
import { FileText, Loader2, Lock, Trash2, Upload } from "lucide-react";
import { storage } from "@/data";
import { isPrivatePurpose, UPLOAD_POLICY, type UploadPurpose } from "@/lib/upload-policy";
import { errorMessage } from "@/lib/utils";
import type { Attachment } from "@/types";
import { Button } from "./Button";
import { PrivateFileLink, PrivateImage } from "./PrivateFileView";

export function FileUpload({
  label,
  helper,
  purpose,
  orderId,
  multiple = false,
  maxFiles = 5,
  required = false,
  disabled = false,
  value,
  onChange,
}: {
  label?: string;
  helper?: string;
  purpose: UploadPurpose;
  orderId?: string;
  multiple?: boolean;
  maxFiles?: number;
  required?: boolean;
  disabled?: boolean;
  value: Attachment[];
  onChange: (files: Attachment[]) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rule = UPLOAD_POLICY[purpose];
  const isPrivate = isPrivatePurpose(purpose);
  const maxMbLabel = (rule.maxBytes / (1024 * 1024)).toFixed(1).replace(".0", "");

  const handleFiles = async (fileList: FileList | null) => {
    if (disabled || !fileList || fileList.length === 0) return;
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
      if (f.size <= 0) {
        setError(`File "${f.name}" kosong dan tidak dapat diunggah.`);
        return;
      }
      if (f.size > rule.maxBytes) {
        setError(`Ukuran file "${f.name}" melebihi batas ${maxMbLabel} MB.`);
        return;
      }
      if (f.type === "image/svg+xml" || /\.svg$/i.test(f.name)) {
        setError("Format SVG tidak diizinkan demi keamanan. Gunakan JPG, PNG, atau WebP.");
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: Attachment[] = [];
      for (const f of incoming) {
        uploaded.push(await storage.upload({ purpose, orderId }, f));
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
    if (disabled) return;
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={inputId} className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
          <span>
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </span>
          {isPrivate && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
              Privat
            </span>
          )}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={rule.accept}
          multiple={multiple}
          disabled={disabled || uploading}
          className="sr-only"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button
          variant="secondary"
          size="sm"
          loading={uploading}
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {!uploading && <Upload className="h-4 w-4" aria-hidden="true" />}
          {uploading ? "Mengunggah..." : multiple ? "Pilih File" : value.length > 0 ? "Ganti File" : "Unggah File"}
        </Button>
        <span className="text-xs text-slate-600">{helper ?? rule.helperLabel}</span>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {value.map((att, idx) => {
            const isImg =
              att.contentType?.startsWith("image/") ||
              /\.(png|jpe?g|webp)$/i.test(att.name) ||
              att.url.startsWith("data:image/");
            return (
              <div
                key={`${att.id ?? att.name}-${idx}`}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2"
              >
                {isImg ? (
                  <PrivateImage
                    src={att.url}
                    alt={att.name}
                    orderId={orderId}
                    className="h-12 w-12 rounded object-cover border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded border border-slate-200 bg-white text-slate-500">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-800">{att.name}</p>
                  <PrivateFileLink
                    url={att.url}
                    fileName={att.name}
                    orderId={orderId}
                    className="text-xs font-medium text-navy-700 hover:underline"
                  >
                    Lihat file
                  </PrivateFileLink>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    aria-label={`Hapus ${att.name}`}
                    className="rounded p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-700"
                  >
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
