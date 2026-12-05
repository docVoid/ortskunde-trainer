"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import { DIRECTION_LABEL, DIRECTIONS, type Direction } from "@/lib/schema";
import { Arrow } from "./Icons";

const CROSS_STROKE_WIDTH = 2.5;

interface Props {
  value: Direction | null;
  onChange?: (r: Direction) => void;
  solution?: Direction | null;
  size?: "small" | "large";
  ariaLabel?: string;
  withArrows?: boolean;
}

export function DirectionPicker({ value, onChange, solution, size = "large", ariaLabel = "Richtung", withArrows = true }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const readOnly = !onChange;
  const cell = size === "large" ? "w-12 h-12" : "w-7 h-7";
  const arrow = size === "large" ? "w-6 h-6" : "w-4 h-4";
  const activeIndex = value ? DIRECTIONS.indexOf(value) : 0;

  function handleKey(e: React.KeyboardEvent, i: number) {
    if (!onChange) return;
    let target = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") target = (i + 1) % 4;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") target = (i + 3) % 4;
    if (target >= 0) {
      e.preventDefault();
      onChange(DIRECTIONS[target]);
      refs.current[target]?.focus();
    }
  }

  return (
    <div role={readOnly ? "group" : "radiogroup"} aria-label={ariaLabel} className="inline-flex flex-col">
      {withArrows && (
        <div className="flex" aria-hidden>
          {DIRECTIONS.map((r) => (
            <span key={r} className={`${cell.split(" ")[0]} flex justify-center pb-0.5`}>
              <Arrow direction={r} className={arrow} />
            </span>
          ))}
        </div>
      )}
      <div className="flex border border-ink">
        {DIRECTIONS.map((r, i) => {
          const chosen = value === r;
          const isSolution = solution === r;
          const wrong = solution && chosen && !isSolution;
          return (
            <button
              key={r}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role={readOnly ? undefined : "radio"}
              aria-checked={readOnly ? undefined : chosen}
              aria-pressed={readOnly ? chosen : undefined}
              aria-label={DIRECTION_LABEL[r]}
              title={DIRECTION_LABEL[r]}
              tabIndex={readOnly ? -1 : i === activeIndex ? 0 : -1}
              disabled={readOnly}
              onClick={() => onChange?.(r)}
              onKeyDown={(e) => handleKey(e, i)}
              className={`${cell} flex items-center justify-center ${i > 0 ? "border-l border-ink" : ""} ${
                isSolution ? "bg-ok/15" : ""
              } ${readOnly ? "cursor-default" : "hover:bg-ink/5 cursor-pointer"} disabled:opacity-100`}
            >
              {chosen && <X aria-hidden strokeWidth={CROSS_STROKE_WIDTH} className={`${size === "large" ? "w-8 h-8" : "w-5 h-5"} ${wrong ? "text-accent" : "text-cat-blue"}`} />}
              {!chosen && isSolution && <span className="sr-only">richtig wäre {DIRECTION_LABEL[r]}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
