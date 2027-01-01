> **Historical design note:** This standalone oval diamond ring concept is not part of the current built-in sample set and is not loaded by the MeshSpace workspace. The old static GLB regeneration workflow has been retired. The current built-in samples are the neutral procedural starter and the optional bangle examples described in the README.

# Personal design: oval diamond engagement ring and stack band

This is a personal-use concept model created for the MeshSpace viewer.

## Design

- Oval brilliant centre stone, approximately 8.5 × 6.3 mm.
- Six-prong setting with pale-gold claw tips.
- Separate engagement shank and matching stack band.
- Nine pavé-style accent stones on the stack band and three small shoulder stones on each side of the engagement shank.
- Visual material approximations: 18K yellow-gold appearance and colourless diamond.

## Sizing

The concept uses an approximately 17.3 mm inner diameter (about Indian ring size 14 / US size 7). Confirm finger size and clearances with a jeweller before manufacture.

## Asset and regeneration

The viewer loads `static/models/oval-diamond-stack-ring/model.glb` as its landing model. The named mesh nodes keep the shanks, setting, prongs and stones separately identifiable in GLB-capable tools. Geometry is exported in glTF metres so MeshSpace's GLB importer displays the intended millimetre-scale dimensions.

Regenerate the binary using:

```sh
python -m pip install numpy==2.2.6 trimesh==4.6.13
python scripts/generate-oval-diamond-stack-ring.py
```

The GitHub Actions workflow in `.github/workflows/build-personal-ring-model.yml` builds and commits the model when its generator changes.

This is a visual concept only. Material colours do not certify alloy composition, diamond grade, setting safety or manufacturing tolerances. The model is not included in the public preset catalogue.
