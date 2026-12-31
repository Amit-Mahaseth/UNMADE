# UNMADE — A machine for unfinished ideas

A small generative-art experience built with **HTML Canvas and vanilla JavaScript**.

No CSS file, no framework, no animation library. The visual system is drawn on Canvas and animated with `requestAnimationFrame`.

## Run it

1. Open this folder in VS Code.
2. Start a local server (VS Code Live Server works).
3. Open `index.html`.

## Controls

- **Move pointer:** subtly attracts nearby fragments.
- **Click:** disturb the system and change the central word.
- **Space:** cycle the machine's behaviour.
- **N:** change the word.
- **R:** rebuild the fragment field.
- **P:** pause / resume.
- Use the interface to select behaviour, palette, word, and system energy.
- Save the current canvas as a PNG or enter fullscreen from the dock.

## Structure

- `src/main.js` — app entry point and event wiring.
- `src/machine.js` — animation loop, rendering and interactions.
- `src/geometry.js` — small reusable geometry helpers.
- `src/palette.js` — visual constants and word collection.

## Code approach

The code is split by responsibility, uses named functions and a small `Machine` class, and avoids unnecessary dependencies. It is intentionally readable and easy to extend.
