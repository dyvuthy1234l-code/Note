<div align="center">

<br />

# MyDevWiki `v3.0`

### Local-First Engineering Knowledge OS

*Architecture RFCs, bidirectional `[[wikilinks]]`, a 60fps force-directed Knowledge Graph, Raycast-style `Ctrl+K` command palette, and an Aura-driven Markdown Studio — zero login wall, 100% offline-ready.*

<br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-Open_MyDevWiki-6366f1?style=for-the-badge&logo=githubpages&logoColor=white)](https://dyvuthy1234l-code.github.io/Note/)
[![React 19](https://img.shields.io/badge/React-19-0f172a?style=for-the-badge&logo=react&logoColor=38bdf8)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6-0f172a?style=for-the-badge&logo=vite&logoColor=a78bfa)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-0f172a?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8)](https://tailwindcss.com/)
[![Bilingual](https://img.shields.io/badge/Languages-EN_%7C_%E1%9E%81%E1%9F%92%E1%9E%98%E1%9F%82%E1%9E%9A-10b981?style=for-the-badge)](https://dyvuthy1234l-code.github.io/Note/#/guide)

<br />

<img src="./docs/screenshots/dashboard.png" alt="MyDevWiki v3 — Engineering Command Center & Live Knowledge Graph" width="100%" />

</div>

---

## Why MyDevWiki?

Most developer note apps force you to choose between **heavy cloud tools behind login walls** or **plain text editors with zero visual feedback**. **MyDevWiki** combines the speed of a local-first Markdown vault with the craft of modern engineering workspaces:

- **Zero Login Friction** — Opens straight into a live pre-seeded engineering workspace (with optional local vault profiles when you want isolation).
- **Real Graph Thinking** — Link any note with `[[wikilinks]]` and watch bidirectional backlinks and directional graph edges update in real time.
- **Effortless Writing + Aura Flow** — Write without memorizing Markdown via 1-click Code/Callout pickers, `/` slash blocks, `Auto Polish`, smart `#tag` & `[[link]]` recommendations, and a 60fps Aura Rank engine.
- **Built for English & Khmer (`EN | ខ្មែរ`)** — Full bilingual interactive user guide, side-by-side live Markdown cheat sheet, and `Kantumruy Pro` typography tuned for crisp Khmer readability.

---

## Visual Tour

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>Aura Markdown Studio</h4>
      <p>Split-pane synced preview, live <code>SPARK → FLOW → OVERDRIVE → ARCHITECT AURA</code> XP engine, 60fps rising particles, 1-click Code/Callout pickers, smart tags, and <code>Auto Polish</code>.</p>
      <img src="./docs/screenshots/aura-studio.png" alt="Aura Markdown Studio" width="100%" />
    </td>
    <td width="50%" valign="top">
      <h4>Studio Document Reader</h4>
      <p>Sticky scroll-tracked <strong>On This Page</strong> TOC, reading progress hairline, automatic <strong>Backlinks</strong>, copyable syntax-highlighted code blocks, GitHub callouts, live persistent checklists, and revision snapshots.</p>
      <img src="./docs/screenshots/reader.png" alt="Studio Document Reader" width="100%" />
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h4>Interactive Bilingual User Guide (<code>EN</code> / <code>ខ្មែរ</code>)</h4>
      <p>Built-in 4-step walkthrough modal (<code>? Guide</code>) plus a complete interactive handbook with live side-by-side Markdown previews, Aura tier breakdown, and shortcut reference in both English and Khmer.</p>
      <img src="./docs/screenshots/guide-kh.png" alt="Bilingual User Guide in Khmer and English" width="100%" />
    </td>
  </tr>
</table>

---

## Core Engineering Features

| Module | What It Does |
| :--- | :--- |
| **Interactive Knowledge Graph** | Custom 60fps HTML5 Canvas force-directed physics engine with node dragging, hover neighborhood spotlight, pan/zoom, directional `[[wikilink]]` arrows, Domain/Tag cluster filters, and a live Document Inspector. |
| **Bidirectional `[[Wikilinks]]`** | Pure AST/regex parser (`src/utils/wikilinks.js`) that ignores fenced code blocks, resolves clickable glowing chips, tracks incoming Backlinks automatically, and lets you create missing linked notes in 1 click. |
| **Aura Markdown Studio** | Synchronized split-pane editor, Zen focus mode, `/` slash commands, `[[` live wikilink autocomplete, floating text-selection toolbar, `Enter` auto-list continuation, `Tab` indent, `✨ Auto Polish`, and toggleable 60fps `StudioAuraCanvas`. |
| **Raycast-Style Command Palette** | Weighted tiered fuzzy search (`Ctrl+K`) ranking Title, `#Tags`, Domains, and matched body snippets with full `↑ ↓ Enter Esc` keyboard navigation and instant workspace commands. |
| **Command Center Telemetry** | 12-week GitHub-style activity heatmap, domain coverage bars, mastery rate, writing streak, pinned docs, and a spaced-repetition **Needs Review** queue. |
| **Local-First Persistence & Snapshots** | Versioned `localStorage` vault with automatic revision history snapshots (1-click restore), auto-saved drafts, legacy key migration, and full JSON export/import backups. |

---

## Architecture Overview

```mermaid
flowchart LR
  UI["AppLayout · CommandPalette · Pages"] --> CTX["NotesContext & AuthContext"]
  CTX --> STORE["storage.js (Local-First Vault + Revisions)"]
  CTX --> GRAPH["wikilinks.js (Graph · Backlinks · TOC · Search)"]
  UI --> CANVAS["KnowledgeGraphCanvas (60fps Force Physics)"]
  UI --> STUDIO["NoteForm + StudioAuraCanvas + studioAssist.js"]
  UI --> MD["MarkdownPreview (GFM · Highlight.js · Callouts · Wikilinks)"]
```

### Key Directories

```text
src/
├── components/
│   ├── CommandPalette.jsx       # Ctrl+K tiered fuzzy search & commands
│   ├── KnowledgeGraphCanvas.jsx # 60fps HTML5 Canvas force-directed graph
│   ├── MarkdownPreview.jsx      # GFM, Highlight.js, callouts, [[wikilinks]], live checklists
│   ├── NoteForm.jsx             # Aura Markdown Studio (split-sync, slash menu, auto-polish)
│   ├── StudioAuraCanvas.jsx     # Lightweight 60fps rising aura particles
│   ├── GuideModal.jsx           # 4-step interactive EN/KH walkthrough modal
│   ├── ConfirmModal.jsx         # Accessible glass confirmation dialogs
│   └── Sidebar.jsx              # Collapsible workspace & domain navigation
├── pages/
│   ├── Dashboard.jsx            # Command Center, mini-graph, 12-week heatmap
│   ├── KnowledgeGraph.jsx       # Full-screen graph explorer & inspector
│   ├── Notes.jsx                # Grid/List library with filters, tags & sorting
│   ├── NoteDetail.jsx           # Reader with sticky TOC, backlinks & revision drawer
│   ├── AddNote.jsx              # Studio route (new doc, templates & edit)
│   ├── UserGuide.jsx            # Full bilingual EN / ខ្មែរ interactive handbook
│   └── Settings.jsx             # Theme, defaults, JSON backup/import & demo restore
├── utils/
│   ├── wikilinks.js             # Pure graph, TOC, backlinks, checklist & search engine
│   ├── studioAssist.js          # Aura XP scoring, smart tag/link recommender, auto-formatter
│   └── storage.js               # Versioned local vault, snapshots, drafts & activity log
└── data/
    ├── i18n.js                  # English & Khmer UI + handbook translations
    ├── sampleNotes.js           # 8 interconnected Staff-level engineering seed docs
    ├── subjects.js              # Engineering domain taxonomy & icons
    └── templates.js             # RFC, Postmortem, Algorithm & API Spec templates
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` | Open Command Palette (search docs, `#tags`, commands) |
| `Ctrl + N` | Open Aura Markdown Studio (new doc) |
| `Ctrl + G` | Jump to Interactive Knowledge Graph |
| `Ctrl + D` | Return to Command Center |
| `Ctrl + S` | Publish / Save revision inside editor |
| `/` or `[[` | Trigger Slash Commands or live `[[Wikilink]]` autocomplete |
| `Tab` / `Enter` | Indent 2 spaces / auto-continue bullets & checklists |

---

## Getting Started

```bash
# 1. Clone repository
git clone https://github.com/dyvuthy1234l-code/Note.git
cd Note

# 2. Install dependencies
npm install

# 3. Start local dev server
npm run dev

# 4. Lint & build for production
npm run lint
npm run build

# 5. Deploy to GitHub Pages
npm run deploy
```

---

## Author

**DY VUTHY** — Information Technology (Year 3), Royal University of Phnom Penh (RUPP)

- GitHub: [@dyvuthy1234l-code](https://github.com/dyvuthy1234l-code)
- Email: [dyvuthy1234l@gmail.com](mailto:dyvuthy1234l@gmail.com)
- Live App: [dyvuthy1234l-code.github.io/Note](https://dyvuthy1234l-code.github.io/Note/)
