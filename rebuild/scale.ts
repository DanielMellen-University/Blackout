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
