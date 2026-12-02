import { useEffect, useState, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';
import { cx } from '../lib/util';
import type { Source } from '../types';
import { typeConfig, typeLabel } from '../sourceTypes';
import { useT } from '../i18n';

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; icon?: IconName }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none',
        size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-[15px]',
        variant === 'primary' && 'bg-sage-600 text-white hover:bg-sage-700 dark:bg-sage-500 dark:hover:bg-sage-400 dark:text-ink-950',
        variant === 'secondary' && 'bg-ink-100 text-ink-800 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-100 dark:hover:bg-ink-700',
        variant === 'ghost' && 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800',
        variant === 'danger' && 'text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40',
        className,
      )}
    >
      {icon && <Icon name={icon} className={size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, className, active, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; active?: boolean }) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center justify-center w-10 h-10 rounded-xl transition',
        active ? 'bg-sage-100 text-sage-700 dark:bg-sage-900/60 dark:text-sage-200' : 'text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-800',
        className,
      )}
    >
      <Icon name={icon} filled={active && (icon === 'star' || icon === 'heart')} />
    </button>
  );
}

const fieldCls =
  'w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-[16px] text-ink-900 placeholder:text-ink-400 outline-none transition focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100 dark:placeholder:text-ink-500';

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-600 dark:text-ink-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  );
}

export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldCls, className)} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(fieldCls, 'leading-relaxed', className)} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(fieldCls, 'appearance-none bg-[length:16px] pr-9', className)} />;

/** Auto-growing textarea, so short notes stay small and long reflections can grow. */
export function AutoTextarea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Textarea
      {...p}
      onInput={(e) => {
        const t = e.currentTarget;
        t.style.height = 'auto';
        t.style.height = Math.min(t.scrollHeight, 480) + 'px';
      }}
    />
  );
}

export function Chip({ children, active, onClick, icon }: { children: ReactNode; active?: boolean; onClick?: () => void; icon?: IconName }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] transition',
        active
          ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-400 dark:bg-sage-400 dark:text-ink-950'
          : 'border-ink-200 text-ink-600 hover:border-ink-300 dark:border-ink-700 dark:text-ink-300',
      )}
    >
      {icon && <Icon name={icon} className="w-3.5 h-3.5" />}
      {children}
    </button>
  );
}

export function TagPill({ name }: { name: string }) {
  return <span className="inline-block rounded-md bg-ink-100 px-1.5 py-0.5 text-xs text-ink-600 dark:bg-ink-800 dark:text-ink-300">#{name}</span>;
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={cx('rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-ink-800 dark:bg-ink-900', onClick && 'cursor-pointer transition hover:border-ink-300 dark:hover:border-ink-700', className)}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between first:mt-0">
      <h2 className="text-[13px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-[28px] font-semibold leading-tight text-ink-900 dark:text-ink-50">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-200 px-6 py-10 text-center dark:border-ink-800">
      <div className="mb-3 rounded-2xl bg-sage-50 p-3 text-sage-600 dark:bg-sage-900/40 dark:text-sage-300">
        <Icon name={icon} className="w-6 h-6" />
      </div>
      <p className="font-medium text-ink-800 dark:text-ink-100">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-500 dark:text-ink-400">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stars({ value, onChange, size = 'w-5 h-5' }: { value: number | null; onChange?: (v: number | null) => void; size?: string }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(value === n ? null : n)}
          className={cx('p-0.5', (value ?? 0) >= n ? 'text-amber-500' : 'text-ink-300 dark:text-ink-600')}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >
          <Icon name="star" className={size} filled={(value ?? 0) >= n} />
        </button>
      ))}
    </div>
  );
}

/** Comma / enter separated tag input with suggestions. */
export function TagInput({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const [text, setText] = useState('');
  const add = (raw: string) => {
    const parts = raw.split(/[,\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean);
    if (!parts.length) return;
    onChange(Array.from(new Set([...value, ...parts])));
    setText('');
  };
  const sugg = suggestions.filter((s) => !value.includes(s) && (!text || s.toLowerCase().includes(text.toLowerCase().replace(/^#/, '')))).slice(0, 6);
  return (
    <div>
      <div className={cx(fieldCls, 'flex flex-wrap items-center gap-1.5 py-2')}>
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-sage-50 px-2 py-0.5 text-sm text-sage-700 dark:bg-sage-900/50 dark:text-sage-200">
            #{t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
              <Icon name="close" className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => (/[, ]$/.test(e.target.value) ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(text);
            } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => add(text)}
          placeholder={value.length ? '' : '#tag'}
          className="min-w-[80px] flex-1 bg-transparent text-[16px] outline-none"
        />
      </div>
      {sugg.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {sugg.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="rounded-md px-1.5 py-0.5 text-xs text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800">
              +#{s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const TYPE_TINT: Record<string, string> = {
  book: 'from-sage-100 to-sage-200 text-sage-700 dark:from-sage-900 dark:to-sage-800 dark:text-sage-200',
  chapter: 'from-sage-50 to-sage-100 text-sage-600 dark:from-sage-900 dark:to-ink-800 dark:text-sage-300',
  journal_article: 'from-sky-50 to-sky-100 text-sky-700 dark:from-sky-950 dark:to-ink-800 dark:text-sky-300',
  newspaper_article: 'from-ink-100 to-ink-200 text-ink-700 dark:from-ink-800 dark:to-ink-700 dark:text-ink-200',
  magazine_article: 'from-rose-50 to-rose-100 text-rose-700 dark:from-rose-950 dark:to-ink-800 dark:text-rose-300',
  web_article: 'from-indigo-50 to-indigo-100 text-indigo-700 dark:from-indigo-950 dark:to-ink-800 dark:text-indigo-300',
  essay: 'from-orange-50 to-orange-100 text-orange-700 dark:from-orange-950 dark:to-ink-800 dark:text-orange-300',
  religious_text: 'from-amber-50 to-yellow-100 text-amber-700 dark:from-yellow-950 dark:to-ink-800 dark:text-amber-300',
  other: 'from-ink-50 to-ink-100 text-ink-600 dark:from-ink-900 dark:to-ink-800 dark:text-ink-300',
};

/** Cover image or a calm type tile for sources without a cover. */
export function SourceCover({ source, className }: { source: Source; className?: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [source.cover_url]);
  const cfg = typeConfig(source.type);
  if (source.cover_url && !broken) {
    return <img src={source.cover_url} alt="" onError={() => setBroken(true)} className={cx('aspect-[2/3] w-full rounded-xl object-cover shadow-sm', className)} />;
  }
  return (
    <div className={cx('flex aspect-[2/3] w-full flex-col justify-between rounded-xl bg-gradient-to-br p-3', TYPE_TINT[source.type], className)}>
      <Icon name={cfg.icon} className="w-5 h-5 opacity-80" />
      <p className="line-clamp-4 font-serif text-[13px] font-medium leading-snug">{source.title}</p>
    </div>
  );
}

export function TypeIcon({ type, className = 'w-4 h-4' }: { type: Source['type']; className?: string }) {
  const t = useT();
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br p-1.5', TYPE_TINT[type])} title={typeLabel(t, type)}>
      <Icon name={typeConfig(type).icon} className={className} />
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
      <div className="h-full rounded-full bg-sage-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function progressOf(s: Source): number | null {
  const cfg = typeConfig(s.type);
  if (s.status === 'completed') return 100;
  if (cfg.progress === 'pages' && s.total_pages && s.current_page != null) return Math.round((s.current_page / s.total_pages) * 100);
  if (cfg.progress === 'percent' && s.progress_percent != null) return s.progress_percent;
  return null;
}
