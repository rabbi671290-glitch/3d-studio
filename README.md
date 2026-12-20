# 3D Studio (Offline-first starter)

An early development starter for an iPhone-friendly, installable web app and desktop browser.

## Current starter features
- Three.js real-time WebGL viewport
- Add cube, sphere, and plane
- Orbit / zoom camera controls
- OBJ import and OBJ export
- FBX import (Three.js FBXLoader)
- Basic ASCII FBX mesh export (geometry-focused; not a full FBX SDK replacement)
- GLB export
- PNG render preview
- Local project metadata save
- PWA service-worker caching for offline launch after first successful load

## Run from iPhone
1. Open a GitHub repository in GitHub Codespaces.
2. Upload/extract this project into the workspace.
3. In the Codespaces terminal run `npm install`.
4. Run `npm run dev -- --host 0.0.0.0`.
5. Open the forwarded port URL in Safari.
6. Once loaded, use Safari Share → Add to Home Screen. Open once while online so app assets are cached.

## Build
`npm install && npm run build`

## Important limitations of this first milestone
- This is a starter prototype, not a Blender replacement.
- Path tracing selector is a placeholder; the current renderer is real-time WebGL.
- FBX import supports files understood by Three.js FBXLoader. Basic FBX export writes mesh geometry only; advanced materials, rigs, skinning, and animation export are not implemented.
- Project save currently stores scene object transforms in browser local storage, not full mesh geometry. Full project serialization is planned.
- Offline operation begins after dependencies/assets have been installed and the app has been opened successfully once online.
- iOS Safari/WebGL memory and GPU limits vary by device. Large scenes may not work well.
- The native iOS app packaging step can be added later with Capacitor; this starter runs as an installable PWA on iPhone and as a website.
