# Echoes of Tomorrow • Rivals

Open Play.html in a desktop browser with WebGL 2. No installation is needed to play. The game uses a keyboard and mouse.

## Choose your runner

Use the arrows next to the name on the title screen. View Runner shows a close-up. Kai, Mira and Rhea have the same speed, jump height and shields. Your selection is saved locally when browser storage is available. The light on your back turns red while recording and green during playback.

## Echo Battle

You have six shields. Clear five waves of 25 drones in total. Move with WASD and sprint with Shift. Hold J for automatic targeting and fire. Dodge incoming red bolts or jump over them. You recover one shield between waves. Record a sideways sprint with R, stop recording with R, then press E. Each Echo will shoot from its recorded path. Press X to clear recordings.

## Versus

Choose VS Computer for an offline duel. Move sideways with A and D, jump with Space and hold J to fire straight down your lane. Line up your shots with the rival, then move away. The first player to break all six opposing shields wins. After 60 seconds the player with more shields wins. Equal shields mean a draw.

### Two players on one Wi-Fi network

1. On the host computer, extract the ZIP. Open the ECHOES-OF-TOMORROW folder in VS Code. Use Node.js 24.12 or newer in the Node 24 series.
2. In the terminal run `npm.cmd run rooms`. It serves the included Play.html. You do not need to install packages to run this server. Keep the terminal open.
3. On the host, open http://localhost:8080/ in a browser. In a second terminal, run `ipconfig` and find your Wi-Fi IPv4 address. Your friend opens http://YOUR-IP:8080/ using that address on the same trusted private network. For example, an address of 192.168.1.12 gives http://192.168.1.12:8080/. If the network isolates devices, test using two browser windows on the host instead.
4. Both players select a runner first. Choose Versus and Create Online Room. Share the six-character code with the other player, who enters it in Versus and clicks Join. The countdown starts once both players connect. Esc leaves a live duel. Inactive peers time out after 18 seconds. Stop the server with Ctrl+C.

### Friends on different networks

The HTML file alone, a static web host and the Vite development command cannot provide rooms. Use a single Node web service with an HTTPS address. It needs Play.html, server.mjs, package.json and src/game/Duel.ts in their original locations. Use Node 24.12+ and start with `node server.mjs`. The service uses its assigned PORT or defaults to 8080. Share the same service URL with both players. Restarting the server clears all rooms. This is a private playtest server for invited friends. It has no public matchmaking, accounts or ranking system. No public server is included.

## Music and performance

Campaign, Skyline Rush, Ghost Protocol, Mirror Run, Echo Battle and Versus each have their own original instrumental loop. M toggles music and interface cues. Music softens on pause and stops on return to the title. L switches to Eco for slower graphics hardware.

## Campaign

Start Campaign to play The Forgotten Gate, The Lost Signal and The Last Memory in sequence. Stepping into each portal automatically starts the next chapter. Leave through the pause menu to return to the title. Continue resumes at the current chapter, with progress inside the archive also saved locally. Restart from Chapter 1 resets the campaign route. The gold reward and memory collection are separate.

- Move with WASD or the arrow keys. Click SPRINT or press T to toggle sprint in Campaign, Skyline Rush and Ghost Protocol. Hold Shift for a temporary sprint and press Space to jump. Use the mouse or Q and C to turn. Click the scene to capture the mouse. While captured, use T to toggle sprint. Pause with Esc and resume to release the pointer. Esc pauses.
- Press R to record. Press it again to stop. E replays up to three routes together. X clears your recordings.
- Look for six amber crystals to unlock jacket colours. Esc opens the pause menu with your Memory Log. V cycles your unlocked colours.
- Finish the campaign to unlock and equip Solar Gold. Advance through the last transmission to see your reward.
- F toggles your flashlight in free movement modes. G toggles rain outdoors. L switches High and Eco graphics, and M toggles all sound. Eco reduces rendering resolution and disables rain and live reflections. High mode shows live reflections on supported graphics hardware. Press G to dry the road outdoors.

### Puzzle hints

1. Stand on A, record for three seconds, then stand on B and play the recording. The portal is past the gate.
2. Record on the left relay for three seconds and play it from the right relay. Enter the middle relay during a cyan pulse. Step off before retrying. Cross the bridge.
3. Record two seconds on each pad separately and replay together. In the last chamber, activate the three anchors, then start the nine-second timer at the left floor ring. Cross the centre and right rings. Reach the AI core.

## Three challenge modes

Choose any of five missions per mode. Results and personal bests are saved locally where browser storage is available.

- Skyline Rush. Sprint through the lit hoops in order. Jump over the horizontal orange beams. Each missed jump costs three seconds. Watch for moving hoops from level three. The arrow points to the next hoop.
- Ghost Protocol. Collect the floating crystals in any order and reach extraction. The arrow leads to the nearest remaining crystal, then to the extraction ring. Stay outside the red circles. The third detection ends the run.
- Mirror Run. Tap A and D or the left and right arrows to switch lanes. Record the cyan pass and mirror it on gold. Each mission has three waves. The five goals are 10, 12, 14, 16 and 18 rings of each colour. Retry the same route or generate a new one.

Progress stays in the current browser profile when storage is available. Private windows, different web addresses or moving the offline file can give the game separate saves. This edition does not import earlier offline saves automatically.

## Development

Open the extracted folder in VS Code. Use Node 24. On Windows run npm.cmd ci followed by npm.cmd run dev. Open the Local URL printed in the terminal.

Run npm.cmd test for the game logic tests, npm.cmd run build for TypeScript checks and the production build, then npm.cmd run offline to refresh Play.html. web/index.html is a copy of Play.html for static hosting. Refresh that copy after changes. Leave the root index.html as the Vite entry. Vite's large chunk warning includes the Rapier physics library.

Three.js and Rapier license texts are in licenses. The short interface sound is a generated effect. Character geometry and movement are procedural.
