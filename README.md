# Terror Monk VR — v2 fixes

Upload `index.html`, `game.js`, and `style.css` to the root of your GitHub Pages repository, replacing the existing files.

## Fixes
- Keeps the XR player rig at floor level so headset tracking supplies the real head height.
- Adds visible arms and hands attached to the VR controllers.
- Keeps NPC monkes grounded during movement.
- Fixes monster catching by checking horizontal distance instead of 3D distance.
- Fixes monster-mode NPC tagging to use horizontal distance.

## Publish
Commit the three files to `main`. GitHub Pages should redeploy automatically. Reload the game on Quest Browser after deployment finishes.

## Controls
- VR: move using controller arm swings; use the trigger near a monke to tag.
- Desktop: WASD + mouse; click to lock pointer; Space to hop.
- CHEATS: super speed, become monster, tag pulse, reset.
