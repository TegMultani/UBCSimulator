# UBC Vancouver campus explorer

A browser-based third-person walk on Main Mall at UBC Vancouver. It runs locally with WebGL 2. Three.js and the campus geometry are included, so a local session works offline.

From this directory, start the static server and open http://127.0.0.1:8317/.

```powershell
python -m http.server 8317 --bind 127.0.0.1 --directory dist
```

The campus extract covers 430 by 450 metres around Ladner Clock Tower. Buildings use UBC exterior footprints. Four landmarks have custom exteriors. Nearby buildings provide simplified context. The walk starts at the Main Mall overlook facing Irving K. Barber and follows the campus grade.

See [map data and extraction](data/README.md) and [landmark references](data/landmarks.md) for source details.

## Main Mall destinations

Open the campus map (M) and select Koerner Library, Irving K. Barber Learning Centre, or Ladner Clock Tower using a named button or the K/I/C map markers. Select **Walk this route** to return to the scene. A blue route appears on both maps; the walking overlay shows approximate remaining distance and exterior arrival. **Clear route** restores free roaming. Navigation updates as you walk; if no connected route is available, return to the mapped path. Navigation data load failures offer a retry without preventing free exploration.

WASD or arrow keys walk, Shift runs, and dragging the scene changes the camera. Map and help dialogs pause walking. For the garden descent, follow the terraces and stairs. The map depicts outdoor approaches.

See [terrain sources and accuracy](data/elevation.md) for the LiDAR extract and Library Garden grade details.
