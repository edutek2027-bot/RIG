import type { EntryKind, ReadingStatus, SourceType } from './types';
import type { IconName } from './components/Icon';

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
  label: string;
  short: string;
  icon: IconName;
  progress: ProgressMode;
  publicationLabel?: string; // label used for the generic "publication" column in lists/citations
  publishedLabel: string;
  fields: TypeField[];
  summaryTemplate: string;
}

export const SOURCE_TYPES: SourceTypeConfig[] = [
  {
    id: 'book',
    label: 'Book',
    short: 'Book',
    icon: 'book',
    progress: 'pages',
    publicationLabel: 'Publisher',
    publishedLabel: 'Year',
    summaryTemplate: 'book',
    fields: [
      { key: 'publication', column: 'publication', label: 'Publisher' },
      { key: 'isbn', column: 'isbn', label: 'ISBN' },
      { key: 'total_pages', column: 'total_pages', label: 'Pages', input: 'number' },
      { key: 'edition', label: 'Edition', placeholder: 'e.g. 3rd' },
    ],
  },
  {
    id: 'chapter',
    label: 'Book chapter / contribution',
    short: 'Chapter',
    icon: 'bookmark',
    progress: 'binary',
    publicationLabel: 'Publisher',
    publishedLabel: 'Year',
    summaryTemplate: 'book',
    fields: [
      { key: 'book_title', label: 'Book title' },
      { key: 'editors', label: 'Editor(s)' },
      { key: 'page_range', label: 'Page range', placeholder: 'e.g. 45–78' },
      { key: 'publication', column: 'publication', label: 'Publisher' },
    ],
  },
  {
    id: 'journal_article',
    label: 'Journal article / study',
    short: 'Study',
    icon: 'flask',
    progress: 'percent',
    publicationLabel: 'Journal',
    publishedLabel: 'Year',
    summaryTemplate: 'study',
    fields: [
      { key: 'publication', column: 'publication', label: 'Journal' },
      { key: 'volume', label: 'Volume' },
      { key: 'issue', label: 'Issue' },
      { key: 'pages', label: 'Pages', placeholder: 'e.g. 112–130' },
      { key: 'doi', column: 'doi', label: 'DOI', placeholder: '10.xxxx/…' },
    ],
  },
  {
    id: 'newspaper_article',
    label: 'Newspaper article',
    short: 'Newspaper',
    icon: 'newspaper',
    progress: 'binary',
    publicationLabel: 'Newspaper',
    publishedLabel: 'Date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'Newspaper' },
      { key: 'section', label: 'Section', placeholder: 'e.g. Science, Politics' },
    ],
  },
  {
    id: 'magazine_article',
    label: 'Magazine article',
    short: 'Magazine',
    icon: 'magazine',
    progress: 'binary',
    publicationLabel: 'Magazine',
    publishedLabel: 'Date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'Magazine' },
      { key: 'issue', label: 'Issue' },
    ],
  },
  {
    id: 'web_article',
    label: 'Online article / blog post',
    short: 'Online',
    icon: 'link',
    progress: 'binary',
    publicationLabel: 'Website',
    publishedLabel: 'Date',
    summaryTemplate: 'article',
    fields: [
      { key: 'publication', column: 'publication', label: 'Website' },
      { key: 'accessed_at', label: 'Accessed on', input: 'date' },
    ],
  },
  {
    id: 'essay',
    label: 'Essay / commentary',
    short: 'Essay',
    icon: 'feather',
    progress: 'binary',
    publicationLabel: 'Medium',
    publishedLabel: 'Date',
    summaryTemplate: 'article',
    fields: [{ key: 'publication', column: 'publication', label: 'Medium' }],
  },
  {
    id: 'religious_text',
    label: 'Religious text',
    short: 'Religious',
    icon: 'sparkle',
    progress: 'binary',
    publicationLabel: 'Work',
    publishedLabel: 'Date',
    summaryTemplate: 'religious',
    fields: [
      { key: 'publication', column: 'publication', label: 'Work', placeholder: 'e.g. Qur’an, Sahih al-Bukhari, Bible' },
      { key: 'chapter', label: 'Surah / chapter' },
      { key: 'verse', label: 'Verse / section' },
      { key: 'translation', label: 'Translation' },
    ],
  },
  {
    id: 'other',
    label: 'Other (poem, speech, report …)',
    short: 'Other',
    icon: 'file',
    progress: 'binary',
    publicationLabel: 'Origin',
    publishedLabel: 'Date',
    summaryTemplate: 'free',
    fields: [{ key: 'publication', column: 'publication', label: 'Origin' }],
  },
];

export const typeConfig = (t: SourceType): SourceTypeConfig =>
  SOURCE_TYPES.find((s) => s.id === t) ?? SOURCE_TYPES[SOURCE_TYPES.length - 1];

export const STATUSES: { id: ReadingStatus; label: string }[] = [
  { id: 'to_read', label: 'To Read' },
  { id: 'reading', label: 'Currently Reading' },
  { id: 'paused', label: 'Paused' },
  { id: 'completed', label: 'Completed' },
  { id: 'abandoned', label: 'Abandoned' },
];

export const statusLabel = (s: ReadingStatus) => STATUSES.find((x) => x.id === s)?.label ?? s;

export const ENTRY_KINDS: { id: EntryKind; label: string; icon: IconName }[] = [
  { id: 'thought', label: 'Thought', icon: 'bulb' },
  { id: 'quote', label: 'Quote', icon: 'quote' },
  { id: 'question', label: 'Question', icon: 'question' },
  { id: 'insight', label: 'Insight', icon: 'eye' },
  { id: 'interpretation', label: 'Interpretation', icon: 'compass' },
];

export const entryKind = (k: EntryKind) => ENTRY_KINDS.find((x) => x.id === k) ?? ENTRY_KINDS[0];

export const SUMMARY_TEMPLATES: Record<string, { label: string; sections: { key: string; label: string }[] }> = {
  book: {
    label: 'Book',
    sections: [
      { key: 'chapters', label: 'Chapter summaries' },
      { key: 'core', label: 'Core message' },
      { key: 'insights', label: 'Key insights' },
      { key: 'ideas', label: 'Interesting thoughts' },
      { key: 'interpretation', label: 'Personal interpretation' },
      { key: 'application', label: 'Application in daily life' },
      { key: 'takeaway', label: 'What do I take away?' },
      { key: 'rating', label: 'Assessment' },
    ],
  },
  study: {
    label: 'Journal article / study',
    sections: [
      { key: 'question', label: 'Research question' },
      { key: 'method', label: 'Method' },
      { key: 'results', label: 'Key results' },
      { key: 'limits', label: 'Limitations' },
      { key: 'meaning', label: 'Meaning for me' },
    ],
  },
  article: {
    label: 'Newspaper / online article',
    sections: [
      { key: 'about', label: 'What is it about?' },
      { key: 'main', label: 'Main statement' },
      { key: 'arguments', label: 'Arguments and evidence' },
      { key: 'missing', label: 'Whose perspective is missing?' },
      { key: 'opinion', label: 'My opinion' },
    ],
  },
  religious: {
    label: 'Religious text',
    sections: [
      { key: 'core', label: 'Core message' },
      { key: 'context', label: 'Context' },
      { key: 'reflection', label: 'Personal reflection' },
      { key: 'practice', label: 'Practice in daily life' },
    ],
  },
  free: {
    label: 'Free',
    sections: [{ key: 'text', label: 'Summary' }],
  },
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
