<p align="center">
  <img src="logos/NimTD2.png" alt="NimTD2" width="520">
</p>

# NimTD2

NimTD2 is a customizable pseudo-isometric tower-defense engine with an Electron desktop launcher, map editor, 3-part tower creator, 3-part enemy creator, and reusable mod files.

## Launch

### Windows installer

1. Download the latest `NimTD2-Setup-*.exe` file from [GitHub Releases](https://github.com/tattooinmtl/NimTD2/releases).
2. Run the installer and pick any install location (defaults to a `NimTD2` folder).
3. Launch NimTD2 from the desktop or Start Menu shortcut.

### From source

1. Install [Node.js](https://nodejs.org/) if it is not already installed.
2. Run `launch.bat`.
3. The launcher installs Electron automatically on the first run, shows the NimTD2 splash screen, and opens the main menu.

## Build

- `npm install`: install development dependencies.
- `npm run pack:win`: create an unpacked Windows build for local testing.
- `npm run dist:win`: create the Windows NSIS installer in `dist/`.

## Features

- Play the default tower-defense map or load custom `.nimmaps` files.
- Build maps on grids from `5 x 5` to `100 x 100`.
- Paint paths, entry points, exits, blocked terrain, and buildable grass.
- Tune waves, economy values, spawn pacing, and game speed.
- Create custom towers by mixing a top, middle, and base part with a projectile prefab.
- Create custom enemy units by mixing 1 to 3 parts (core, shell, crest) with editable stats, unlock rounds, and boss spawn intervals.
- Draggable, minimizable floating creator windows in the editor.
- Use 25 tower model styles and expanded effects such as poison, web, piercing, radiation, gravity, laser, reflect, and summon.
- Hear procedural menu and battle music, tower firing sounds, combat effects, and UI feedback with persistent volume controls.
- Save map mods locally and play-test them from the editor.

## Project Layout

- `index.html`: main menu.
- `game.html`: playable game shell.
- `editor.html`: map, tower, and enemy editor.
- `electron-main.js`: Electron launcher, splash lifecycle, and map file bridge.
- `js/`: game engine, effects, tower and enemy definitions, editor logic, and menu logic.
- `logos/`: NimTD2 and NimTD2 Editor logos.
- `maps/`: saved `.nimmaps` map files.
- `sounds/`: procedural music, tower sounds, and game sound effects.
- `splash/`: splash screen and font assets.
- `default.nimmaps`: default playable map.

## Controls

- `WASD` or arrow keys: move the camera.
- Mouse wheel: zoom.
- Left click: place or select towers.
- Right click: cancel selection.
- `E`: open the map editor.
