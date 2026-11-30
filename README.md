# Block Town Studio: Free Starter

Make blocky 3D "In this town..." Shorts with code and Claude.

This is the free starter. It has the town engine and one small episode.
The engine builds the characters, the town, the bright look, the cameras and the pop captions.
Everything is code. No 3D models, images or sound files to download.

<img src="docs/starter.jpg" width="270" alt="A frame from the Starter episode: a blocky hero walking down a pastel town street">

## Quick start

You need [Node.js](https://nodejs.org) 18 or newer.

1. **Install**
   ```
   npm install
   ```
2. **Preview** in the Remotion Studio (opens in your browser):
   ```
   npx remotion studio
   ```
3. **Render** the Starter to `out/starter.mp4`:
   ```
   npx remotion render Starter out/starter.mp4 --gl=angle
   ```

Quick check without a full render: `npm run still` writes one frame to `out/starter.png`.

## What is inside

| Path | What it is |
|---|---|
| `src/styles/town/` | The town engine: characters, poses, town sets, look, camera moves, captions |
| `src/episodes/starter/` | The Starter episode: 2 shots, about 5 seconds. Copy it to start your own |
| `src/Root.tsx` | Registers the episodes (compositions) |
| `tools/audio/soundlib.py` | A taste of the sound library: 10 synthesized sounds and music helpers |
| `episodes/starter/sound.py` | The Starter's sound script (optional, needs Python with numpy and scipy) |
| `CLAUDE.md` | Instructions Claude Code reads in this folder |

## Work with Claude

Open this folder in Claude Code and ask for changes in plain words.
For example: "Add a third shot where the hero waves back."
Claude reads `CLAUDE.md` and knows the engine rules.

## Want the full kit?

The full Block Town Studio kit adds the course (10 lessons), the narration and word-timing tools,
captions and subtitles, the full sound library (112 sounds), finishing and QA tools, and templates.

Coming soon. Watch the repo (top right: Watch) to hear when it is live.

## License

The starter's own code is MIT. See [LICENSE](LICENSE).
Remotion is **not** MIT. It is free for individuals and small teams.
Larger companies need a Remotion company license: https://remotion.dev/license
See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
