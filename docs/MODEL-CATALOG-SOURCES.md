# Curated preset model sources

The initial public preset collection contains 32 models from Kenney's official CC0 asset packs. Each catalog entry records its original pack page, creator, SPDX-style licence identifier and attribution note.

## Licence and redistribution

Kenney's official asset pages identify each listed pack as **CC0 License**. The assets may be used, modified and redistributed, including commercially. Credit is not required; MeshSpace includes creator credit as a courtesy.

- Licence: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
- Creator: Kenney
- Creator website: https://kenney.nl
- Attribution used in the catalog: "Kenney (www.kenney.nl). Attribution is appreciated but not required under CC0-1.0."

## Source packs

| Pack | Official source | Models included |
| --- | --- | --- |
| Nature Kit | https://kenney.nl/assets/nature-kit | Tree Oak, Tall Cactus, Large Rock, Campfire Logs, Canoe, Open Camping Tent, Red Mushroom, Round Tree Stump, Red Flower, Pine Tree, Tree, Palm Tree, Fallen Log, Large Stone |
| Space Kit | https://kenney.nl/assets/space-kit | Astronaut A, Alien, Space Barrel, Space Corridor |
| Furniture Kit | https://kenney.nl/assets/furniture-kit | Chair, Table |
| Cube Pets | https://kenney.nl/assets/cube-pets | Cat, Dog, Elephant |
| Food Kit | https://kenney.nl/assets/food-kit | Pizza |
| Watercraft Kit | https://kenney.nl/assets/watercraft-kit | Sailboat |
| Car Kit | https://kenney.nl/assets/car-kit | Ambulance, Taxi |
| Mini Dungeon | https://kenney.nl/assets/mini-dungeon | Dungeon Chest |
| City Kit (Suburban) | https://kenney.nl/assets/city-kit-suburban | Suburban Building |
| Castle Kit | https://kenney.nl/assets/castle-kit | Castle Bridge |
| City Kit (Commercial) | https://kenney.nl/assets/city-kit-commercial | Commercial Building |
| Mini Characters | https://kenney.nl/assets/mini-characters | Wheelchair |

## GLB preparation and provenance

The original model files were sourced from the public [Kenney asset mirror](https://github.com/shorepine/kenney/tree/3694c6879e487c108f55677be7dd2ca75b07cc3b), pinned to commit `3694c6879e487c108f55677be7dd2ca75b07cc3b`. That repository identifies the 3D artwork as Kenney's and states that it is released under CC0. The mirror is not an official Kenney website; the official pack pages above remain the canonical source and licence references.

All catalogue files are binary glTF 2.0 (.glb). Where a source GLB referenced a pack texture by relative URI, that PNG was embedded into the GLB's binary buffer and its image entry changed to a buffer view. This makes the committed files self-contained and compatible with MeshSpace's preset contract, which rejects external buffer and image references. The geometry and material data were retained.

The catalog validator checks the GLB 2.0 header, declared byte length, exact byte size and absence of external resources. CI and browser tests remain the acceptance gate for actual importer compatibility and rendering.

## Model-level metadata

The exact model name, description, category, source pack URL, creator, licence, attribution and byte size are maintained in [`static/models/catalog.json`](../static/models/catalog.json). Do not treat the mirror URL as the original creator page or imply that Kenney endorses MeshSpace.
