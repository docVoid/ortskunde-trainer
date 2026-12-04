import Link from "next/link";
import { forwardRef } from "react";

type ButtonVariant = "primary" | "secondary" | "quiet";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-text font-semibold border border-accent hover:brightness-110",
  secondary: "border border-ink hover:bg-ink/5",
  quiet: "border border-rule text-muted hover:text-ink",
};

const BUTTON_BASE = "h-12 px-5 inline-flex items-center justify-center gap-2";

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: ButtonVariant }>(
  function Button({ kind = "secondary", className = "", ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={`${BUTTON_BASE} disabled:opacity-40 disabled:cursor-not-allowed ${VARIANT_CLASSES[kind]} ${className}`}
        {...rest}
      />
    );
  },
);

export function ButtonLink({ kind = "secondary", className = "", ...rest }: React.ComponentProps<typeof Link> & { kind?: ButtonVariant }) {
  return <Link className={`${BUTTON_BASE} ${VARIANT_CLASSES[kind]} ${className}`} {...rest} />;
}

export function ToggleButton({
  isOn,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { isOn: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      className={`h-10 px-3 border ${isOn ? "border-ink bg-ink/8 font-semibold" : "border-rule"} ${className}`}
      {...rest}
    />
  );
}

export function Checkbox({
  isOn,
  onValueChange,
  children,
  className = "",
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  isOn: boolean;
  onValueChange: (isOn: boolean) => void;
}) {
  return (
    <label className={`flex items-center gap-3 cursor-pointer ${className}`}>
      <input
        type="checkbox"
        className="w-5 h-5 accent-[var(--accent)]"
        checked={isOn}
        onChange={(e) => onValueChange(e.target.checked)}
        {...rest}
      />
      {children}
    </label>
  );
}

export function Feedback({ kind, children }: { kind: "correct" | "near" | "wrong" | "info"; children: React.ReactNode }) {
  const style = {
    correct: "border-ok text-ok",
    near: "border-warn text-warn",
    wrong: "border-accent text-accent",
    info: "border-rule text-ink",
  }[kind];
  return (
    <div role="status" className={`border-l-4 pl-3 py-1 ${style}`}>
      {children}
    </div>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="flex items-center gap-3 text-[15px] text-muted">
      <div className="flex-1 h-1 bg-rule" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <div className="h-1 bg-ink" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </div>
      <span className="tabular">
        {value}/{max}
      </span>
    </div>
  );
}
