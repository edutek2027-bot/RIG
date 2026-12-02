import type { EntryKind, ReadingStatus, SourceType } from './types';
import type { IconName } from './components/Icon';
import { hasKey, type T } from './i18n';

export type FieldInput = 'text' | 'number' | 'date' | 'url';

/** A type-specific field. `column` fields map to a top-level source column, others live in `details`. */
export interface TypeField {
  key: string;
  label: string;
  input?: FieldInput;
  placeholder?: string;
  column?: 'publication' | 'doi' | 'isbn' | 'total_pages';
}

export type ProgressMode = 'pages' | 'percent' | 'binary';

export interface SourceTypeConfig {
  id: SourceType;
  icon: IconName;
  progress: ProgressMode;
  publishedLabel: string;
  fields: TypeField[];
  summaryTemplate: string;
}

export const SOURCE_TYPES: SourceTypeConfig[] = [
  {
    id: 'book',
    icon: 'book',
    progress: 'pages',
    publishedLabel: 'field.year',
    summaryTemplate: 'book',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.publisher' },
      { key: 'isbn', column: 'isbn', label: 'field.isbn' },
      { key: 'total_pages', column: 'total_pages', label: 'field.pages', input: 'number' },
      { key: 'edition', label: 'field.edition', placeholder: '3' },
    ],
  },
  {
    id: 'chapter',
    icon: 'bookmark',
    progress: 'binary',
    publishedLabel: 'field.year',
    summaryTemplate: 'book',
    fields: [
      { key: 'book_title', label: 'field.book_title' },
      { key: 'editors', label: 'field.editors' },
      { key: 'page_range', label: 'field.page_range', placeholder: '45–78' },
      { key: 'publication', column: 'publication', label: 'field.publisher' },
    ],
  },
  {
    id: 'journal_article',
    icon: 'flask',
    progress: 'percent',
    publishedLabel: 'field.year',
    summaryTemplate: 'study',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.journal' },
      { key: 'volume', label: 'field.volume' },
      { key: 'issue', label: 'field.issue' },
      { key: 'pages', label: 'field.page_range', placeholder: '112–130' },
      { key: 'doi', column: 'doi', label: 'field.doi', placeholder: '10.xxxx/…' },
    ],
  },
  {
    id: 'newspaper_article',
    icon: 'newspaper',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.newspaper' },
      { key: 'section', label: 'field.section', placeholder: '' },
    ],
  },
  {
    id: 'magazine_article',
    icon: 'magazine',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.magazine' },
      { key: 'issue', label: 'field.issue' },
    ],
  },
  {
    id: 'web_article',
    icon: 'link',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.website' },
      { key: 'accessed_at', label: 'field.accessed_at', input: 'date' },
    ],
  },
  {
    id: 'essay',
    icon: 'feather',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'article',
    fields: [{ key: 'publication', column: 'publication', label: 'field.medium' }],
  },
  {
    id: 'religious_text',
    icon: 'sparkle',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'religious',
    fields: [
      { key: 'publication', column: 'publication', label: 'field.work', placeholder: 'Qur’an, Bukhari, Bible …' },
      { key: 'chapter', label: 'field.chapter' },
      { key: 'verse', label: 'field.verse' },
      { key: 'translation', label: 'field.translation' },
    ],
  },
  {
    id: 'other',
    icon: 'file',
    progress: 'binary',
    publishedLabel: 'field.date',
    summaryTemplate: 'free',
    fields: [{ key: 'publication', column: 'publication', label: 'field.origin' }],
  },
];

export const typeConfig = (t: SourceType): SourceTypeConfig =>
  SOURCE_TYPES.find((s) => s.id === t) ?? SOURCE_TYPES[SOURCE_TYPES.length - 1];

export const STATUSES: ReadingStatus[] = ['to_read', 'reading', 'paused', 'completed', 'abandoned'];

export const ENTRY_ICONS: Record<EntryKind, IconName> = {
  thought: 'bulb',
  quote: 'quote',
  question: 'question',
  insight: 'eye',
  interpretation: 'compass',
};
/** Only two kinds are offered when writing – older kinds still display correctly. */
export const NOTE_KINDS: EntryKind[] = ['thought', 'quote'];

export const SUMMARY_TEMPLATES: Record<string, string[]> = {
  book: ['chapters', 'core', 'insights', 'ideas', 'interpretation', 'application', 'takeaway', 'rating'],
  study: ['question', 'method', 'results', 'limits', 'meaning'],
  article: ['about', 'main', 'arguments', 'missing', 'opinion'],
  religious: ['core', 'context', 'reflection', 'practice'],
  free: ['text'],
};

export const DEFAULT_CATEGORIES = [
  'Psychology',
  'Philosophy',
  'Education',
  'Personal Development',
  'Religion & Spirituality',
  'History',
  'Science',
  'Politics & Society',
  'Literature',
  'Fiction',
  'Biography',
  'Other',
];

export const typeLabel = (t: T, id: SourceType) => t(`type.${id}`);
export const typeShort = (t: T, id: SourceType) => t(`typeShort.${id}`);
export const statusLabel = (t: T, s: ReadingStatus) => t(`status.${s}`);
export const kindLabel = (t: T, k: EntryKind) => t(`kind.${k}`);
export const catLabel = (t: T, name: string) => (hasKey(`cat.${name}`) ? t(`cat.${name}`) : name);
export const sectionLabel = (t: T, template: string, sec: { key: string; label: string }) =>
  hasKey(`sec.${template}.${sec.key}`) ? t(`sec.${template}.${sec.key}`) : sec.label;
export const newSections = (template: string) => (SUMMARY_TEMPLATES[template] ?? ['text']).map((key) => ({ key, label: key, text: '' }));
