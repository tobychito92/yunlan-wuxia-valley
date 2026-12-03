# Offline WebGL world buffer budget

The old valley, buildings and permanent terrain details use 16 fewer bytes per static vertex by encoding normalized normals and RGB as bytes. Positions and UVs stay full precision; out-of-range payloads fall back to the original float layout. Character skinning, particles, collision and saving are unchanged.

Five outer areas (rainforest, harbor, connecting trail, mine and grotto) keep prebuilt CPU mesh data but defer GPU allocation until a visible tile in the area is first drawn. All coordinates, shapes and textures remain in the same offline HTML. Entering an area realizes a full buffer once; subsequent views reuse it.

| Instrumented 486×342 Chromium fixture, desktop low profile | Before | After |
| --- | ---: | ---: |
| Total GL vertex/index buffer bytes allocated by title readiness | 468,538,608 | 362,184,120 |
| Of the difference, outer mesh bytes moved off the cold path | — | 14,807,880 |

The full difference is 106,354,488 bytes (22.7%) in this fixture. About 91.5 MB remains reduced after the outer meshes are visited. These are allocations issued to WebGL (not GPU telemetry, total RAM, file size, or physical-mobile FPS). Readiness timings were not used as a shipping claim. A fixed rendered bridge frame shows mean RGB absolute channel change 0.142 and p95 0.333 (8-bit scale); topology, tile bounds, coordinates and UVs are tested separately.

Local checks: `node qa/packed-static.cjs index.html` and `node qa/deferred-mesh.cjs index.html`. Browser smoke checks cover loading the old valley and visiting all five deferred sets on desktop and a 360px emulated viewport.
