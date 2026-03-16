# Google Keep Clone

A lightweight Google Keep clone built with vanilla HTML, CSS, and JavaScript. No frameworks, no database — just your browser.

## Features

- **Create, edit & delete notes** with a title and body
- **Pin notes** to keep them at the top
- **Archive & Trash** — notes are soft-deleted before permanent removal
- **7 color labels** — tag notes visually (yellow, green, blue, pink, purple, orange, teal)
- **Search** — filters notes in real-time by title or body
- **Sidebar filters** — browse All, Pinned, Archived, or Trash; filter by color
- **Grid & List views** — toggle between masonry grid and single-column layout
- **Persistent storage** — all notes are saved to `localStorage`; no backend required
- **Fully responsive** — works on desktop, tablet, and mobile

## Usage

Just open `index.html` in any modern browser. No install, no build step.

```
open index.html
```

## Storage

Notes are stored in `localStorage` under the key `notekeep_notes_v1`. They persist across page refreshes and browser restarts, and are scoped to the origin (no data leaves your device).

## Keyboard Shortcuts

| Key   | Action                                  |
| ----- | --------------------------------------- |
| `Esc` | Close compose / save & close edit modal |

## Browser Support

Any modern browser with `localStorage` support — Chrome, Firefox, Safari, Edge.
