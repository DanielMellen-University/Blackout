// The rigid exterior spans z = -6.49 to +7.63, excluding exhaust.
export const airframeWorldLength = 15.7
export const lengthScale = airframeWorldLength / (7.63 + 6.49)

// Use the rendered airframe as the metre reference. The flight view
// rotates/translates terrain into the jet frame without rescaling it.
export const airframeMetres = 16
export const metresPerWorldUnit = airframeMetres / airframeWorldLength
export function worldMetres(worldUnits:number){return worldUnits*metresPerWorldUnit}

// Dial calibration and initial reading before any movement. Measured
// paths already include the travel multiplier.
export function flightMetresPerSecond(speed:number,travelScale=1){
  return worldMetres(speed*travelScale)
}

// Fixed HUD calibration from one real second of seed 1 in chase view.
// The same land point moved 282.17 px while the projected jet spanned
// 129.41 px and the jet travelled 240,000 world units. Never resample
// on a camera switch or use this display scale in physics or rendering.
const apparentMetresPerUnit=(282.167694/129.408550)*airframeMetres/240000
export function apparentMetres(worldUnits:number){return worldUnits*apparentMetresPerUnit}

export function apparentAltitude(clearance:number){
  const metres=apparentMetres(Math.max(0,clearance))
  // Keep small positive gaps distinguishable from contact.
  return metres<10?Number(metres.toPrecision(2)):Math.round(metres)
}
