import { useId } from "react";

type TextFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  label: string;
  hint?: string;
  onValueChange: (value: string) => void;
};

export function TextField({ label, hint, onValueChange, className = "", ...rest }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onValueChange(e.target.value)}
        className="mt-1 w-full h-11 px-2 border border-ink bg-surface"
        {...rest}
      />
      {hint && (
        <p id={hintId} className="text-[14px] text-muted mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}
