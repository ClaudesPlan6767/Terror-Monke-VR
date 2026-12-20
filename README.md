# Terror Monke VR — floor calibration revision

Upload the four files in this ZIP to the ROOT of your GitHub Pages repository and replace the previous versions.

## What changed
- Requests WebXR `local-floor` reference space. When the headset/browser provides it, the floor is the zero-height reference, so the tracked hands naturally use the detected floor height instead of a guessed arm-length offset.
- Uses the actual tracked controller world positions for the hand contact check.
- Adds a virtual floor-contact zone for arm-swing propulsion. WebXR controller models do not automatically have physical collision with Three.js ground meshes; this build calculates contact in code.
- Resets the player to the compound spawn point if the monster catches them.
- Keeps simple three-finger monkey hands and a left-controller X cheat toggle (also X on a keyboard for desktop testing).

## Important testing note
This is a fresh prototype revision, not a verified Quest-tested physics engine. If the Quest browser does not provide `local-floor`, the browser may fall back to another reference space and the floor height may be wrong. The movement/contact threshold and force may need tuning from an actual headset test.
