# UBC Vancouver campus explorer

A browser-based third-person walk on Main Mall at UBC Vancouver. It runs locally with WebGL 2. Three.js and the campus geometry are included, so a local session works offline.

From this directory, start the static server and open http://127.0.0.1:8317/.

```powershell
python -m http.server 8317 --bind 127.0.0.1 --directory dist
```

The campus extract covers 430 by 450 metres around Ladner Clock Tower. Buildings use UBC exterior footprints. The three featured landmarks have custom exteriors. Nearby buildings provide simplified context. The walk uses level ground and exterior spaces.

See [map data and extraction](data/README.md) and [landmark references](data/landmarks.md) for source details.
