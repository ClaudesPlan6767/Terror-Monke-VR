# Terror Monk VR

A GitHub Pages-ready WebXR monke survival game.

## Publish on GitHub Pages
1. Extract this ZIP.
2. Upload **index.html**, **game.js**, **style.css**, and **README.md** to the root of your existing repository.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Wait for the Pages deployment to finish, then open the Pages URL in Meta Quest Browser.
6. Press **ENTER THE COMPOUND**, then **Enter VR**.

No build step is needed. The game imports Three.js from jsDelivr, so an internet connection is required.

## Game
- 19 roaming NPC monkes and one monster.
- Large enclosed compound with courtyard, maze, towers, bridges, platforms, tunnels, crates, and trees.
- Quest WebXR arm-swing movement: move your controllers down/back to propel yourself.
- Desktop fallback: WASD to move, mouse to look, click to lock mouse, Space to hop.
- In VR, point/press trigger near an NPC to tag it.
- Cheat panel: super speed, become the monster, tag pulse, reset round.

## Notes
This is a playable starter build. NPC movement and collision are lightweight game AI, not online multiplayer. All gameplay runs locally in the browser. GitHub Pages must be served over HTTPS for WebXR.
