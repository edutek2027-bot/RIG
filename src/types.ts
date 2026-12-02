export type SourceType =
  | 'book'
  | 'chapter'
  | 'journal_article'
  | 'newspaper_article'
  | 'magazine_article'
  | 'web_article'
  | 'essay'
  | 'religious_text'
  | 'other';

export type ReadingStatus = 'to_read' | 'reading' | 'paused' | 'completed' | 'abandoned';

export type EntryKind = 'thought' | 'quote' | 'question' | 'insight' | 'interpretation';

export interface Source {
  id: string;
  type: SourceType;
  title: string;
  authors: string;
  publication: string; // newspaper / journal / website / publisher
  published_at: string; // free date string (YYYY, YYYY-MM-DD)
  url: string;
  doi: string;
  isbn: string;
  total_pages: number | null;
  current_page: number | null;
  progress_percent: number | null;
  status: ReadingStatus;
  category_id: string | null;
  cover_url: string;
  started_at: string;
  finished_at: string;
  rating: number | null; // 1..5
  details: Record<string, string>; // type-specific fields
  created_at: string;
  updated_at: string;
}

export interface Entry {
  id: string;
  kind: EntryKind;
  text: string;
  location: string; // "Stelle"
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface EntrySource {
  id: string;
  entry_id: string;
  source_id: string;
}

export interface Summary {
  id: string;
  source_id: string;
  template: string;
  title: string; // e.g. chapter name when scope = chapter
  scope: 'whole' | 'chapter';
  sections: { key: string; label: string; text: string }[];
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  synthesis_note: string;
  created_at: string;
  updated_at: string;
}

export interface CollectionItem {
  id: string;
  collection_id: string;
  source_id: string | null;
  entry_id: string | null;
}

export interface Category {
  id: string;
  name: string;
}

export interface Tag {
  id: string;
  name: string;
}

export interface Tagging {
  id: string;
  tag_id: string;
  source_id: string | null;
  entry_id: string | null;
}

export interface RigData {
  sources: Source[];
  entries: Entry[];
  entry_sources: EntrySource[];
  summaries: Summary[];
  collections: Collection[];
  collection_items: CollectionItem[];
  categories: Category[];
  tags: Tag[];
  taggings: Tagging[];
}
