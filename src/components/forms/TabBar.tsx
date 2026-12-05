export interface Tab<T extends string> {
  id: T;
  label: string;
}

export function TabBar<T extends string>({ tabs, selected, onSelect, label }: { tabs: readonly Tab<T>[]; selected: T; onSelect: (id: T) => void; label: string }) {
  return (
    <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {tabs.map(({ id, label: tabLabel }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={selected === id}
          onClick={() => onSelect(id)}
          className={`h-10 px-3 border ${selected === id ? "border-ink bg-ink/8 font-semibold" : "border-rule"}`}
        >
          {tabLabel}
        </button>
      ))}
    </div>
  );
}
