# Block Town Studio Free Starter: instructions for Claude

This folder makes 3D animated story Shorts with Remotion + three.js in a blocky pastel town.
It holds the town engine (`src/styles/town/`) and one 2-shot episode (`src/episodes/starter/`).

## Commands
- Preview: `npx remotion studio`
- Type-check after every edit: `npm run tsc`
- Check a frame: `npx remotion still Starter out/check.png --frame=60 --gl=angle`
- Full render: `npx remotion render Starter out/starter.mp4 --gl=angle`
- Optional sound: `python episodes/starter/sound.py` (needs numpy and scipy)

## Engine rules
- Shots start on narration words (`at()` / `w()` in the episode file). The word list lives in `<name>Words.ts`.
  Anchor a repeated word after a unique earlier one. If the ORDER check throws, fix it at once: it breaks the whole bundle.
- A frame depends only on its frame number: build in `useMemo`, reset with `restAll`, pose every joint every frame, no unseeded randomness.
- Stage first, then set the camera, then aim anything that faces the camera. Use `camCurve` on every move. No dead holds over ~10 frames.
- 9:16 is narrow: visible width is about 2 x distance x tan(fov/2) x 9/16. Stack subjects in depth. Hide crowd members between the camera and the subject.
- Faces are front decals: play acting beats to three-quarter front.
- Props in hands are placed from `handWorld`. Night and interior sets need a fill light that follows the camera.
- Reusable props go in `src/styles/town/`. Episode-only props go in `src/episodes/<name>/<Name>Kit.tsx`.
- New episodes: copy `src/episodes/starter/`, rename, and register the composition in `src/Root.tsx`. Composition ids may not contain "_".

## Honesty rules
- You can't watch video at full speed or listen to audio. Say so, and ask the user to review motion and sound.
- Render stills to check framing before a full render. Never claim a check you didn't do.
- New versions get new filenames (v2, v3...). Never overwrite a render the user has reviewed.
- Never upload, post or publish anything.

The full Block Town Studio kit (10-lesson course, narration, word timing, captions, 112 sounds, finish and QA tools) is available at https://blocktownstudio.gumroad.com/l/rrtusw.
