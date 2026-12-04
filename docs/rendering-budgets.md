# Offline WebGL world buffer budget

The old valley, buildings and permanent terrain details use 16 fewer bytes per static vertex by encoding normalized normals and RGB as bytes. Positions and UVs stay full precision; out-of-range payloads fall back to the original float layout. Character skinning, particles, collision and saving are unchanged.

Five outer areas (rainforest, harbor, connecting trail, mine and grotto) keep prebuilt CPU mesh data but defer GPU allocation until a visible tile in the area is first drawn. All coordinates, shapes and textures remain in the same offline HTML. Entering an area realizes a full buffer once; subsequent views reuse it.

| Instrumented 486×342 Chromium fixture, desktop low profile | Before | After |
| --- | ---: | ---: |
| Total GL vertex/index buffer bytes allocated by title readiness | 468,538,608 | 362,184,120 |
| Of the difference, outer mesh bytes moved off the cold path | — | 14,807,880 |

The full difference is 106,354,488 bytes (22.7%) in this fixture. About 91.5 MB remains reduced after the outer meshes are visited. These are allocations issued to WebGL (not GPU telemetry, total RAM, file size, or physical-mobile FPS). Readiness timings were not used as a shipping claim. A fixed rendered bridge frame shows mean RGB absolute channel change 0.142 and p95 0.333 (8-bit scale); topology, tile bounds, coordinates and UVs are tested separately.

Local checks: `node qa/packed-static.cjs index.html` and `node qa/deferred-mesh.cjs index.html`. Browser smoke checks cover loading the old valley and visiting all five deferred sets on desktop and a 360px emulated viewport.


## Adaptive Auto preset

The Auto preset now steps down after sustained slow frames and gradually recovers after a stable stretch. Short pauses, switching tabs and manually selecting Low or High do not force the preset to another setting. This changes drawing-buffer resolution, not CSS sizes, touch hit boxes, or world simulation.

In an instrumented Chromium fixture injecting controlled frame durations, the 960×620 layout went from 864×558 to 691×446 and back to 864×558. The 360×800 touch layout similarly went from 324×720 to 259×576 and back. The lowest step uses about 36% fewer drawing-buffer pixels than nominal Auto; **this is not a measured FPS gain** on any physical device. Verify the hysteresis with `node qa/render-budget.cjs index.html`.

## Same art, less cold geometry work

Fixed-width mesh vertices no longer expand three iterables or allocate a default UV pair for each vertex. Ordinary tile keys use collision-free signed integer pairs; very large coordinates keep the exact string fallback. Draw ordering, bytes, texture sampling, culling bounds and collision are unchanged. A native startup fixture issued the same 743 buffer operations, 360,536,472 typed bytes and identical aggregate digest. Exact tests cover all five layouts, including deferred buffers, empty/default UV values and oversized/distant tiles. Command: `node qa/cold-mesh-parity.cjs previous-index.html index.html`.

| Cold to first playable, two serial samples per device preset (seconds) | Baseline | Candidate |
| --- | ---: | ---: |
| iPhone 13-size cloud WebKit, offline | 15.41, 16.08 | 13.14, 13.32 |
| iPhone 13-size cloud Chromium, offline | 9.55, 9.14 | 8.44, 8.46 |

Cloud fixtures use the same scenario without a physical handset. These are not guaranteed loading times or a measured FPS gain. WebGL payload bytes and call counts were unchanged within each engine.
