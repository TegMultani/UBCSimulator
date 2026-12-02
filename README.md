# UBC Vancouver campus explorer

A browser-based third-person walk from Main Mall to the AMS Student Nest at UBC Vancouver. It runs locally with WebGL 2. Three.js and the campus geometry are bundled for offline play.

From this directory, start the static server and open http://127.0.0.1:8317/.

```sh
python3 -m http.server 8317 --bind 127.0.0.1 --directory dist
```

The campus extract covers 585 by 450 metres from Main Mall to the AMS Student Nest. Buildings use UBC exterior footprints. Six landmarks have custom exteriors. **Start walking** begins at the Main Mall overlook. **Walk from IKB to the Nest** starts at IKB's outdoor approach with the roughly 305 m route selected.

See [map data and extraction](data/README.md) and [landmark references](data/landmarks.md) for source details.

## Campus destinations

Open the campus map (M) and select Koerner Library, Irving K. Barber Learning Centre, Ladner Clock Tower, or AMS Student Nest. Select **Walk this route** to return to the scene. A blue route appears on both maps, and the walking overlay shows approximate remaining distance and exterior arrival. The Nest route ends at the plaza-side entrance approach. **Clear route** restores free roaming. Navigation updates as you walk. If no connected route is available, return to the mapped path. Navigation data load failures offer a retry while free exploration remains available.

WASD or arrow keys walk, Shift runs, and dragging the scene changes the camera. Map and help dialogs pause walking. For the garden descent, follow the terraces and stairs. The map depicts outdoor approaches.

See [terrain sources and accuracy](data/elevation.md) for the LiDAR extract and Library Garden grade details.
