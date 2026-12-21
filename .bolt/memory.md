# Project memory

## Product intent & audience

- "3d-studio": an interactive browser-based 3D scene editor built with Three.js (Vite + vanilla TypeScript template).
- Users can add primitives (cube/sphere/plane), import 3D files, export to OBJ/FBX/GLB, and render a preview image.
- Transform tools: click-to-select objects in viewport or Scene list; move/rotate/scale via 3D gizmo or typed X/Y/Z values; delete selected object.
- Cloud saving via Supabase: single shared studio, no sign-in; scenes stored under a project name and auto-load on reopen, enabling cross-device persistence.
- Audience: solo users editing 3D scenes casually; friction-free (no auth) is intentional.

## Brand personality & voice

- Tool-like, capable, encouraging UI copy; promises made in the UI (e.g., feature placeholders) are expected to be fulfilled rather than left as "coming soon."

## Visual design & UX direction

- App layout: 3D viewport as the main canvas, with side/top panels for object creation, import/export, rendering, and a right-hand transform panel with numeric X/Y/Z fields.
- Scene list panel mirrors viewport contents; selection is synchronized between list and viewport.
- Toolbar-style header including a Save Project button; transform panel includes a Delete button.
- Interactions: drag-and-drop gizmo manipulation plus precise numeric input; click-to-select in viewport.

## Decisions, constraints & rationale

- Stack: Vite + vanilla TypeScript; Three.js for rendering/transforms.
- File layout: entry is `/src/main.ts`; source files must live under `src/`.
- Supabase used for cloud save; connection settings read via Vite env vars (`.env` required; store secrets in env, never in code).
- Cloud save captures studio-created objects' shape, position, rotation, scale, color; imported-file scenes save but reload as placeholders — full geometry requires exporting to GLB/OBJ. Known limitation, accepted for now.
- TransformControls in this Three.js version attach via a helper object pattern rather than direct scene add.
- Build verified with typecheck + production build before completion.

## Open questions & assumptions

- No user authentication — assume shared/anonymous cloud storage is acceptable.
- Assumed `.env` variables are available in the environment; confirm Supabase connection settings are provisioned for deployment.
- Unresolved: whether full imported-geometry persistence should be supported later (e.g., storing geometry blobs) or if export workflow suffices.
- Possible future: multi-scene support, undo/redo, additional primitives/materials.