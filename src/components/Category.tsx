import { ToggleButton } from "@/components/Controls";
import { CATEGORIES, CATEGORY_LABEL, type Category } from "@/lib/schema";

const COLOR: Record<Category, string> = {
  green: "bg-cat-green",
  yellow: "bg-cat-yellow",
  red: "bg-cat-red",
  blue: "bg-cat-blue",
};

export const CATEGORY_BORDER: Record<Category, string> = {
  green: "border-cat-green",
  yellow: "border-cat-yellow",
  red: "border-cat-red",
  blue: "border-cat-blue",
};

export function CategoryBadge({ category, short = false }: { category: Category; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[15px]">
      <span className={`inline-block w-3 h-3 ${COLOR[category]}`} aria-hidden />
      <span className={short ? "sr-only sm:not-sr-only" : ""}>{CATEGORY_LABEL[category]}</span>
    </span>
  );
}

export function CategoryStripe({ category }: { category: Category }) {
  return <span className={`block w-1 self-stretch ${COLOR[category]}`} aria-hidden />;
}

export function CategoryFilter({
  selected,
  onValueChange,
  legend,
  legendHidden = false,
  children,
}: {
  selected: Category[];
  onValueChange: (selected: Category[]) => void;
  legend: string;
  legendHidden?: boolean;
  children?: React.ReactNode;
}) {
  const toggle = (k: Category) => onValueChange(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);
  return (
    <fieldset>
      <legend className={legendHidden ? "sr-only" : "text-[15px] text-muted mb-1.5"}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((k) => (
          <ToggleButton key={k} isOn={selected.includes(k)} onClick={() => toggle(k)}>
            <CategoryBadge category={k} />
          </ToggleButton>
        ))}
        {children}
      </div>
    </fieldset>
  );
}

export function CategoryCounts({ entries, className = "" }: { entries: { category: Category }[]; className?: string }) {
  return (
    <p className={`flex flex-wrap gap-x-4 gap-y-1 text-[15px] tabular ${className}`}>
      {CATEGORIES.map((k) => (
        <span key={k} className="inline-flex gap-1.5">
          <CategoryBadge category={k} /> {entries.filter((e) => e.category === k).length}
        </span>
      ))}
    </p>
  );
}
