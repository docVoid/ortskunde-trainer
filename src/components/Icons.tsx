import type { Direction } from "@/lib/schema";

export function Arrow({ direction, className = "" }: { direction: Direction; className?: string }) {
  const shared = {
    viewBox: "0 0 24 24",
    className,
    "aria-hidden": true,
    fill: "currentColor",
  } as const;
  switch (direction) {
    case "left":
      return (
        <svg {...shared}>
          <path d="M2 12 10 5v4.5h12v5H10V19z" />
        </svg>
      );
    case "right":
      return (
        <svg {...shared}>
          <path d="M22 12 14 5v4.5H2v5h12V19z" />
        </svg>
      );
    case "straight":
      return (
        <svg {...shared}>
          <path d="M12 2 5 10h4.5v12h5V10H19z" />
        </svg>
      );
    case "uturn":
      return (
        <svg {...shared}>
          <path d="M4 22V10a6 6 0 0 1 12 0v3h3.5L14 20l-5.5-7H12v-3a2 2 0 0 0-4 0v12z" />
        </svg>
      );
  }
}

export function Star({ solid, className = "" }: { solid: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square">
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  );
}

export function Checkmark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="m4 12.5 5 5L20 6.5" />
    </svg>
  );
}
