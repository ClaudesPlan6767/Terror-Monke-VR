# Terror Monk VR

A browser-based WebXR monkey-compound game for Meta Quest.

## Upload to GitHub Pages
1. Download and unzip this package.
2. Open your `Terror-Monke-VR` GitHub repository.
3. Upload **all four files** (`index.html`, `game.js`, `style.css`, `README.md`) to the repository's main/root page.
4. Commit the changes.
5. Open the GitHub Pages URL in Quest Browser and refresh.

## Controls
- **VR movement:** Buttonless arm-swing movement. On entering VR, the game calibrates each virtual hand so your comfortable low controller position maps to floor level. You can recalibrate from CHEATS → CALIBRATE ARMS. Then push your hands against the floor or walls to propel yourself. Build momentum with repeated pushes; push down to hop. For best calibration, hold both controllers low beside you when the game starts.
- **Grab:** Hold a controller grip/squeeze while near a monke.
- **Pull-apart gag:** Grab with both hands and pull them apart for a silly, non-graphic pop-apart effect. Monkes respawn.
- **Cheats:** X button on the left controller, or the CHEATS button on desktop.
- **Desktop:** WASD move, mouse look, click to lock pointer, E to grab/release, Q opens cheats.

The game uses Three.js from jsDelivr and requires internet access. WebXR requires HTTPS and a compatible headset/browser.

This is a fresh rebuild package. Test it on the headset after deployment; controller mappings can vary slightly by browser/Quest software version.
