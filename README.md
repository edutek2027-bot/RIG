# RIG – Read · Inspire · Grow

A personal reading, reflection and knowledge space for **everything** you read – books, studies, newspaper and online articles, essays, religious texts and more. The central unit is the **source**; a book is just one source type.

> Read with purpose. Grow at your own pace. · No pressure. Just curiosity, reflection and growth.

## Use it on iOS and Android

RIG is an installable web app (PWA). Open the link in a browser, then:

- **iPhone / iPad (Safari):** Share → *Add to Home Screen*
- **Android (Chrome):** ⋮ menu → *Install app* / *Add to Home screen*

It then opens full-screen like a native app and the app shell works offline.

Live link (after GitHub Pages is enabled): https://edutek2027-bot.github.io/RIG/

## Features (Phase 1 + parts of Phase 2)

- **My RIG (Dashboard):** currently reading, reading list, recent thoughts, recent summaries, “From your archive”, quick capture
- **My Library:** 9 source types with type-specific fields, gallery & list view, filters (type, status, category, tag, medium), search, sorting, APA reference with copy button, page/percent progress
- **Quick capture:** paste a URL (Open Graph metadata), a DOI (Crossref) or an ISBN (Open Library) – only the reference is stored, never the full text
- **My Thoughts:** thought, quote, question, insight, interpretation – linked to none, one or several sources; location (“Stelle”), favourites, tags, filters
- **My Summaries:** templates per source type (book, study, article, religious text, free), all sections optional, custom sections, autosave, your notes shown alongside
- **My Collections:** topic collections of sources and entries plus a synthesis note
- **My Growth:** purely informative statistics – no points, streaks or rankings
- **Settings:** light/dark/system theme, editable categories, export (Markdown journal, PDF via print, CSV, JSON backup), import, delete all data / account

## Data & sync

By default RIG stores data **locally on the device** (private, no account needed). To enable accounts and sync between devices with Supabase:

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor (tables + Row Level Security + account deletion function).
2. In the GitHub repository settings → *Secrets and variables → Actions*, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In Supabase → *Authentication → URL configuration*, add the site URL (e.g. `https://edutek2027-bot.github.io/RIG/`).

After the next deploy RIG asks for sign-in (e-mail/password or magic link). Local data can be uploaded to the account from Settings.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

Copy `.env.example` to `.env.local` to test with Supabase locally.

Stack: React 18, TypeScript, Vite, Tailwind CSS, Supabase (optional), HashRouter for static hosting on GitHub Pages.

## Roadmap

- **Phase 2 (rest):** BibTeX/RIS export
- **Phase 3:** AI-assisted summaries from your own notes (drafts only, no invented content), linking related thoughts, knowledge map, share-to-RIG from the phone, journal export
