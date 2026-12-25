# The Long Way Home

A tiny interactive travel postcard about a pelican who takes the scenic route. The pelican, bicycle, floating harbor, boardwalk, lighthouse, airborne mail, and atmosphere are assembled from procedural Three.js geometry; there are no downloaded scene assets. The hand-built drivetrain includes front and rear sprockets, a chain, and synchronized pedal and wheel motion.

## Scene craft

- A custom sky shader, layered haze, a moving water mesh, and scattered light-reflection shards.
- Four shifting light palettes with matching browser theme colors, including the cool Moonpost night scene with its own 3D crescent moon.
- A hand-built pelican and bicycle, with synchronized pedal and wheel motion and a modeled drivetrain.
- Floating islands, a looping boardwalk, a lighthouse sweep, clouds, birds, a kite, and a flying letter on a 13-beacon route with a smooth lit trail and a gently pulsing next marker.
- Instanced deck planks and wheel spokes keep repeated geometry compact while the world moves.

## Previews

![Honey Hour: the pelican postal pilot crossing the floating boardwalk](./preview.png)

![Moonpost: the pelican and flying letter beneath a cool blue night sky](./moonpost-preview.png)

## Run it

The page uses ES modules, so serve this folder over HTTP instead of opening the HTML file directly:

    cd Qwen35-9B-Ternary20
    python3 -m http.server 4173

Then visit http://localhost:4173.

Three.js 0.188.0 and its OrbitControls addon load from jsDelivr. Google Fonts are an optional visual enhancement. An internet connection is needed for Three.js.

## Controls

- Drag to orbit; scroll to zoom.
- Focus the 3D scene and use the arrow keys to orbit or Page Up/Page Down to zoom.
- Use the ride button to pause or resume.
- Adjust the speed slider to set the pedal cadence and boardwalk drift.
- Change the tide to shift the scene between Honey Hour, Rose Dusk, Blue Hour, and Moonpost, or press M with the scene focused.
- Save the current 3D view as a PNG named for its light palette.
- Use the Full Screen control, or focus the 3D scene and press F; press F again or Escape to leave.
- Toggle a slow camera drift with the Drift View control or the T key; manual camera controls stop the drift.
- Follow the airborne letter from Outer Harbor through Open Water, Cloud Bank, Lighthouse Reach, and the Home Stretch; the delivery card tracks each leg.
- Click the flying letter or its postmark to read a note from the postal pilot.
- Click an open patch of water to send out a ripple.
- With the 3D scene focused, press R to send a ripple toward open water in the lower-left of the view.
- Press Space to pause or resume.
- Press 0 to reset the camera after looking around.
- Use Reset View to return to the authored angle and stop camera drift.

## Accessibility and fallbacks

- The scene canvas has an accessible name, shortcut instructions, and a busy state that clears after the first rendered frame or an initialization failure.
- Scene tools are grouped and linked to the canvas; T, 0, and Space shortcuts are exposed on their matching controls and work with those controls focused.
- The ride-pace slider keeps a 32px desktop hit area and a 38px mobile target, with a 16px visible thumb.
- The scene responds when reduced-motion or increased-contrast preferences change and suspends its animation loop in hidden tabs.
- Increased contrast strengthens secondary copy, controls, and the delivery card while preserving the scene artwork.
- The courier note uses a native dialog, restores focus on close, and keeps its text and close button visible in forced-colors mode.
- If WebGL or the Three.js connection is unavailable, the page displays a status message, hides the scene controls, and removes the canvas from keyboard focus. A restored WebGL context brings the scene and its controls back.

The camera starts in an authored composition, with a wider separate framing on narrow screens. The scene uses a repeatable procedural seed, so its composition stays consistent between visits. The interaction is deliberately light: this is a postcard to explore, not a dashboard.
