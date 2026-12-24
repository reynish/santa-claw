# Santa Claw

[Play Santa Claw](https://reynish.github.io/santa-claw/)

Your first hold starts the 60-second clock. Hold the joystick or space bar to move back. Release when the ring reaches your row. Hold again to move right. The ring turns yellow when a toy is within reach. Release to drop the claw. Aim for the center of a prize to keep it from slipping. The last drop counts if you release it before zero.

Loading the page or choosing Play again drops 71 holiday toys—snowmen, reindeer, gingerbread buddies, penguins, bears, ornaments, wrapped gifts and golden sleigh bells—into a new arrangement on a snowy bed. With reduced motion enabled, the pile appears already settled. The sparkling gold star gift starts in the middle of the back row and scores five points; golden sleigh bells score three points, and other prizes earn one point each. During a round, the machine restocks in a batch when fewer than 85% of the toys remain.

Tap the trophy for your Nice List rank, best score and game history. Scores, toy counts, drop counts and start times are saved in this browser's local storage. Only completed games count toward your high score. Clearing site data removes the history.

The cabinet fills the browser window. On the LED back wall, Santa turns toward the claw in front of a moonlit North Pole sky with northern lights and a flying sleigh, then faces you to announce the result.

## Run locally

Use Node.js 22.12 or later and a WebGL 2 browser. Run `npm ci` and `npm run dev`. Audio starts with player input. Santa's three reactions were generated with Sound's Christmas Eve Santa voice. Web Audio plays them from a bundled MP3. Captions also work when muted.

`npm test` checks gameplay, the clock, score history and restocking. `npm run measure` simulates 100 aimed drops with timing errors to check difficulty. `npm run build` outputs the static game in `dist/`. GitHub Actions tests and publishes pushes to `main`.

The original project brief follows.

## Overview

- **Concept:** Web-based, physics-driven 3D arcade claw machine with a Christmas theme.

- **Tech Stack:** Three.js + 3D physics engine (e.g., Rapier or cannon-es) + Web Audio API.

## Art Style (Retro 3D-to-2D Pixel Art)

- **Camera:** Fixed-angle orthographic camera (angled slightly down to show depth).

- **Pixelation:** Render natively to a low-res target (e.g., 640×360) and upscale with nearest-neighbor filtering (`image-rendering: pixelated`) for crisp, shimmer-free square pixels.

- **Shading & Lighting:**

  - 3-band stepped toon/cel shading (lit, mid-tone, shadow)—no smooth gradients.

  - Cool purple/blue-tinted shadows instead of gray.

- **Geometry & Outlines:**

  - Simple, chunky low-poly 3D models (cabinet, claw, Christmas prizes like gifts, ornaments, plushies) with vibrant flat colors.

  - Crisp black 1px outlines around all 3D objects.

## Core Gameplay & Controls (Touch & Mouse)

- **On-Screen Joystick:**

  1. **First move (Hold):** Moves claw backward into the machine (Z-axis).

  2. **Second move (Hold):** Moves claw right across the machine (X-axis).

  3. **Release (Lift finger/mouse):** Automatically drops the claw, closes prongs, lifts, and returns to the prize chute.

- **Physics:** Simulated claw cable sway, hinged claw prongs, and rigid-body prizes that can slip or tumble.

## Cabinet Features & Audio

- **Background LED Santa:**

  - Pixel/LED matrix Santa display mounted on the back wall of the machine.

  - **Success:** Santa says “Ho ho ho, Merry Christmas!” for every win, including five-point prizes.

  - **Fail:** Santa alternates between “You must have been naughty this year.” and “Looks like it’s coal for you.”

- **Audio:**

  - Looping chiptune-style Christmas background music (procedural Web Audio synth or 8-bit tracks).

  - Retro arcade SFX for joystick movement, claw drop, grab, win, and fail.
