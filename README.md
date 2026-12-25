# Dialogue Scripter — Selfie Social Society

Author NPC dialogue for Selfie Social Society.

## Run it
Open `index.html` in a browser — it's fully self-contained.

## Notes
- Game repo: `Kmberry1989/selsocsoc` (the game itself; this tool is separate)
- Dialogue exports feed the game's NPC conversation content

## Branch preview and export checks

Preview follows the actual game's explicit `next` destinations and choice
destinations. An empty destination ends the scene; choices take precedence over
the default next beat. Previous follows the visited path rather than row order.
Restart returns to the scene's first beat. Game conditions are not evaluated yet
and the game uses a 2.8-second delay for auto-advance; editor preview advances
manually for easier inspection.

Select the export-check status in the bottom bar for exact scene/beat errors
and nonblocking unreachable/no-ending warnings. Invalid imports that cannot be
edited safely (such as duplicate IDs) leave the current draft intact.

Run the deterministic branch checks with
`node tests/branch-logic.test.cjs`. A browser integration test is available via
`node tests/branch-preview.test.cjs` with Playwright installed and a working
Chromium executable (optionally set `CHROMIUM_PATH`).
