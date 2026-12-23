import { Brush, LayoutGrid, StickyNote } from 'lucide-react';

export const ALL_NOTES = { view: 'all', category: '' };
const PINNED = { view: 'pinned', category: '' };

const LAYOUTS = [
  { name: 'grid', label: 'Grid', Icon: LayoutGrid },
  { name: 'board', label: 'Board', Icon: StickyNote },
];

const isSame = (a, b) => a.view === b.view && a.category === b.category;

// The row above the notes: what to show on the left, how to show it on the right
export default function NoteFilters({ stats, filter, onFilter, layout, onLayout, onTidy }) {
  const chips = [
    { label: 'All notes', count: stats.total, filter: ALL_NOTES },
    { label: 'Pinned', count: stats.pinned, filter: PINNED },
    ...stats.categories.map(({ name, count }) => ({
      label: name,
      count,
      filter: { view: 'all', category: name },
    })),
  ];

  return (
    <div className="filters">
      <fieldset className="chips">
        <legend className="visually-hidden">Filter notes</legend>
        {chips.map((chip) => (
          <button
            key={`${chip.filter.view}-${chip.filter.category}`}
            type="button"
            aria-pressed={isSame(chip.filter, filter)}
            onClick={() => onFilter(chip.filter)}
          >
            {chip.label} <span>{chip.count}</span>
          </button>
        ))}
      </fieldset>
      {layout === 'board' && (
        <button type="button" className="tidy" onClick={onTidy}>
          <Brush />
          <span>Tidy up</span>
        </button>
      )}
      <fieldset className="layout-switch">
        <legend className="visually-hidden">Layout</legend>
        {LAYOUTS.map(({ name, label, Icon }) => (
          <button
            key={name}
            type="button"
            aria-pressed={layout === name}
            onClick={() => onLayout(name)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </fieldset>
    </div>
  );
}
