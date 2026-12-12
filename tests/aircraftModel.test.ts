import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { AdditiveBlending, DoubleSide, Box3, BoxGeometry, Euler, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Raycaster, Vector3 } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Aircraft,
  afterburnerDiamondPulse,
  antiCollisionBeaconOpacity,
  canopyGlassEmissiveIntensity,
  disposeAircraftObject,
  EXTERNAL_AIRCRAFT_MODEL_CONTRACT,
  normalizeExternalAircraftModel,
  navigationLightOpacity,
  nightAirframeEmissiveIntensity,
  resolveLoadFactor,
  stormAirframeFillIntensity,
  controlSurfaceTargets,
  controlSurfaceTargetsInto,
} from '../src/aircraft/Aircraft'
import { InputManager } from '../src/core/InputManager'
import {
  contactSweepBroadphaseTravel,
  contactSweepDistance,
  contactSweepNeedsDetailedProbes,
  runwayGripForWeather,
} from '../src/aircraft/FlightModel'
import { createF35Model } from '../src/aircraft/createF35Model'
import { setContactHeightSampler } from '../src/world/ground'

describe('rebuilt aircraft', () => {
  afterEach(() => setContactHeightSampler(null))

  it('normalizes an external model to the aircraft origin contract', () => {
    const model = new Mesh(new BoxGeometry(2, 4, 8), new MeshStandardMaterial())
    expect(normalizeExternalAircraftModel(model)).toBe(true)
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(model)
    const size = new Vector3()
    bounds.getSize(size)

    expect(size.z).toBeCloseTo(EXTERNAL_AIRCRAFT_MODEL_CONTRACT.lengthMeters, 6)
    expect((bounds.min.x + bounds.max.x) * 0.5).toBeCloseTo(0, 6)
    expect((bounds.min.z + bounds.max.z) * 0.5).toBeCloseTo(0, 6)
    expect(bounds.min.y).toBeCloseTo(EXTERNAL_AIRCRAFT_MODEL_CONTRACT.gearBottomY, 6)

    model.geometry.dispose()
    ;(model.material as MeshStandardMaterial).dispose()
  })

  it('rejects empty external models before they can poison the aircraft transform', () => {
    const model = new Group()
    expect(normalizeExternalAircraftModel(model)).toBe(false)
    expect(model.position.x).toBe(0)
    expect(model.position.y).toBe(0)
    expect(model.position.z).toBe(0)
    expect(model.scale.x).toBe(1)
    expect(model.scale.y).toBe(1)
    expect(model.scale.z).toBe(1)
  })

  it('has outward facing wings on both sides and wheels at the contact height', () => {
    const model = createF35Model()
    model.updateMatrixWorld(true)
    for (const x of [-3, 3]) {
      const ray = new Raycaster(new Vector3(x, 5, -1.8), new Vector3(0, -1, 0))
      const hits = ray.intersectObject(model, true)
      expect(hits.some(hit => hit.object.name === 'MainWing')).toBe(true)
    }
    const bounds = new Box3().setFromObject(model.getObjectByName('landingGear')!)
    expect(bounds.min.y).toBeCloseTo(-1.4, 5)
    const body = model.getObjectByName('BlendedFuselage') as Mesh
    const ray = new Raycaster(new Vector3(3, 0, 0), new Vector3(-1, 0, 0))
    expect(ray.intersectObject(body).length).toBeGreaterThan(0)
    const canopy = model.getObjectByName('GoldCanopy')!
    const canopyBounds = new Box3().setFromObject(canopy)
    expect(canopyBounds.max.y).toBeLessThan(1.0)
    expect(canopyBounds.max.y - canopyBounds.min.y).toBeLessThan(1.0)
    expect(canopy).toBeInstanceOf(Mesh)
    expect((canopy as Mesh).material).toBeInstanceOf(MeshPhysicalMaterial)
    expect(((canopy as Mesh).material as MeshPhysicalMaterial).clearcoat).toBeGreaterThan(.8)
  })

  it('marks the wings and lights the afterburner so a chase view can read the jet', () => {
    setContactHeightSampler(() => 0)
    const model = createF35Model()
    const left = model.getObjectByName('WingMarkLeft') as Mesh
    const right = model.getObjectByName('WingMarkRight') as Mesh
    const spine = model.getObjectByName('SpineStripe') as Mesh
    const body = model.getObjectByName('BlendedFuselage') as Mesh
    expect(left).toBeInstanceOf(Mesh)
    expect(right).toBeInstanceOf(Mesh)
    expect(spine).toBeInstanceOf(Mesh)
    const mark = left.material as MeshStandardMaterial
    const skin = body.material as MeshStandardMaterial
    expect(mark.color.getHex()).not.toBe(skin.color.getHex())
    expect(mark.emissiveIntensity).toBeGreaterThan(0.2)
    for (const name of ['abOuter', 'abMid', 'abCore']) {
      const plume = model.getObjectByName(name) as Mesh
      const material = plume.material as MeshBasicMaterial
      expect(material.side).toBe(DoubleSide)
      expect(material.blending).toBe(AdditiveBlending)
      expect(material.forceSinglePass).toBe(true)
      expect(plume.geometry.getAttribute('position').count).toBeGreaterThan(0)
    }
    const core = model.getObjectByName('abCore') as Mesh
    const coreMat = core.material as MeshBasicMaterial
    expect(coreMat.toneMapped).toBe(false)
    expect(coreMat.color.getHex()).toBeGreaterThan(0xe0e0e0)

    const aircraft = new Aircraft()
    aircraft.position.set(0, 800, 0)
    aircraft.controls.throttle = 1
    aircraft.controls.boost = true
    aircraft.controls.gearDown = false
    aircraft.step(1 / 60)
    const live = aircraft.mesh.getObjectByName('abCore') as Mesh
    expect(aircraft.mesh.getObjectByName('afterburner')!.visible).toBe(true)
    expect((live.material as MeshBasicMaterial).opacity).toBeGreaterThan(0.9)
    aircraft.dispose()
  })

  it('freezes static airframe matrices without freezing animated presentation nodes', () => {
    const model = createF35Model()
    expect(model.getObjectByName('BlendedFuselage')!.matrixAutoUpdate).toBe(false)
    expect(model.getObjectByName('GoldCanopy')!.matrixAutoUpdate).toBe(false)
    expect(model.getObjectByName('landingGear')!.matrixAutoUpdate).toBe(true)
    expect(model.getObjectByName('flaperonLeft')!.matrixAutoUpdate).toBe(true)
    expect(model.getObjectByName('afterburner')!.matrixAutoUpdate).toBe(true)
    expect(model.getObjectByName('nozzlePetal0')!.matrixAutoUpdate).toBe(true)
  })

  it('keeps the core exhaust cue while trimming secondary effects on Low', () => {
    const aircraft = new Aircraft()
    const plume = aircraft.mesh.getObjectByName('afterburner')!
    const outer = plume.getObjectByName('abOuter')!
    const firstDiamond = plume.getObjectByName('abDiamond0')!
    const secondDiamond = plume.getObjectByName('abDiamond1')!

    aircraft.setRenderQuality('low')
    expect(outer.visible).toBe(false)
    expect(firstDiamond.visible).toBe(true)
    expect(secondDiamond.visible).toBe(false)

    aircraft.setRenderQuality('high')
    expect(outer.visible).toBe(true)
    expect(secondDiamond.visible).toBe(true)
  })

  it('retracts over multiple physics frames and extends again near the ground', () => {
    setContactHeightSampler(() => 0)
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.step(1 / 60)
    const left = aircraft.mesh.getObjectByName('gearLeft')!
    const leftDoor = aircraft.mesh.getObjectByName('gearDoorLeft')!
    expect(left.rotation.z).toBeGreaterThan(0)
    expect(left.rotation.z).toBeLessThan(.2)
    expect(leftDoor.rotation.z).toBeLessThan(0)
    for (let i = 0; i < 120; i++) aircraft.step(1 / 60)
    expect(aircraft.mesh.getObjectByName('landingGear')!.visible).toBe(false)
    expect(leftDoor.rotation.z).toBeLessThan(-.4)
    aircraft.position.set(0, 1.4, 0)
    aircraft.velocity.set(0, 0, 0)
    aircraft.step(1 / 60)
    expect(aircraft.mesh.getObjectByName('landingGear')!.visible).toBe(true)
    expect(left.rotation.z).toBeGreaterThan(1)
    for (let i = 0; i < 60; i++) aircraft.step(1 / 60)
    expect(leftDoor.rotation.z).toBeGreaterThan(-.1)
  })

  it('keeps a manual gear command at altitude but restores safety near the ground', () => {
    setContactHeightSampler(() => 0)
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)

    expect(aircraft.toggleGear()).toBe(false)
    aircraft.step(1 / 60)
    expect(aircraft.controls.gearDown).toBe(false)

    expect(aircraft.toggleGear()).toBe(true)
    aircraft.step(1 / 60)
    expect(aircraft.controls.gearDown).toBe(true)

    aircraft.position.set(0, 10, 0)
    expect(aircraft.toggleGear()).toBe(false)
    aircraft.step(1 / 60)
    expect(aircraft.controls.gearDown).toBe(true)
  })

  it('avoids a second terrain query when auto-gear already knows the jet is grounded', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    aircraft.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    samples = 0

    aircraft.step(0)

    expect(samples).toBe(1)
    expect(aircraft.controls.gearDown).toBe(true)
  })

  it('reuses the cached airborne contact floor for automatic gear decisions', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    aircraft.reset({ x: 1, y: 1000, z: 0, yaw: 0 })
    samples = 0

    aircraft.step(0)

    expect(samples).toBe(1)
    expect(aircraft.controls.gearDown).toBe(false)
  })

  it('reuses grounded slope probes until the jet moves or terrain is replaced', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    aircraft.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    samples = 0

    aircraft.step(1 / 60)
    const firstStepSamples = samples
    expect(firstStepSamples).toBeGreaterThan(0)

    samples = 0
    aircraft.step(1 / 60)
    const cachedStepSamples = samples
    expect(cachedStepSamples).toBeLessThan(firstStepSamples)

    aircraft.position.x += 5
    samples = 0
    aircraft.step(1 / 60)
    expect(samples).toBeGreaterThan(cachedStepSamples)

    setContactHeightSampler(() => {
      samples++
      return 0
    })
    samples = 0
    aircraft.step(1 / 60)
    expect(samples).toBeGreaterThan(cachedStepSamples)
  })

  it('reuses the fixed-step contact floor for repeated radio-altitude reads', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    aircraft.reset({ x: 1, y: 1000, z: 0, yaw: 0 })
    aircraft.position.x = 2
    samples = 0

    expect(aircraft.altitudeAgl).toBe(1000 - 1.4)
    expect(aircraft.altitudeAgl).toBe(1000 - 1.4)
    expect(samples).toBe(1)
  })

  it('reuses the grounded query until the flight pose changes', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    samples = 0
    aircraft.position.set(0, 100, 0)
    expect(aircraft.onGround).toBe(false)
    expect(samples).toBeGreaterThan(0)
    const firstSamples = samples
    expect(aircraft.onGround).toBe(false)
    expect(samples).toBe(firstSamples)

    aircraft.position.x += 1
    expect(aircraft.onGround).toBe(false)
    expect(samples).toBeGreaterThan(firstSamples)
  })

  it('invalidates grounded state when the terrain sampler is replaced', () => {
    setContactHeightSampler(() => 100)
    const aircraft = new Aircraft()
    aircraft.reset({ x: 2, y: 101.4, z: 0, yaw: 0 })
    expect(aircraft.onGround).toBe(true)

    setContactHeightSampler(() => 0)
    expect(aircraft.onGround).toBe(false)
  })

  it('does not classify deep terrain penetration as grounded', () => {
    setContactHeightSampler(() => 100)
    const aircraft = new Aircraft()
    aircraft.reset({ x: 3, y: 0, z: 0, yaw: 0 })

    expect(aircraft.onGround).toBe(false)
  })

  it('skips detailed contact probes while the jet is safely above terrain', () => {
    let samples = 0
    setContactHeightSampler(() => {
      samples++
      return 0
    })
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.velocity.set(0, 0, 120)
    const before = samples
    aircraft.step(1 / 60)
    expect(samples - before).toBeLessThan(10)
  })

  it('keeps the detailed path enabled near the conservative contact envelope', () => {
    expect(contactSweepNeedsDetailedProbes(80, 80, 80, 20)).toBe(false)
    expect(contactSweepNeedsDetailedProbes(38, 38, 38, 20)).toBe(true)
    expect(contactSweepNeedsDetailedProbes(Number.NaN, 100, 100, 20)).toBe(true)
  })

  it('caps far broad-phase travel before detailed sweep distance is needed', () => {
    expect(contactSweepBroadphaseTravel(20 ** 2, 20, 0, 0)).toBe(20)
    expect(contactSweepBroadphaseTravel(100 ** 2, 100, 0, 0)).toBeCloseTo(32 / .75)
    expect(contactSweepDistance(20 ** 2, 20, 0, 0)).toBe(20)
    expect(contactSweepDistance(Number.NaN, Number.NaN, 0, 0)).toBeNaN()
  })

  it('ignores malformed frame deltas without poisoning the flight state', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = 0.7
    aircraft.controls.boost = true
    const before = aircraft.position.clone()

    aircraft.step(Number.NaN)

    expect(aircraft.position).toEqual(before)
    expect(Number.isFinite(aircraft.velocity.length())).toBe(true)
    expect(Number.isFinite(aircraft.engineState.targetSpeed)).toBe(true)
    expect(Number.isFinite(aircraft.engineState.effectivePower)).toBe(true)
  })

  it('normalizes malformed controls before they reach physics', () => {
    setContactHeightSampler(() => 0)
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.pitch = Number.NaN
    aircraft.controls.roll = Number.POSITIVE_INFINITY
    aircraft.controls.yaw = Number.NEGATIVE_INFINITY
    aircraft.controls.throttle = Number.NaN
    aircraft.controls.gearDown = 'true' as unknown as boolean
    aircraft.controls.boost = 'true' as unknown as boolean
    aircraft.controls.airbrake = 'true' as unknown as boolean
    aircraft.controls.stabilityAssist = 'true' as unknown as boolean

    aircraft.step(1 / 60)

    expect(aircraft.controls.pitch).toBe(0)
    expect(aircraft.controls.roll).toBe(0)
    expect(aircraft.controls.yaw).toBe(0)
    expect(aircraft.controls.throttle).toBe(0)
    expect(aircraft.controls.gearDown).toBe(false)
    expect(aircraft.controls.boost).toBe(false)
    expect(aircraft.controls.airbrake).toBe(false)
    expect(aircraft.controls.stabilityAssist).toBe(false)
    expect(Number.isFinite(aircraft.velocity.length())).toBe(true)
    expect(Number.isFinite(aircraft.orientation.x)).toBe(true)
  })

  it('spins deployed wheels with rollout speed and resets the spin', () => {
    setContactHeightSampler(() => 0)
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.velocity.set(0, 0, 40)
    aircraft.controls.throttle = 0
    aircraft.step(1 / 60)

    const nose = aircraft.mesh.getObjectByName('wheelNose')!
    const left = aircraft.mesh.getObjectByName('wheelLeft')!
    expect(nose.rotation.x).toBeGreaterThan(0)
    expect(left.rotation.x).toBeCloseTo(nose.rotation.x)

    aircraft.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    expect(nose.rotation.x).toBe(0)
    expect(left.rotation.x).toBe(0)
  })

  it('steers the nose wheel with runway yaw input and recenters airborne', () => {
    setContactHeightSampler(() => 0)
    const aircraft = new Aircraft()
    aircraft.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    const noseGear = aircraft.mesh.getObjectByName('gearNose')!

    aircraft.controls.yaw = 1
    aircraft.step(0)
    expect(noseGear.rotation.y).toBeCloseTo(0.38)

    aircraft.controls.yaw = 0
    aircraft.position.y = 100
    aircraft.step(1 / 60)
    expect(noseGear.rotation.y).toBeLessThan(0.38)
    expect(noseGear.rotation.y).toBeGreaterThan(0)
  })

  it('keeps red and green navigation lights softly pulsing', () => {
    const model = createF35Model()
    const left = model.getObjectByName('navLightLeft') as Mesh
    const right = model.getObjectByName('navLightRight') as Mesh
    expect(left.position.x).toBeGreaterThan(0)
    expect(right.position.x).toBeLessThan(0)
    expect((left.material as MeshBasicMaterial).color.getHex()).toBe(0xff3333)
    expect((right.material as MeshBasicMaterial).color.getHex()).toBe(0x55ffad)
    expect(left).toBeTruthy()
    expect(right).toBeTruthy()
    expect((left.material as MeshBasicMaterial).transparent).toBe(true)
    expect((right.material as MeshBasicMaterial).transparent).toBe(true)
    expect(navigationLightOpacity(0)).toBeCloseTo(.82)
    expect(navigationLightOpacity(1000)).toBeGreaterThan(.75)
    expect(navigationLightOpacity(1000)).toBeLessThan(.9)
    expect(Math.abs(navigationLightOpacity(1000) - navigationLightOpacity(1001))).toBeLessThan(.001)
    expect(navigationLightOpacity(1000, 1)).toBeLessThan(navigationLightOpacity(1000, 0))
    expect(navigationLightOpacity(1000, 1)).toBeGreaterThan(.3)
  })

  it('omits the floating nose lamp while retaining landing gear', () => {
    const model = createF35Model()
    expect(model.getObjectByName('landingLightNose')).toBeUndefined()
    expect(model.getObjectByName('landingGear')).toBeTruthy()
    disposeAircraftObject(model)
  })

  it('keeps the airframe readable at night without a daylight glow', () => {
    expect(nightAirframeEmissiveIntensity(1)).toBe(0)
    expect(nightAirframeEmissiveIntensity(0)).toBeCloseTo(0.42)
    expect(nightAirframeEmissiveIntensity(0, 1)).toBeCloseTo(0.56)
    expect(nightAirframeEmissiveIntensity(0, Number.NaN)).toBeCloseTo(0.42)
    expect(nightAirframeEmissiveIntensity(-1)).toBeCloseTo(0.42)
    expect(nightAirframeEmissiveIntensity(Number.NaN)).toBeCloseTo(0.42)
    expect(stormAirframeFillIntensity(1, 1)).toBeCloseTo(0.18)
    expect(stormAirframeFillIntensity(1, 0)).toBe(0)
    expect(stormAirframeFillIntensity(Number.NaN, Number.NaN)).toBe(0)

    const aircraft = new Aircraft()
    const body = aircraft.mesh.getObjectByName('BlendedFuselage') as Mesh
    const material = body.material as MeshStandardMaterial
    aircraft.setNightReadability(0)
    expect(material.emissiveIntensity).toBeCloseTo(0.42)
    aircraft.setNightReadability(1)
    expect(material.emissiveIntensity).toBeCloseTo(0)
    aircraft.setNightReadability(1, 1)
    expect(material.emissiveIntensity).toBeCloseTo(0.18)
  })

  it('keeps canopy glass restrained by day and readable at night', () => {
    expect(canopyGlassEmissiveIntensity(1)).toBeCloseTo(0.08)
    expect(canopyGlassEmissiveIntensity(0)).toBeCloseTo(0.24)
    expect(canopyGlassEmissiveIntensity(Number.NaN)).toBeCloseTo(0.24)

    const aircraft = new Aircraft()
    const canopy = aircraft.mesh.getObjectByName('GoldCanopy') as Mesh
    const material = canopy.material as MeshPhysicalMaterial
    aircraft.setNightReadability(1)
    expect(material.emissiveIntensity).toBeCloseTo(0.08)
    aircraft.setNightReadability(0)
    expect(material.emissiveIntensity).toBeCloseTo(0.24)
  })

  it('maps body-up acceleration to a bounded pilot load estimate', () => {
    expect(resolveLoadFactor(new Vector3(0, 0, 0), new Vector3(0, 1, 0))).toBeCloseTo(1)
    expect(resolveLoadFactor(new Vector3(0, 9.81, 0), new Vector3(0, 1, 0))).toBeCloseTo(2)
    expect(resolveLoadFactor(new Vector3(0, -98.1, 0), new Vector3(0, 1, 0))).toBeCloseTo(-4)
    expect(resolveLoadFactor(new Vector3(Number.NaN, 0, 0), new Vector3(0, 1, 0))).toBeCloseTo(1)
  })

  it('opens the stick throws and dumps the boards when the brake is held', () => {
    const neutral = controlSurfaceTargets(0, 0, 0, false)
    const boards = controlSurfaceTargets(0, 0, 0, true)
    const pull = controlSurfaceTargets(1, 0, 0, false)
    expect(neutral.flaperonLeftX).toBe(0)
    expect(boards.flaperonLeftX).toBeCloseTo(0.34)
    expect(boards.stabilatorLeftX).toBeCloseTo(0.28)
    expect(Math.abs(pull.flaperonLeftX)).toBeGreaterThan(0.2)
  })

  it('fills a caller-owned control target record for fixed-step reuse', () => {
    const target = {
      flaperonLeftX: 0,
      flaperonRightX: 0,
      stabilatorLeftX: 0,
      stabilatorRightX: 0,
      rudderY: 0,
    }
    const result = controlSurfaceTargetsInto(target, 0, -0.5, 0.25, true)
    expect(result).toBe(target)
    expect(result.flaperonLeftX).toBeCloseTo(0.46)
    expect(result.flaperonRightX).toBeCloseTo(0.22)
    expect(result.rudderY).toBeCloseTo(0.055)
  })

  it('has no vapor trails at any quality, speed, or gear state but retains exhaust', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1500, 0)
    aircraft.controls.throttle = 1
    aircraft.controls.boost = true
    for (const quality of ['low', 'balanced', 'high'] as const) {
      aircraft.setRenderQuality(quality)
      for (const gearDown of [false, true]) {
        aircraft.controls.gearDown = gearDown
        aircraft.velocity.set(0, 0, 520)
        aircraft.step(1 / 60)
        for (const name of ['landingLightNose', 'vaporTrails', 'vaporTrailLeft', 'vaporTrailRight']) {
          expect(aircraft.mesh.getObjectByName(name), name).toBeUndefined()
        }
        expect(aircraft.mesh.getObjectByName('afterburner')!.visible).toBe(true)
      }
    }
    aircraft.reset()
    expect(aircraft.mesh.getObjectByName('landingLightNose')).toBeUndefined()
    expect(aircraft.mesh.getObjectByName('vaporTrails')).toBeUndefined()
    aircraft.dispose()
  })

  it('turns off both the plume and nozzle glow when power is cut', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = 1
    aircraft.controls.boost = true
    aircraft.step(1 / 60)
    const plume = aircraft.mesh.getObjectByName('afterburner')!
    expect(plume.visible).toBe(true)
    let glow: MeshStandardMaterial | undefined
    aircraft.mesh.traverse(obj => {
      if (obj instanceof Mesh && obj.material instanceof MeshStandardMaterial && obj.material.name === 'nozzleGlow') glow = obj.material
    })
    expect(glow!.emissiveIntensity).toBeGreaterThan(1)
    aircraft.controls.throttle = 0
    aircraft.controls.boost = false
    aircraft.step(1 / 60)
    expect(plume.visible).toBe(false)
    expect(glow!.emissiveIntensity).toBe(0)
  })

  it('extinguishes exhaust and nozzle glow on fuel exhaustion with the lever still open', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = 1
    aircraft.controls.boost = true
    aircraft.step(1 / 60)
    const plume = aircraft.mesh.getObjectByName('afterburner')!
    expect(plume.visible).toBe(true)
    aircraft.fuel.remaining = 0
    aircraft.step(1 / 60)
    expect(aircraft.engineState.fuelAvailable).toBe(false)
    expect(aircraft.engineState.lever).toBe(1)
    expect(plume.visible).toBe(false)
    aircraft.mesh.traverse(obj => {
      if (obj instanceof Mesh && obj.material instanceof MeshStandardMaterial && obj.material.name === 'nozzleGlow') {
        expect(obj.material.emissiveIntensity).toBe(0)
      }
    })
    aircraft.dispose()
  })

  it('keeps the anti-collision beacon brief and hidden between flashes', () => {
    const model = createF35Model()
    const beacon = model.getObjectByName('antiCollisionBeacon') as Mesh
    expect(beacon).toBeTruthy()
    expect(antiCollisionBeaconOpacity(0)).toBe(0)
    expect(antiCollisionBeaconOpacity(18)).toBeCloseTo(1)
    expect(antiCollisionBeaconOpacity(80)).toBeGreaterThan(0)
    expect(antiCollisionBeaconOpacity(200)).toBe(0)
    expect(antiCollisionBeaconOpacity(1400)).toBe(0)
    expect(antiCollisionBeaconOpacity(18, true)).toBeCloseTo(.16)
    expect(antiCollisionBeaconOpacity(200, true)).toBeCloseTo(.16)
  })

  it('keeps exhaust Mach-diamond motion bounded and throttle driven', () => {
    expect(afterburnerDiamondPulse(0, 1000, false, 0)).toBeCloseTo(.9)
    expect(afterburnerDiamondPulse(0, 1000, false, 1)).toBeCloseTo(1)
    const low = afterburnerDiamondPulse(1, 1000, true, .25)
    const high = afterburnerDiamondPulse(1, 1000, true, 1)
    expect(low).toBeGreaterThan(.97)
    expect(low).toBeLessThan(1.03)
    expect(high).toBeGreaterThan(.9)
    expect(high).toBeLessThan(1.1)
  })

  it('respects reduced motion for the aircraft exhaust pulse', () => {
    const animated = new Aircraft()
    animated.position.set(0, 1000, 0)
    animated.controls.throttle = 1
    animated.controls.boost = true
    animated.step(0, 0)
    const baseLength = animated.mesh.getObjectByName('afterburner')!.scale.z
    animated.step(1 / 60, 37)
    expect(animated.mesh.getObjectByName('afterburner')!.scale.z).not.toBeCloseTo(baseLength, 3)

    const calm = new Aircraft()
    calm.position.set(0, 1000, 0)
    calm.controls.throttle = 1
    calm.controls.boost = true
    calm.setReducedMotion(true)
    calm.step(0, 0)
    const calmBaseLength = calm.mesh.getObjectByName('afterburner')!.scale.z
    calm.step(1 / 60, 37)
    expect(calm.mesh.getObjectByName('afterburner')!.scale.z).toBeCloseTo(calmBaseLength, 5)
  })

  it('scales afterburner length with the displayed engine-power percentage', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.boost = true
    const plume = aircraft.mesh.getObjectByName('afterburner')!

    aircraft.controls.throttle = 0.25
    aircraft.step(0)
    const quarterLength = plume.scale.z
    expect(plume.userData.powerPercent).toBe(25)

    aircraft.controls.throttle = 0.5
    aircraft.step(0)
    const halfLength = plume.scale.z
    expect(plume.userData.powerPercent).toBe(50)

    aircraft.controls.throttle = 1
    aircraft.step(0)
    expect(plume.userData.powerPercent).toBe(100)
    expect(plume.scale.z).toBeGreaterThan(halfLength)
    expect(halfLength).toBeGreaterThan(quarterLength)
    expect(plume.scale.z).toBeGreaterThan(2.8)
  })

  it('flares the exhaust petals with engine power and afterburner', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    const petal = aircraft.mesh.getObjectByName('nozzlePetal0')!

    aircraft.controls.throttle = 0.25
    aircraft.controls.boost = false
    aircraft.step(0)
    const militaryFlare = Math.hypot(petal.rotation.x, petal.rotation.y)

    aircraft.controls.throttle = 1
    aircraft.controls.boost = true
    aircraft.step(0)
    const afterburnerFlare = Math.hypot(petal.rotation.x, petal.rotation.y)

    expect(militaryFlare).toBeGreaterThan(0)
    expect(afterburnerFlare).toBeGreaterThan(militaryFlare)
    expect(afterburnerFlare).toBeLessThanOrEqual(0.12)
  })

  it('animates differential control surfaces from pitch, roll, and yaw input', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.pitch = .7
    aircraft.controls.roll = .5
    aircraft.controls.yaw = .6
    aircraft.step(0)

    const leftFlaperon = aircraft.mesh.getObjectByName('flaperonLeft')!
    const rightFlaperon = aircraft.mesh.getObjectByName('flaperonRight')!
    const leftTail = aircraft.mesh.getObjectByName('tailLeft')!
    const rightTail = aircraft.mesh.getObjectByName('tailRight')!
    expect(leftFlaperon.rotation.x).toBeLessThan(rightFlaperon.rotation.x)
    expect(leftTail.rotation.y).toBeGreaterThan(0)
    expect(rightTail.rotation.y).toBeGreaterThan(0)
    expect(rightTail.rotation.y).toBeCloseTo(leftTail.rotation.y)
    expect(aircraft.mesh.getObjectByName('CantedTail')!.rotation.y).toBe(0)

    aircraft.controls.pitch = 0
    aircraft.controls.roll = 0
    aircraft.controls.yaw = 0
    aircraft.step(0)
    expect(leftFlaperon.rotation.x).toBeCloseTo(0)
    expect(rightFlaperon.rotation.x).toBeCloseTo(0)
    expect(leftTail.rotation.y).toBeCloseTo(0)
    expect(rightTail.rotation.y).toBeCloseTo(0)
  })

  it('turns the nose right for positive yaw and left for negative yaw', () => {
    setContactHeightSampler(() => 0)
    const forward = (yaw: number): number => {
      const aircraft = new Aircraft()
      aircraft.position.set(0, 1000, 0)
      aircraft.velocity.set(0, 0, 120)
      aircraft.controls.yaw = yaw
      aircraft.step(1 / 60)
      return new Vector3(0, 0, 1).applyQuaternion(aircraft.orientation).x
    }

    expect(forward(-1)).toBeLessThan(0)
    expect(forward(1)).toBeGreaterThan(0)
  })

  it('turns the nose toward screen left on A and screen right on D (rear chase view)', () => {
    setContactHeightSampler(() => 0)
    // With the nose at +Z, port is +X, and the rear chase camera projects +X to screen left.
    type KeyListener = (event: { code: string; preventDefault(): void }) => void
    const listeners = new Map<string, KeyListener>()
    const target = {
      addEventListener(type: string, listener: KeyListener): void {
        listeners.set(type, listener)
      },
      removeEventListener(type: string): void {
        listeners.delete(type)
      },
    } as unknown as Window
    const input = new InputManager(target)
    const noseX = (code: string): number => {
      listeners.get('keydown')?.({ code, preventDefault() {} })
      const yaw = input.sampleWithDt(1 / 60).yaw
      listeners.get('keyup')?.({ code, preventDefault() {} })
      const aircraft = new Aircraft()
      aircraft.position.set(0, 1000, 0)
      aircraft.velocity.set(0, 0, 150)
      aircraft.controls.yaw = yaw
      for (let i = 0; i < 60; i++) aircraft.step(1 / 60)
      return new Vector3(0, 0, 1).applyQuaternion(aircraft.orientation).x
    }
    try {
      expect(noseX('KeyA')).toBeGreaterThan(0)
      expect(noseX('KeyD')).toBeLessThan(0)
    } finally {
      input.dispose()
    }
  })

  it('gently trims pitch and bank only when stability assist is enabled', () => {
    const initial = new Quaternion().setFromEuler(new Euler(-0.34, 0, -0.42, 'XYZ'))
    const assisted = new Aircraft()
    assisted.position.set(0, 1000, 0)
    assisted.velocity.set(0, 0, 200)
    assisted.orientation.copy(initial)
    assisted.controls.stabilityAssist = true

    const unassisted = new Aircraft()
    unassisted.position.set(0, 1000, 0)
    unassisted.velocity.set(0, 0, 200)
    unassisted.orientation.copy(initial)

    const initialForward = new Vector3(0, 0, 1).applyQuaternion(initial)
    const initialRight = new Vector3(1, 0, 0).applyQuaternion(initial)
    for (let i = 0; i < 90; i++) {
      assisted.step(1 / 60)
      unassisted.step(1 / 60)
    }

    const assistedForward = new Vector3(0, 0, 1).applyQuaternion(assisted.orientation)
    const assistedRight = new Vector3(1, 0, 0).applyQuaternion(assisted.orientation)
    const unassistedForward = new Vector3(0, 0, 1).applyQuaternion(unassisted.orientation)
    const unassistedRight = new Vector3(1, 0, 0).applyQuaternion(unassisted.orientation)
    expect(Math.abs(assistedForward.y)).toBeLessThan(Math.abs(initialForward.y))
    expect(Math.abs(assistedRight.y)).toBeLessThan(Math.abs(initialRight.y))
    expect(Math.abs(assistedForward.y)).toBeLessThan(Math.abs(unassistedForward.y))
    expect(Math.abs(assistedRight.y)).toBeLessThan(Math.abs(unassistedRight.y))
  })

  it('keeps clear air steady and bounds storm turbulence in airborne flight', () => {
    setContactHeightSampler(() => 0)
    const calm = new Aircraft()
    const storm = new Aircraft()
    calm.position.set(0, 1000, 0)
    storm.position.set(0, 1000, 0)
    calm.velocity.set(0, 0, 200)
    storm.velocity.set(0, 0, 200)
    storm.setWeatherGust(1)

    calm.step(1 / 60)
    storm.step(1 / 60)
    expect(calm.angularVelocity.length()).toBeCloseTo(0, 6)
    expect(storm.angularVelocity.length()).toBeGreaterThan(0)

    for (let i = 0; i < 180; i++) storm.step(1 / 60)
    expect(Number.isFinite(storm.angularVelocity.length())).toBe(true)
    expect(storm.angularVelocity.length()).toBeLessThan(1.5)

    storm.setWeatherGust(0)
    expect(storm.weatherGust).toBe(0)
    storm.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    expect(storm.weatherGust).toBe(0)
  })

  it('applies approach-scale crosswind in the air without changing ground steering', () => {
    setContactHeightSampler(() => 0)
    const approach = new Aircraft()
    approach.position.set(0, 120, 0)
    approach.velocity.set(0, 0, 48)
    approach.setWeatherWind(20, 0)
    for (let i = 0; i < 60; i++) approach.step(1 / 60)
    expect(approach.position.x).toBeGreaterThan(0.25)
    expect(approach.weatherWindX).toBe(20)

    const runway = new Aircraft()
    runway.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    runway.velocity.set(0, 0, 40)
    runway.setWeatherWind(40, 0)
    runway.step(1 / 60)
    expect(Math.abs(runway.position.x)).toBeLessThan(0.01)

    runway.setWeatherWind(Number.POSITIVE_INFINITY, Number.NaN)
    expect(runway.weatherWindX).toBe(0)
    expect(runway.weatherWindZ).toBe(0)
  })

  it('reduces runway grip for precipitation without leaving the forgiving envelope', () => {
    expect(runwayGripForWeather(0, 0)).toBe(1)
    expect(runwayGripForWeather(1, 0)).toBeCloseTo(0.86, 6)
    expect(runwayGripForWeather(0, 1)).toBeCloseTo(0.76, 6)
    expect(runwayGripForWeather(Number.NaN, Number.POSITIVE_INFINITY)).toBe(1)

    setContactHeightSampler(() => 0)
    const dry = new Aircraft()
    const wet = new Aircraft()
    dry.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    wet.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    dry.velocity.set(0, 0, 40)
    wet.velocity.set(0, 0, 40)
    dry.controls.airbrake = true
    wet.controls.airbrake = true
    wet.setWeatherSurface(1, 0)
    dry.step(1 / 60)
    wet.step(1 / 60)
    expect(wet.weatherSurfaceGrip).toBeCloseTo(0.86, 6)
    expect(wet.velocity.length()).toBeGreaterThan(dry.velocity.length())

    wet.reset({ x: 0, y: 1.4, z: 0, yaw: 0 })
    expect(wet.weatherSurfaceGrip).toBe(1)
  })

  it('disposes replaced procedural model resources exactly once', () => {
    const model = createF35Model()
    const body = model.getObjectByName('BlendedFuselage') as Mesh
    const geometryDispose = vi.spyOn(body.geometry, 'dispose')
    const material = body.material as MeshStandardMaterial
    const materialDispose = vi.spyOn(material, 'dispose')

    disposeAircraftObject(model)

    expect(geometryDispose).toHaveBeenCalledTimes(1)
    expect(materialDispose).toHaveBeenCalledTimes(1)
    expect(model.children).toHaveLength(0)
  })

  describe('optional model response', () => {
    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    it.each([
      [404, 'text/plain', 'missing'],
      [200, 'text/html; charset=utf-8', '<!doctype html><title>Blackout</title>'],
      [200, 'application/octet-stream', '  <html>fallback</html>'],
      [200, 'application/octet-stream', ''],
    ] as const)('keeps the procedural model without parsing %i %s', async (status, type, body) => {
      const fetchModel = vi.fn(async () => new Response(body, { status, headers: { 'Content-Type': type } }))
      vi.stubGlobal('fetch', fetchModel)
      const parse = vi.spyOn(GLTFLoader.prototype, 'parse')
      const aircraft = new Aircraft()
      const original = aircraft.mesh.getObjectByName('model')
      await expect(aircraft.tryLoadModel()).resolves.toBe(false)
      expect(fetchModel).toHaveBeenCalledTimes(1)
      expect(parse).not.toHaveBeenCalled()
      expect(aircraft.mesh.getObjectByName('model')).toBe(original)
      expect(aircraft.usingPlaceholder).toBe(true)
      aircraft.dispose()
    })

    it.each(['glb', 'gltf'])('resolves relative assets and installs a parsed %s scene', async format => {
      // No external model ships here. Parse an empty GLB and supply the existing
      // procedural geometry at the parser boundary for the replacement check.
      const json = new TextEncoder().encode('{"asset":{"version":"2.0"},"scenes":[{}],"scene":0} ')
      const binary = new ArrayBuffer(20 + json.length)
      new Uint32Array(binary, 0, 5).set([0x46546c67, 2, binary.byteLength, json.length, 0x4e4f534a])
      new Uint8Array(binary, 20).set(json)
      const data = format === 'glb' ? binary : json.buffer
      const fetchModel = vi.fn(async () => new Response(data))
      vi.stubGlobal('fetch', fetchModel)
      const parse = GLTFLoader.prototype.parseAsync
      const parsed = vi.spyOn(GLTFLoader.prototype, 'parseAsync').mockImplementationOnce(async function (
        this: GLTFLoader, bytes, path,
      ) {
        const result = await parse.call(this, bytes, path)
        result.scene.add(createF35Model())
        return result
      })
      const aircraft = new Aircraft()
      const original = aircraft.mesh.getObjectByName('model')
      await expect(aircraft.tryLoadModel('/custom/optional.' + format)).resolves.toBe(true)
      expect(fetchModel).toHaveBeenCalledTimes(1)
      expect(parsed).toHaveBeenCalledWith(data, '/custom/')
      expect(aircraft.mesh.getObjectByName('model')).not.toBe(original)
      expect(aircraft.usingPlaceholder).toBe(false)
      aircraft.dispose()
    })
  })

  it('cancels optional model hydration after aircraft disposal', async () => {
    const aircraft = new Aircraft()
    aircraft.dispose()

    await expect(aircraft.tryLoadModel('/models/late.glb')).resolves.toBe(false)
    expect(aircraft.mesh.children).toHaveLength(0)
  })

  it('ignores late lifecycle calls after idempotent disposal', () => {
    const aircraft = new Aircraft()
    aircraft.dispose()
    aircraft.dispose()

    expect(() => {
      aircraft.reset({ x: 20, y: 80, z: -40, yaw: 1 })
      aircraft.capturePrevious()
      aircraft.present(0.5)
      aircraft.snapDisplay(1200)
      aircraft.step(1 / 60, 1216)
      aircraft.crash()
      aircraft.markLanded()
      aircraft.clearLanded()
      aircraft.syncMesh()
      aircraft.setNightReadability(0)
    }).not.toThrow()
    expect(aircraft.mesh.children).toHaveLength(0)
    expect(aircraft.onGround).toBe(false)
    expect(aircraft.status).toBe('ok')
  })

  it('caches visual nodes instead of searching the model every physics step', () => {
    const aircraft = new Aircraft()
    const lookup = vi.spyOn(aircraft.mesh, 'getObjectByName')
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = 0.7
    aircraft.step(1 / 60)

    expect(lookup).not.toHaveBeenCalled()
  })

  it('uses the supplied frame timestamp for presentation animation', () => {
    const aircraft = new Aircraft()
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = 0.8
    aircraft.step(1 / 60, 1400)

    const beacon = aircraft.mesh.getObjectByName('antiCollisionBeacon')!
    const firstOpacity = (beacon as Mesh).material as MeshBasicMaterial
    expect(firstOpacity.opacity).toBeCloseTo(0)

    aircraft.step(1 / 60, 1418)
    expect((beacon as Mesh).material as MeshBasicMaterial).toBe(firstOpacity)
    expect(firstOpacity.opacity).toBeGreaterThan(0)
  })
})

