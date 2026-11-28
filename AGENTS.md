# RuangPas — Project Guidelines

## Stack & Commands
- **Stack:** Next.js 16 (App Router), React 19 (`<ViewTransition>`), TypeScript 5, Tailwind CSS v4, Three.js, `@react-three/fiber`, `@react-three/drei`, `lucide-react`.
- **Commands** (run from repository root):
  - `npm run lint`
  - `npm run build`

## Core Rules
- Read `PRODUCT.md` and `DESIGN.md` before changing layout, colors, or 3D interactions.
- Mobile-first (`360px–430px` primary target): keep the 3D/photo stage visible at all times alongside the bottom tabbed dock; touch targets ≥40–44px; never cause horizontal overflow.
- All user-facing copy must be clear, natural Indonesian ("Foto Kamar", "Denah 3D", "Ukuran Keramik", "Cek Bukaan Pintu").

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
