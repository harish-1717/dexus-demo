import { Loader2 } from 'lucide-react';

/**
 * Shared responsive container and table primitives for all DEXUS Admin tables.
 * Enforces `table-fixed` layout, consistent column widths, hover/border rhythm,
 * touch-enabled horizontal scrolling inside the table card (never leaking to page width),
 * and compact icon actions with tooltips.
 */
export function AdminTableContainer({
  children,
  header = null,
  footer = null,
  variant = 'glass', // 'glass' | 'nested'
  className = '',
}) {
  const wrapperClass =
    variant === 'nested'
      ? 'w-full max-w-full overflow-hidden rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/75'
      : 'dexus-glass w-full max-w-full overflow-hidden rounded-3xl';

  return (
    <div className={`${wrapperClass} ${className}`}>
      {header}
      <div
        className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {children}
      </div>
      {footer}
    </div>
  );
}

export function AdminDataTable({
  columns = [],
  minWidthClass = 'min-w-[820px]',
  children,
}) {
  return (
    <table className={`w-full ${minWidthClass} table-fixed border-collapse text-left text-xs lg:text-[13px]`}>
      {columns.length > 0 && (
        <colgroup>
          {columns.map((col, idx) => (
            <col key={col.key || idx} className={col.widthClass || ''} />
          ))}
        </colgroup>
      )}
      {children}
    </table>
  );
}

export function AdminThead({ children, subtle = false }) {
  return (
    <thead
      className={`border-b ${
        subtle
          ? 'border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/85 text-[10px] text-slate-500 dark:text-slate-400'
          : 'border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/90 text-[11px] text-[#9AD8F5]'
      } font-mono font-bold uppercase tracking-wider`}
    >
      {children}
    </thead>
  );
}

export function AdminTh({
  children,
  align = 'left',
  className = '',
}) {
  const alignClass =
    align === 'right'
      ? 'text-right'
      : align === 'center'
      ? 'text-center'
      : 'text-left';

  return (
    <th className={`whitespace-nowrap px-3.5 py-3 align-middle ${alignClass} ${className}`}>
      {children}
    </th>
  );
}

export function AdminTbody({ children }) {
  return <tbody className="divide-y divide-white/[0.06]">{children}</tbody>;
}

export function AdminTr({
  children,
  onClick = null,
  className = '',
}) {
  return (
    <tr
      onClick={onClick || undefined}
      className={`transition-colors hover:bg-white/[0.04] ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
}

export function AdminTd({
  children,
  align = 'left',
  className = '',
}) {
  const alignClass =
    align === 'right'
      ? 'text-right'
      : align === 'center'
      ? 'text-center'
      : 'text-left';

  return (
    <td className={`px-3.5 py-3 align-middle ${alignClass} ${className}`}>
      {children}
    </td>
  );
}

export function AdminEmptyRow({ colSpan, message = 'No records found.' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {message}
      </td>
    </tr>
  );
}

export function AdminCellText({
  value = '',
  subValue = '',
  mono = false,
  lines = 2,
  className = 'text-slate-700 dark:text-slate-200',
  subClassName = 'text-slate-500 dark:text-slate-400',
}) {
  const display = value !== null && value !== undefined && String(value).trim() !== '' ? String(value) : '—';
  const clampClass = lines === 1 ? 'truncate' : 'line-clamp-2 break-words leading-snug';

  return (
    <div className="min-w-0">
      <div
        title={display !== '—' ? display : undefined}
        className={`${clampClass} ${mono ? 'font-mono' : ''} ${className}`}
      >
        {display}
      </div>
      {subValue ? (
        <div
          title={String(subValue)}
          className={`mt-0.5 truncate text-[11px] ${subClassName}`}
        >
          {subValue}
        </div>
      ) : null}
    </div>
  );
}

export function AdminActionGroup({ children }) {
  return (
    <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
      {children}
    </div>
  );
}

const ACTION_VARIANTS = {
  neutral: 'border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 hover:border-white/35 hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white',
  cyan: 'border-cyan-400/35 bg-cyan-400/10 text-cyan-700 dark:text-[#40F0FF] hover:bg-cyan-400/20',
  emerald: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/35 hover:text-slate-950 dark:hover:text-white',
  rose: 'border-rose-400/35 bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25',
  amber: 'border-amber-400/35 bg-amber-400/10 text-amber-800 dark:text-amber-300 hover:bg-amber-400/20',
};

export function AdminIconButton({
  icon: Icon,
  label,
  variant = 'neutral',
  disabled = false,
  loading = false,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        onClick?.(e);
      }}
      disabled={disabled || loading}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-45 ${
        ACTION_VARIANTS[variant] || ACTION_VARIANTS.neutral
      }`}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
    </button>
  );
}
