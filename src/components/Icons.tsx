import { ArrowLeft, ArrowRight, ArrowUp, Star as LucideStar, Undo2, type LucideIcon } from "lucide-react";
import type { Direction } from "@/lib/schema";

const DIRECTION_ICON: Record<Direction, LucideIcon> = {
  left: ArrowLeft,
  straight: ArrowUp,
  right: ArrowRight,
  uturn: Undo2,
};

const UTURN_ROTATION = "-rotate-90";
const ARROW_STROKE_WIDTH = 2.75;

export function Arrow({ direction, className = "" }: { direction: Direction; className?: string }) {
  const Icon = DIRECTION_ICON[direction];
  const rotation = direction === "uturn" ? UTURN_ROTATION : "";
  return <Icon aria-hidden strokeWidth={ARROW_STROKE_WIDTH} className={`${rotation} ${className}`} />;
}

export function Star({ solid, className = "" }: { solid: boolean; className?: string }) {
  return <LucideStar aria-hidden fill={solid ? "currentColor" : "none"} className={className} />;
}
