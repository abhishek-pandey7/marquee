"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

export const inputClass =
  "w-full rounded-[2px] border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 transition-colors duration-150 hover:border-muted/60 focus:border-accent focus:outline-none aria-[invalid=true]:border-danger";

export function Section({ title, hint, children, id }: { title: string; hint?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="flex flex-col gap-6 border-t border-line py-10 first:border-t-0 first:pt-2">
      <div className="flex flex-col gap-1">
        <h2 className="type-display text-4xl">{title}</h2>
        {hint ? <p className="max-w-[52ch] text-sm text-muted">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Right-aligned extra next to the label, e.g. a character count. */
  aside?: ReactNode;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
  className?: string;
};

export function Field({ label, hint, error, aside, children, className = "" }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children({ id, describedBy, invalid: !!error })}
      {error ? (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type TextProps = Omit<ComponentProps<"input">, "onChange" | "value"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  error?: string;
  max?: number;
  className?: string;
};

export function TextField({ label, value, onChange, hint, error, max, className, ...rest }: TextProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      className={className}
      aside={max ? <Counter value={value} max={max} /> : undefined}
    >
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className={`${inputClass} h-11`}
          {...rest}
        />
      )}
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  hint,
  error,
  max,
  rows = 4,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  error?: string;
  max?: number;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <Field label={label} hint={hint} error={error} aside={max ? <Counter value={value} max={max} /> : undefined}>
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          value={value}
          rows={rows}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className={`${inputClass} resize-y py-2.5 leading-relaxed`}
        />
      )}
    </Field>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  const left = max - value.trim().length;
  return (
    <span className={`tabular text-xs ${left < 0 ? "font-semibold text-danger" : left < 20 ? "text-ink" : "text-muted"}`} aria-live="polite">
      {left < 0 ? `${-left} over` : `${left} left`}
    </span>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex self-start rounded-[2px] border border-line p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-2 rounded-[2px] font-semibold transition-colors duration-150 ${
              size === "sm" ? "h-8 px-2.5 text-sm" : "h-10 px-4"
            } ${on ? "bg-ink text-surface" : "text-muted hover:text-ink"}`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Button({
  variant = "secondary",
  className = "",
  ...rest
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" }) {
  const look =
    variant === "primary"
      ? "bg-accent text-on-accent hover:brightness-110"
      : variant === "secondary"
        ? "border border-line text-ink hover:bg-raised"
        : "text-muted hover:bg-raised hover:text-ink";
  return (
    <button
      type="button"
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[2px] px-3.5 text-sm font-semibold transition-[background-color,filter,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 ${look} ${className}`}
      {...rest}
    />
  );
}
