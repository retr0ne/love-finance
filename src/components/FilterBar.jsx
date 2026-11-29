import { SlidersHorizontal, X } from 'lucide-react';

const CRITICALITY_OPTIONS = [
  { value: 'Todas', label: 'Todas' },
  { value: 'Urgente', label: 'Urgente' },
  { value: 'Necesario', label: 'Necesario' },
  { value: 'Deseable', label: 'Deseable' },
  { value: 'Lujo', label: 'Lujo' },
];

export default function FilterBar({
  activeTab,
  onTabChange,
  pendingCount = 0,
  purchasedCount = 0,
  categories = [],
  selectedCategory,
  onCategoryChange,
  selectedCriticality,
  onCriticalityChange,
}) {
  const hasActiveFilters =
    selectedCategory !== 'Todas' || selectedCriticality !== 'Todas';

  return (
    <div className="space-y-3">
      {/* Segmented control en cápsula Liquid Glass */}
      <div className="liquid-glass grid grid-cols-2 rounded-full p-1">
        <button
          type="button"
          onClick={() => onTabChange('pending')}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
            activeTab === 'pending'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Pendientes{' '}
          <span
            className={`ml-0.5 text-[11px] ${
              activeTab === 'pending' ? 'opacity-85' : 'opacity-70'
            }`}
          >
            ({pendingCount})
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('purchased')}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
            activeTab === 'purchased'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Comprados{' '}
          <span
            className={`ml-0.5 text-[11px] ${
              activeTab === 'purchased' ? 'opacity-85' : 'opacity-70'
            }`}
          >
            ({purchasedCount})
          </span>
        </button>
      </div>

      {/* Scroll horizontal de categorías con cápsulas Liquid Glass */}
      <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => onCategoryChange('Todas')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
            selectedCategory === 'Todas'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.32)]'
              : 'liquid-glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Todas
        </button>

        {categories.map((category) => {
          const isSelected = Number(selectedCategory) === Number(category.id);
          return (
            <button
              key={category.id}
              type="button"
              onClick={() =>
                onCategoryChange(isSelected ? 'Todas' : category.id)
              }
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
                isSelected
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.32)]'
                  : 'liquid-glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span aria-hidden="true">{category.emoji}</span>
              <span>{category.name}</span>
            </button>
          );
        })}
      </div>

      {/* Fila compacta de filtro por criticidad + limpiar filtros */}
      <div className="flex items-center justify-between gap-2">
        <div className="relative flex min-w-0 items-center">
          <SlidersHorizontal
            className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]"
            strokeWidth={1.8}
          />
          <select
            aria-label="Filtrar por criticidad"
            value={selectedCriticality}
            onChange={(e) => onCriticalityChange(e.target.value)}
            className="liquid-glass-pill py-1.5 pl-8 pr-3.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            {CRITICALITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.value === 'Todas'
                  ? 'Prioridad: Todas'
                  : `Prioridad: ${option.label}`}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              onCategoryChange('Todas');
              onCriticalityChange('Todas');
            }}
            className="liquid-glass-pill inline-flex shrink-0 items-center gap-1 px-3 py-1 text-xs font-medium text-[var(--accent-text)]"
          >
            <X className="h-3 w-3" strokeWidth={2} />
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}
