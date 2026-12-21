# Far-render performance experiments (separate from #73)

The optimization candidate keeps the same 4,680 km radius, coarse land/water
source mesh, and tested silhouette coverage. It reuses fixed index packets and draws the background
triangle in the precise scene pass. Conservative sector tests can omit packets
outside the frustum; the chosen packet layout cannot exceed the tile batch's
number of calls or triangles. For lateral and overhead views, the candidate
restores the original near-to-far ordering to avoid excess cross-wall shading.
The fixed indices trade about 855 KiB of one-time GPU buffer allocation for
no recurring index uploads as the camera rotates.

**Keep the original precise depth write** above the mix distance. An isolated
experiment that discarded those already-blended fragments appeared cheaper
but made the WebKit overhead view consistently slower. With identical
triangles and draw counts, zero uploads and a fixed camera, restoring the
depth write changed overhead callback p95 from 76–87 ms to 27–45 ms in two
alternating trials. This suggests an early-depth/overdraw interaction; it is
not a hardware FPS measurement.

Against draft #73 at 640×360 in software WebKit, the forward view drew
19 rather than 24 calls, with callback p95 43/94 ms rather than 68/121 ms in
opposite ordering (medians 21/23 rather than 19/17 ms). The overhead scene
kept 30 calls and approximately 31–33 ms p95 in both builds. Do not treat the
software timing as portable performance, and do not change the live demo.

Use the same screenshot/flight matrix in the parent preview document.
`--steady` makes matched, fixed-camera measurements only after the precise
tiles settle; it alternates control/candidate order and records the callback
samples, geometry counts, and uploads. The control is the #73 build, so pass
`FAR_BASELINE_DISTANT=on` and its already-built checkout as
`FAR_BASELINE_ROOT`. The large terrain and cliff silhouette gates still apply.
For a release decision, test exact head on a real GPU across low flight,
Massive ceiling and side views, and a long route through repeated feed shifts.
