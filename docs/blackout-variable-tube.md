# Blackout cylinder study: width, bends, and twist

This is an isolated fixed-camera experiment. It does not load on ordinary Launch. The constant, widening, bent, and twisted panels all use the same seeded Blackout terrain samples and 64° field of view. The camera sits 18 km above the same chart location in each panel. No sky image substitutes for terrain in the distance probe.

## Shape

- Keep the canonical angular chart. The same longitude, climate, mountain, and river are sampled even when the local circumference changes.
- The radius at normalized position \(t\) through a chamber is \(48\,\mathrm{km}(1+\sin^4(\pi t)+2\sin^6(\pi t))\). Thus the diameter is 96 km at either neck and 384 km at the crest. The exact integral average on **every** chamber is 192 km: the two powers of sine have means \(3/8\) and \(5/16\), and \(1+3/8+2(5/16)=2\). The seeded length of a chamber cannot bias that average. Two differently sized chambers fill each fixed 7,200 km block; finding a chamber never walks earlier blocks. The radius and its first three derivatives meet smoothly at the necks.
- In bend mode the station is the actual length along a gentle, unit-speed curved centreline. Its tangent is always within 10.9° of the long axis; its curvature radius is about 5,394 km. Bend alone uses a parallel-transported deck frame, so it doesn't secretly twist the terrain. Twist optionally rotates longitude around that frame. In the matched world 616 approach, the curve turns about 5° and terrain rotates about 24° over the next 500 km.
- Non-intersection for the 210 km design envelope: the product of curvature and envelope radius is below 0.04. A pair of sections more than 428 km apart cannot overlap because the global axial component advances at \(\cos(.19)\) metres per station metre. For nearer sections, the chord's component along the first tangent is at least 99.6% of their station separation; the other section can project at most 4% of that separation along that tangent. The cross-sections therefore cannot meet. Twist does not change that argument.
- The proof draws open-ended terrain only. The finite far mesh fades to sky well past the requested 500 km, with no cap or painted far wall. Large terrain layers are deliberately coarse in this study. It is not a speed benchmark or a claim about the production renderer.

## Reproduce and verify

```sh
npm test -- tests/cylinderTubeProfile.test.ts
node scripts/cylinder-radius-proof.mjs
```

The script builds the separate `radius-proof.html`, produces four screenshots, and writes `artifacts/variable-tube/geometry-proof.json`. The distance probe samples truly visible pixels around 100, 300, 500, and 1,000 km along the centreline; terrain occlusion naturally differs by direction. It never serves these checks as the normal game.

## Flight integration gate

Use a **single chart-to-world mapping** for every layer, not an isolated shader warp:

1. In a section, a sampled height is radial elevation above the nominal shell. Place it at \(C(s)+(R(s)-h)(\cos\theta D(s)+\sin\theta U(s))\), using the same frame for rock, water, and chart references. Radial clearance is the height along that spoke down to the visible surface, not altitude relative to the current fixed radius.
2. For contact, intersect a world-space ray along that spoke with the **same triangles** the renderer submits. Also intersect the hull sweep, particularly at 8× traversal; no path that samples a differently warped height field qualifies. For an arbitrary physical hull point, recover its station from \((P-C(s))\cdot T(s)=0\), then resolve longitude and radial elevation in that physical cross-section. The small curvature bound makes the local solve well conditioned.
3. Transport the aircraft and camera frame with local geometry. World velocity along the axis is not a raw increment to old chart coordinates: at a widening throat, a straight world-space trajectory gains radial altitude even with no pitch input. Preserve actual speed in metres per second and existing hold/release behavior. Water in this fictional habitat remains an art decision; today's sampled channels are not a fluid simulation.
4. For the production renderer, supply the same section pose to every clipmap and both distant continuations. Derive an incoming parent's chord from its actual anchor points, not a fresh sample at the midpoint. Do the same for gradients and water; test both directions, multiple seeds, longitude wrap, and high speeds. Rework conservative row bounds and the constant-radius backstop before enabling the mode outside an explicit preview.

Do not treat this gallery as a playable flight or change ordinary Launch on the strength of these views.
