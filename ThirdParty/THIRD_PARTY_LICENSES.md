# Third-Party Assets & Libraries — Provenance & Licensing

All third-party dependencies are strictly isolated inside `ThirdParty/` and are never mixed into project-owned source folders (`Assets/_Project/`).

| Asset / Library | Source | Version / Ref | License | Usage |
|---|---|---|---|---|
| **Three.js (`three.module.js`, `three.core.js`, `jsm/*`)** | `github.com/mrdoob/three.js` | `r188` | **MIT License** (`ThirdParty/ThreeJS/LICENSE`) | WebGL 2.0 3D visual & gameplay validation engine (`WebShowcase/`). |
| **`quarry_01_1k.hdr`** | Poly Haven (via `mrdoob/three.js` examples) | `r188` | **CC0 1.0 Public Domain** | Outdoor Highlands daylight / overcast IBL & sky reflections. |
| **`spruit_sunrise_1k.hdr`** | Poly Haven (via `mrdoob/three.js` examples) | `r188` | **CC0 1.0 Public Domain** | Golden hour sunrise / sunset IBL & reflections. |
| **`moonless_golf_1k.hdr`** | Poly Haven (via `mrdoob/three.js` examples) | `r188` | **CC0 1.0 Public Domain** | Night sky ambient IBL & moonlit reflections. |
| **`ferndale_studio_04_1k.hdr`** | Poly Haven (via `mrdoob/three.js` examples) | `r188` | **CC0 1.0 Public Domain** | 3D Automotive Workshop indoor studio reflections & IBL. |
| **`waternormals.jpg`, `Water_1_M_Normal.jpg`, `Water_2_M_Normal.jpg`** | `mrdoob/three.js` examples | `r188` | **MIT License** | Animated normal-mapped Fresnel river surface. |
| **`Carbon.png`, `Carbon_Normal.png`** | `mrdoob/three.js` examples | `r188` | **MIT License** | Interior dashboard / trim carbon weave accent. |
| **`Soldier.glb`** | Adobe Mixamo (via `mrdoob/three.js` examples) | `r188` | **Mixamo Royalty-Free** (commercial & non-commercial games; redistributed in Three.js examples) | Rigged anatomically proportioned 3D human expedition character in Lobby & Workshop (customizable expedition material tints & gear). |

All custom vehicle `.glb` meshes (`Assets/_Project/Art/Vehicles/`), environment `.glb` meshes (`Assets/_Project/Art/Environment/`), baked PBR textures (`Assets/_Project/Art/Textures/`), and URP HLSL shaders (`Assets/_Project/Art/Shaders/`) are **100% original project-owned assets** created by the deterministic asset pipeline in `Tools/AssetPipeline/` with zero unlicensed trademarks or manufacturer logos.
