export default function EmptyState({ icon: Icon, title, description, action, actionLabel, onAction }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed py-12 sm:py-16 px-4 sm:px-6 text-center animate-fade-up"
      style={{ borderColor: 'var(--border-card)' }}
    >
      {Icon && (
        <div
          className="grid h-12 w-12 place-items-center rounded-full border"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--accent-color)',
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <p className="font-display text-sm sm:text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
        {title}
      </p>
      {description && (
        <p className="max-w-sm text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      )}
      {action ||
        (actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="btn-glass-primary mt-1 px-4 py-2 rounded-xl text-xs font-bold shadow-md cursor-pointer"
          >
            {actionLabel}
          </button>
        ) : null)}
    </div>
  );
}
