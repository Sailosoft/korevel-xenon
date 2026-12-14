"use client";

// BTForm.tsx — small, consistent form primitives shared by every tool.
// Styling mirrors the honey/amber + charcoal BT theme.

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Loader2, Play } from "lucide-react";

export interface BTFieldProps {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function BTField({
  label,
  hint,
  required,
  children,
  className = "",
}: BTFieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold text-[#5a4630]">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      {hint && <span className="text-[11px] text-[#8a7960]">{hint}</span>}
      {children}
    </label>
  );
}

const inputClass =
  "bt-focus w-full rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118] placeholder:text-[#b9a88c] disabled:opacity-60";

export function BTTextInput(
  props: InputHTMLAttributes<HTMLInputElement> & { className?: string },
) {
  const { className = "", ...rest } = props;
  return <input {...rest} className={`${inputClass} ${className}`} />;
}

export function BTNumberInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { className?: string }) {
  return (
    <input
      type="number"
      {...props}
      className={`${inputClass} ${className}`}
    />
  );
}

export function BTTextArea({
  className = "",
  value,
  maxLength,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string }) {
  const length = typeof value === "string" ? value.length : 0;
  return (
    <div className="flex flex-col gap-1">
      <textarea
        {...props}
        value={value}
        maxLength={maxLength}
        className={`${inputClass} min-h-24 resize-y ${className}`}
      />
      {maxLength !== undefined && (
        <span className="self-end text-[10px] text-[#b9a88c]">
          {length.toLocaleString()} / {maxLength.toLocaleString()}
        </span>
      )}
    </div>
  );
}

export interface BTSelectOption {
  value: string;
  label: string;
}

export function BTSelect({
  options,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options: BTSelectOption[];
  className?: string;
}) {
  return (
    <select {...props} className={`${inputClass} ${className}`}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function BTSlider({
  value,
  min,
  max,
  step = 1,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { className?: string }) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        {...props}
        value={value}
        min={min}
        max={max}
        step={step}
        className={`bt-focus h-2 flex-1 cursor-pointer accent-amber-500 ${className}`}
      />
      <span className="min-w-8 rounded-md bg-amber-500/15 px-2 py-0.5 text-center text-xs font-semibold text-[#5a4630]">
        {String(value)}
      </span>
    </div>
  );
}

export function BTButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  children: ReactNode;
}) {
  const variants: Record<string, string> = {
    primary:
      "bg-amber-500 text-[#2a2118] hover:bg-amber-400 border border-amber-600/30",
    secondary:
      "bg-amber-500/10 text-[#5a4630] hover:bg-amber-500/20 border border-[#ece2d0]",
    danger: "bg-rose-600 text-white hover:bg-rose-500",
    ghost: "text-[#7a6547] hover:bg-amber-500/10",
  };
  const { type = "button", disabled, onClick, ...rest } = props;
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`bt-focus inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface BTRunButtonProps {
  running: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
  missingVariables?: string[];
}

export function BTRunButton({
  running,
  disabled,
  onClick,
  label = "Run",
  missingVariables = [],
}: BTRunButtonProps) {
  const blocked = disabled || missingVariables.length > 0;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={blocked || running}
        className="bt-focus inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#2a2118] transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {running ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-4 w-4" />
        )}
        {running ? "Generating…" : label}
      </button>
      {missingVariables.length > 0 && (
        <span className="text-[11px] text-rose-600">
          Configure missing variables first.
        </span>
      )}
    </div>
  );
}

export function BTSpinner() {
  return (
    <div className="flex min-h-48 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
    </div>
  );
}
