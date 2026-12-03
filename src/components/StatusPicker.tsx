import type { ReadingStatus } from '../types';
import { STATUSES, statusLabel } from '../sourceTypes';
import { Icon, type IconName } from './Icon';
import { cx } from '../lib/util';
import { useT } from '../i18n';

export const STATUS_ICONS: Record<ReadingStatus, IconName> = {
  to_read: 'bookmark',
  reading: 'book',
  paused: 'pause',
  completed: 'check',
  abandoned: 'close',
};

/** Reading status as clear buttons with icons, plus a one-line explanation of the chosen one. */
export function StatusPicker({ value, onChange }: { value: ReadingStatus; onChange: (s: ReadingStatus) => void }) {
  const t = useT();
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('sf.status')}>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={value === s}
            onClick={() => onChange(s)}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition',
              value === s
                ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-400 dark:bg-sage-400 dark:text-ink-950'
                : 'border-ink-200 text-ink-600 hover:border-ink-300 dark:border-ink-700 dark:text-ink-300',
            )}
          >
            <Icon name={STATUS_ICONS[s]} className="w-3.5 h-3.5" />
            {statusLabel(t, s)}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-500 dark:text-ink-400">{t(`statusHint.${value}`)}</p>
    </div>
  );
}
