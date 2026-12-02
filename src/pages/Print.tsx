import { useNavigate } from 'react-router-dom';
import { useStore } from '../data/store';
import { journalMarkdown, markdownToHtml } from '../lib/export';
import { Button } from '../components/ui';
import { useT } from '../i18n';

/** Printable knowledge journal – "Save as PDF" from the system print dialog (works on iOS & Android). */
export function Print() {
  const { data } = useStore();
  const navigate = useNavigate();
  const t = useT();
  const html = markdownToHtml(journalMarkdown(data, t));
  return (
    <div className="min-h-dvh bg-white text-ink-900">
      <div className="sticky top-0 flex gap-2 border-b border-ink-200 bg-white/90 p-3 pt-[max(12px,env(safe-area-inset-top))] backdrop-blur print:hidden">
        <Button variant="secondary" size="sm" icon="back" onClick={() => navigate(-1)}>
          {t('c.back')}
        </Button>
        <Button size="sm" icon="download" onClick={() => window.print()}>
          {t('print.print')}
        </Button>
      </div>
      <article className="print-journal mx-auto max-w-2xl px-6 py-8" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