it('shows longer dry exhaust at cruise and full power, with larger nitro', () => {
  const aircraft = new Aircraft()
  try {
    aircraft.position.set(0, 1000, 0)
    aircraft.controls.throttle = .45; aircraft.controls.boost = false; aircraft.step(0)
    const plume = aircraft.mesh.getObjectByName('afterburner')!
    expect(plume.visible).toBe(true)
    expect(plume.scale.z).toBeCloseTo(.12 + .45 ** .82 * 1.4)
    expect(plume.scale.x).toBeLessThan(.65)
    const cruiseLength = plume.scale.z
    aircraft.controls.throttle = 1; aircraft.step(0)
    expect(plume.scale.z * 3).toBeCloseTo(4.56)
    expect(plume.scale.z).toBeGreaterThan(cruiseLength)
    const dryLength = plume.scale.z
    const core = plume.getObjectByName('abCore') as Mesh
    expect((core.material as MeshBasicMaterial).opacity).toBeCloseTo(.62)
    aircraft.controls.boost = true; aircraft.step(0)
    expect(plume.scale.z * 3).toBeCloseTo(10.56)
    expect(plume.scale.z).toBeGreaterThan(dryLength * 2)
  } finally { aircraft.dispose() }
})

it('keeps the display pose finite when the interpolation alpha is malformed', () => {
  const aircraft = new Aircraft()
  try {
    aircraft.position.set(10, 100, -20)
    aircraft.capturePrevious()
    aircraft.position.set(12, 102, -18)
    aircraft.present(Number.NaN)
    expect(aircraft.displayPosition.toArray().every(Number.isFinite)).toBe(true)
    expect(aircraft.displayPosition.toArray()).toEqual([12, 102, -18])
    aircraft.present(Number.POSITIVE_INFINITY)
    expect(aircraft.displayPosition.toArray()).toEqual([12, 102, -18])
  } finally { aircraft.dispose() }
})
