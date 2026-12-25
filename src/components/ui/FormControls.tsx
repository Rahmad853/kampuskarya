"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

interface BaseFieldProps {
  label?: string;
  helper?: string;
  error?: string;
}

const baseInput =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-100 disabled:bg-slate-100 disabled:text-slate-500";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & BaseFieldProps>(
  ({ label, helper, error, className, id, required, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={fieldId}
          required={required}
          className={cn(baseInput, error && "border-red-500 focus:border-red-600 focus:ring-red-100", className)}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-red-700">{error}</p>
        ) : (
          helper && <p className="text-xs text-slate-500">{helper}</p>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & BaseFieldProps>(
  ({ label, helper, error, className, id, required, rows = 4, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          className={cn(baseInput, "min-h-[84px] resize-y", error && "border-red-500", className)}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-red-700">{error}</p>
        ) : (
          helper && <p className="text-xs text-slate-500">{helper}</p>
        )}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & BaseFieldProps>(
  ({ label, helper, error, className, id, required, children, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={fieldId}
          required={required}
          className={cn(baseInput, "h-10", error && "border-red-500", className)}
          {...props}
        >
          {children}
        </select>
        {error ? (
          <p className="text-xs font-medium text-red-700">{error}</p>
        ) : (
          helper && <p className="text-xs text-slate-500">{helper}</p>
        )}
      </div>
    );
  },
);
Select.displayName = "Select";
