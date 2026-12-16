import { afterEach, describe, expect, it, vi } from 'vitest'
import { Quaternion, Scene, Vector3 } from 'three'
import { createRacer } from '../rebuild/racer'
import {
  cameraBoostOffset,
  cameraBoostOffsetInto,
  cameraBankAngle,
  stableBank,
  cameraFarForQuality,
  cameraShakeOffset,
  cameraShakeOffsetInto,
  cameraOcclusionSampleCount,
  cameraModeCue,
  cameraViewportAspect,
  CAMERA_FAR,
  cameraRelativeBearing,
  CameraSystem,
  resolveExternalSpeedFraming,
  resolveExternalSpeedFramingInto,
  TOUCHDOWN_IMPULSE,
} from '../src/camera/CameraSystem'
import { CAMERA_MODES } from '../src/core/types'
import {
  cameraMinY,
  createGroundHeightCache,
  sampleGroundHeightCached,
  setGroundHeightSampler,
} from '../src/world/ground'

describe('external camera framing', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setGroundHeightSampler(null)
  })

  it('crosses vertical in orbit without a half-turn cut and tracks ordinary heading wrap', () => {
    const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('window', target)
    const rig = new CameraSystem({ ...target, style: {} } as unknown as HTMLCanvasElement)
    const jet = createRacer()
    jet.position.y=20000
    rig.smoothTurns=true
    const x=new Vector3(1,0,0), y=new Vector3(0,1,0)
    try {
      for(const axis of [y,x]){
        jet.orientation.identity()
        rig.setMode('orbit',jet)
        rig.update(jet,1/60)
        let peak=0
        for(let degree=1;degree<=270;degree++){
          const before=rig.camera.quaternion.clone()
          jet.orientation.setFromAxisAngle(axis,Math.min(axis===y?190:180,degree)*Math.PI/180)
          rig.update(jet,1/60)
          peak=Math.max(peak,before.angleTo(rig.camera.quaternion))
        }
        expect(peak*180/Math.PI).toBeLessThan(4)
        expect(rig.camera.position.z).toBeGreaterThan(12)
      }
    }finally{rig.dispose()}
  })
  it('eases sharp chase turns within six degrees, follows roll and resets on switch', () => {
    const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('window', target)
    const rig = new CameraSystem({ ...target, style: {} } as unknown as HTMLCanvasElement)
    const jet = createRacer()
    try {
      jet.position.set(0, 15000, 0)
      rig.smoothTurns = true
      rig.setMode('chase', jet)
      rig.update(jet, .016)
      jet.orientation.setFromAxisAngle(new Vector3(0, 1, 0), 1)
      rig.update(jet, .016)
      const early = rig.camera.quaternion.clone()
      for (let i = 0; i < 40; i++) rig.update(jet, .016)
      expect(early.angleTo(rig.camera.quaternion)).toBeGreaterThan(.08)
      expect(early.angleTo(rig.camera.quaternion)).toBeLessThan(.106)
      jet.orientation.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), .7))
      rig.update(jet, .016)
      expect(rig.camera.up.angleTo(new Vector3(0, 1, 0).applyQuaternion(jet.orientation))).toBeLessThan(.001)
      rig.steeringLean=.7
      rig.update(jet,.016)
      expect(rig.camera.up.angleTo(new Vector3(0,1,0))).toBeCloseTo(.7*.24,4)
      rig.steeringLean=0
      rig.setMode('orbit', jet)
      jet.orientation.identity()
      rig.setMode('chase', jet)
      expect(rig.camera.position.x).toBeCloseTo(0, 5)
    } finally { rig.dispose() }
  })

  it('reveals the burner only during boost and restores dry chase framing', () => {
    const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('window', target)
    const cameras = new CameraSystem({ ...target, style: {} } as unknown as HTMLCanvasElement)
    const aircraft = createRacer()
    try {
      aircraft.position.set(0, 15000, 0)
      cameras.setMode('chase', aircraft)
      const dry = cameras.camera.position.distanceTo(aircraft.displayPosition)
      aircraft.engineState.afterburnerActive = true; for (let i = 0; i < 240; i++) cameras.update(aircraft, 1 / 60)
      expect(cameras.camera.position.distanceTo(aircraft.displayPosition)).toBeGreaterThan(dry + 9)
      aircraft.engineState.afterburnerActive = false; for (let i = 0; i < 240; i++) cameras.update(aircraft, 1 / 60)
      expect(cameras.camera.position.distanceTo(aircraft.displayPosition)).toBeCloseTo(dry, 1)
      cameras.setMode('orbit', aircraft)
      const orbit = cameras.camera.position.clone()
      aircraft.engineState.afterburnerActive = true; for (let i = 0; i < 240; i++) cameras.update(aircraft, 1 / 60)
      expect(cameras.camera.position.distanceTo(orbit)).toBeLessThan(.2)
    } finally { cameras.dispose() }
  })

  it('ends middle drag when capture or focus is lost, without accepting another pointer', () => {
    const win = new EventTarget(), held = new Set<number>()
    vi.stubGlobal('window', win)
    const canvas = Object.assign(new EventTarget(), {
      style: { cursor: 'crosshair' },
      setPointerCapture: (id: number) => held.add(id),
      hasPointerCapture: (id: number) => held.has(id),
      releasePointerCapture: (id: number) => held.delete(id),
    })
    const cameras = new CameraSystem(canvas as unknown as HTMLCanvasElement)
    const emit = (target: EventTarget, type: string, pointerId: number, button = 1, buttons = 4) =>
      target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId, button, buttons, clientX: 70, clientY: 50 }))
    const start = () => {
      emit(canvas, 'pointerdown', 7)
      expect(canvas.style.cursor).toBe('grabbing')
      expect(held.has(7)).toBe(true)
    }
    try {
      start()
      emit(canvas, 'lostpointercapture', 8)
      emit(win, 'pointerup', 8, 1, 0)
      expect(canvas.style.cursor).toBe('grabbing')
      held.delete(7)
      emit(canvas, 'lostpointercapture', 7)
      expect(canvas.style.cursor).toBe('crosshair')
      start()
      win.dispatchEvent(new Event('blur'))
      expect(canvas.style.cursor).toBe('crosshair')
      expect(held.size).toBe(0)
      start()
      emit(win, 'pointercancel', 7, -1)
      expect(canvas.style.cursor).toBe('crosshair')
      expect(held.size).toBe(0)
      start()
    } finally {
      cameras.dispose()
    }
    expect(canvas.style.cursor).toBe('crosshair')
    expect(held.size).toBe(0)
  })

  it('toggles between chase, wide orbit, and cockpit views', () => {
    expect(CAMERA_MODES).toEqual(['chase', 'orbit', 'cockpit'])
    expect(cameraModeCue('chase')).toBe('EXTERNAL VIEW')
    expect(cameraModeCue('orbit')).toBe('ORBIT VIEW')
    expect(cameraModeCue('cockpit')).toBe('COCKPIT VIEW')
  })

  it('shrinks the external frustum with the Low terrain envelope', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    try {
      expect(cameras.camera.far).toBe(CAMERA_FAR)
      expect(cameraFarForQuality('low')).toBeLessThan(CAMERA_FAR)
      cameras.setRenderQuality('low')
      expect(cameras.camera.far).toBe(cameraFarForQuality('low'))
      cameras.setRenderQuality('high')
      expect(cameras.camera.far).toBe(CAMERA_FAR)
      cameras.setRenderQuality('ultra' as never)
      expect(cameras.camera.far).toBe(cameraFarForQuality('balanced'))
      expect((cameras as unknown as { renderQuality: string }).renderQuality).toBe('balanced')
    } finally {
      cameras.dispose()
    }
  })

  it('keeps the orbit view wide and horizon-stable', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15_000, 0)

    cameras.setMode('orbit', aircraft)
    expect(cameras.mode).toBe('orbit')
    expect(cameras.camera.fov).toBe(57)
    expect(cameras.camera.position.distanceTo(aircraft.displayPosition)).toBeGreaterThan(25)
    expect(cameras.camera.up.y).toBe(1)

    cameras.setMode('cockpit', aircraft)
    expect(cameras.camera.fov).toBe(74)
    cameras.dispose()
  })

  it('keeps orbit locked directly behind and chase rigid at every zoom through a level yaw sweep', () => {
    const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('window', target)
    const fly = (mode: 'chase' | 'orbit', distance?: number) => {
      const cameras = new CameraSystem({ ...target, style: {} } as unknown as HTMLCanvasElement)
      const aircraft = createRacer()
      try {
        aircraft.position.set(0, 3000, 0)
        cameras.setMode(mode, aircraft); cameras.update(aircraft, 1 / 60)
        if (distance) (cameras as unknown as { distance: number }).distance = distance
        let worstBearing = 0
        let worstUp = 0
        for (let f = 1; f <= 300; f++) {
          const t = f / 60
          const turn = t > .5 && t <= 2 ? 1 : t > 2 && t <= 3.5 ? -1 : 0
          aircraft.mesh.rotation.set(0, aircraft.mesh.rotation.y + turn / 60, 0, 'YXZ')
          aircraft.velocity.set(0, 0, 180).applyQuaternion(aircraft.orientation)
          aircraft.position.addScaledVector(aircraft.velocity, 1 / 60)
          cameras.update(aircraft, 1 / 60)
          const back = new Vector3(0, 0, -1).applyQuaternion(aircraft.displayOrientation).setY(0).normalize()
          const toCam = cameras.camera.position.clone().sub(aircraft.displayPosition).setY(0).normalize()
          worstBearing = Math.max(worstBearing, Math.abs(Math.atan2(back.x * toCam.z - back.z * toCam.x, back.dot(toCam))))
          if (mode === 'chase') worstUp = Math.max(worstUp, cameras.camera.up.distanceTo(new Vector3(0, 1, 0).applyQuaternion(aircraft.displayOrientation)))
          else worstUp = Math.max(worstUp, Math.abs(cameras.camera.up.y - 1))
        }
        return { worstBearing, worstUp }
      } finally { cameras.dispose() }
    }
    for (const distance of [undefined, 19, 24]) {
      const chase = fly('chase', distance)
      expect(chase.worstBearing).toBeLessThan(1e-3)
      expect(chase.worstUp).toBe(0)
    }
    const orbit = fly('orbit')
    expect(orbit.worstBearing).toBeLessThan(1e-3)
    expect(orbit.worstUp).toBe(0)
  })

  it('opens behind and a bit above the jet after a cockpit toggle', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)

    cameras.setMode('chase', aircraft)
    const state = cameras as unknown as { yaw: number; pitch: number; distance: number }
    state.yaw = -0.72
    state.pitch = 0.41
    state.distance = 27

    cameras.setMode('cockpit', aircraft)
    expect(cameras.camera.fov).toBe(74)
    cameras.setMode('chase', aircraft)

    expect(state.yaw).toBeCloseTo(0)
    expect(state.pitch).toBeCloseTo(0.2)
    expect(state.distance).toBeCloseTo(14)
    expect(cameras.camera.fov).toBe(60)
    cameras.setMode('orbit', aircraft)
    expect(state.yaw).toBeCloseTo(0)
    expect(state.pitch).toBeCloseTo(0.34)
    cameras.dispose()
  })

  it('seeds the external rig immediately when an aircraft is supplied', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)

    cameras.setMode('chase', aircraft)

    expect(cameras.camera.position.distanceTo(aircraft.displayPosition)).toBeGreaterThan(5)
    expect(cameras.camera.position.y).toBeGreaterThan(aircraft.displayPosition.y - 1)
    cameras.dispose()
  })

  it('holds a three-quarter title showcase until gameplay resets the rig', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)

    cameras.setMode('chase', aircraft)
    cameras.setTitleFraming(aircraft)
    const showcaseYaw = (cameras as unknown as { yaw: number }).yaw
    expect(showcaseYaw).toBeCloseTo(0.55)

    for (let i = 0; i < 600; i++) cameras.update(aircraft, 1 / 60)
    expect((cameras as unknown as { yaw: number }).yaw).toBeCloseTo(showcaseYaw)

    cameras.setMode('chase', aircraft)
    expect((cameras as unknown as { yaw: number }).yaw).toBeCloseTo(0)
    cameras.dispose()
  })

  it('keeps the depth range tight around the streamed world', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)

    expect(cameras.camera.far).toBe(CAMERA_FAR)
    expect(cameras.camera.far).toBeGreaterThan(33_600)
    expect(cameras.camera.far).toBeLessThan(55_000)
    cameras.dispose()
  })

  it('keeps malformed viewport sizes out of the projection matrix', () => {
    expect(cameraViewportAspect(1280, 720)).toBeCloseTo(1280 / 720)
    expect(cameraViewportAspect(0, 0)).toBe(1)
    expect(cameraViewportAspect(Number.NaN, 720)).toBeCloseTo(1 / 720)
    expect(cameraViewportAspect(1280, Infinity)).toBeCloseTo(1280)
  })

  it('keeps the aircraft readable at maximum speed', () => {
    const framing = resolveExternalSpeedFraming(17, 60, 10, 1)
    expect(framing.distance).toBeCloseTo(19.38)
    expect(framing.fov).toBe(66)
    expect(framing.lookLeadLimit).toBe(10)
  })

  it('scales high-speed external framing without changing the base envelope', () => {
    const standard = resolveExternalSpeedFraming(17, 60, 10, 1, 24, 1)
    const subtle = resolveExternalSpeedFraming(17, 60, 10, 1, 24, 0.55)
    const wide = resolveExternalSpeedFraming(17, 60, 10, 1, 24, 1.35)
    expect(subtle.fov).toBeLessThan(standard.fov)
    expect(wide.fov).toBeGreaterThan(standard.fov)
    expect(subtle.distance).toBeLessThan(standard.distance)
    expect(wide.distance).toBeGreaterThan(standard.distance)
    expect(resolveExternalSpeedFraming(17, 60, 10, 0, 24, 1.35)).toEqual({
      distance: 17,
      fov: 60,
      lookLeadLimit: 4.5,
    })
  })

  it('rolls the chase horizon with the jet without dumping it on its side', () => {
    const identity = new Quaternion()
    expect(cameraBankAngle(identity)).toBeCloseTo(0)
    const banked = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
    expect(cameraBankAngle(banked, 0.14)).toBeCloseTo(-0.14)
    expect(cameraBankAngle(banked, 0)).toBeCloseTo(0)
    const rolled = cameraBankAngle(banked)
    expect(rolled).toBeLessThan(-0.45)
    expect(rolled).toBeGreaterThan(-Math.PI / 3)
    expect(cameraBankAngle(banked, Number.NaN)).toBeCloseTo(rolled)
  })

  it('keeps close chase rigs cheap while preserving full long-sightline coverage', () => {
    expect(cameraOcclusionSampleCount(6)).toBe(6)
    expect(cameraOcclusionSampleCount(10)).toBe(6)
    expect(cameraOcclusionSampleCount(10.01)).toBe(8)
    expect(cameraOcclusionSampleCount(22)).toBe(8)
    expect(cameraOcclusionSampleCount(22.01)).toBe(10)
    expect(cameraOcclusionSampleCount(Number.NaN)).toBe(10)
    expect(cameraOcclusionSampleCount(16, 'ultra' as never)).toBe(8)
  })

  it('uses a smaller bounded occlusion budget on Low', () => {
    expect(cameraOcclusionSampleCount(6, 'low')).toBe(4)
    expect(cameraOcclusionSampleCount(16, 'low')).toBe(5)
    expect(cameraOcclusionSampleCount(40, 'low')).toBe(6)
  })

  it('computes camera-local navigation bearings without matrix refreshes', () => {
    const camera = new Vector3(0, 10, 0)
    const target = new Vector3(100, 40, 0)
    expect(cameraRelativeBearing(camera, new Quaternion(), target)).toBeCloseTo(Math.PI / 2)

    const yawed = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2)
    expect(cameraRelativeBearing(camera, yawed, target)).toBeCloseTo(0)
  })

  it('keeps cockpit gate cues aligned with the camera projection', () => {
    const noseFlip = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)
    const rightWingTarget = new Vector3(100, 0, 0)
    // CockpitMode applies the 180° nose flip because Three.js cameras look -Z.
    // A target on the airframe +X side therefore projects to screen-left.
    expect(cameraRelativeBearing(new Vector3(), noseFlip, rightWingTarget))
      .toBeCloseTo(-Math.PI / 2)
  })

  it('clamps invalid speed input into the designed envelope', () => {
    const stopped = resolveExternalSpeedFraming(17, 60, 10, -1)
    const overspeed = resolveExternalSpeedFraming(17, 60, 10, 2)
    expect(stopped).toEqual({ distance: 17, fov: 60, lookLeadLimit: 4.5 })
    expect(overspeed.distance).toBeCloseTo(19.38)
    expect(overspeed.fov).toBe(66)
    expect(overspeed.lookLeadLimit).toBe(10)
  })

  it('contains malformed camera telemetry without emitting non-finite framing', () => {
    const framing = resolveExternalSpeedFraming(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, Number.NaN)
    expect(framing).toEqual({ distance: 17, fov: 60, lookLeadLimit: 4.5 })

    expect(cameraRelativeBearing(
      new Vector3(Number.NaN, 0, 0),
      new Quaternion(),
      new Vector3(),
    )).toBe(0)
    expect(cameraBankAngle(new Quaternion(Number.NaN, 0, 0, 1))).toBe(0)
    expect(cameraShakeOffset(Number.NaN, Number.NaN)).toEqual({ x: 0, y: 0, z: 0 })
    expect(cameraBoostOffset(Number.NaN, Number.NaN)).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('fills camera envelopes into caller-owned records', () => {
    const framing = { distance: 0, fov: 0, lookLeadLimit: 0 }
    const shake = { x: 0, y: 0, z: 0 }
    expect(resolveExternalSpeedFramingInto(framing, 17, 60, 10, .75)).toBe(framing)
    expect(framing).toEqual(resolveExternalSpeedFraming(17, 60, 10, .75))
    expect(cameraShakeOffsetInto(shake, .8, 1)).toBe(shake)
    expect(shake).toEqual(cameraShakeOffset(.8, 1))
  })

  it('keeps speed stretch inside the configured zoom envelope', () => {
    const framing = resolveExternalSpeedFraming(32, 60, 10, 1, 32)
    expect(framing.distance).toBe(32)
  })

  it('uses bounded smooth impact shake instead of white-noise offsets', () => {
    const first = cameraShakeOffset(0.8, 1)
    const next = cameraShakeOffset(0.82, 1)
    expect(first.x).toBeGreaterThanOrEqual(-2.4)
    expect(first.x).toBeLessThanOrEqual(2.4)
    expect(first.y).toBeGreaterThanOrEqual(-1.6)
    expect(first.y).toBeLessThanOrEqual(1.6)
    expect(first.z).toBeGreaterThanOrEqual(-2.4)
    expect(first.z).toBeLessThanOrEqual(2.4)
    expect(Math.hypot(next.x - first.x, next.y - first.y, next.z - first.z)).toBeLessThan(.25)
  })

  it('keeps afterburner sway tiny, smooth, and caller-owned', () => {
    const first = cameraBoostOffset(.8, 1)
    const next = cameraBoostOffset(.82, 1)
    const target = { x: 0, y: 0, z: 0 }
    expect(Math.abs(first.x)).toBeLessThanOrEqual(.028)
    expect(Math.abs(first.y)).toBeLessThanOrEqual(.016)
    expect(Math.abs(first.z)).toBeLessThanOrEqual(.035)
    expect(Math.hypot(next.x - first.x, next.y - first.y, next.z - first.z)).toBeLessThan(.01)
    expect(cameraBoostOffsetInto(target, .8, 1)).toBe(target)
    expect(target).toEqual(first)
  })

  it('keeps touchdown feedback below the crash shake envelope', () => {
    expect(TOUCHDOWN_IMPULSE).toBeGreaterThan(0)
    expect(TOUCHDOWN_IMPULSE).toBeLessThanOrEqual(0.2)
  })

  it('suppresses camera shake when reduced motion is enabled', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)
    cameras.setReducedMotion(true)
    cameras.update(aircraft, 0)
    const before = cameras.camera.position.clone()
    cameras.impulse(1)
    cameras.update(aircraft, 0)
    expect(cameras.prefersReducedMotion).toBe(true)
    expect(cameras.camera.position).toEqual(before)
    cameras.dispose()
  })

  it('normalizes reduced-motion input and ignores late updates after disposal', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)

    cameras.setReducedMotion('true' as never)
    expect(cameras.prefersReducedMotion).toBe(false)
    cameras.setReducedMotion(true)
    expect(cameras.prefersReducedMotion).toBe(true)
    cameras.dispose()
    cameras.setReducedMotion(false)
    expect(cameras.prefersReducedMotion).toBe(true)
  })

  it('attaches and detaches the camera so camera children render safely', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const scene = new Scene()

    cameras.attachToScene(scene)
    expect(cameras.camera.parent).toBe(scene)
    cameras.dispose()
    cameras.dispose()
    cameras.attachToScene(scene)
    expect(cameras.camera.parent).toBeNull()
  })

  it('follows aircraft translation without accumulating speed lag', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    // Test tracking above even the new alpine terrain, not ground avoidance.
    aircraft.position.set(0, 15000, 0)
    cameras.update(aircraft, 1 / 60)
    const initialOffset = cameras.camera.position.clone().sub(aircraft.displayPosition)

    aircraft.position.z += 500
    cameras.update(aircraft, 1 / 60)
    const movedOffset = cameras.camera.position.clone().sub(aircraft.displayPosition)

    expect(movedOffset.distanceTo(initialOffset)).toBeLessThan(0.01)
    expect(movedOffset.length()).toBeLessThan(25)
    cameras.dispose()
  })

  it('does not probe ground occlusion while the frame is frozen', () => {
    let samples = 0
    setGroundHeightSampler(() => {
      samples++
      return 0
    })
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)
    cameras.update(aircraft, 1 / 60)
    cameras.update(aircraft, 1 / 60)
    const beforeFrozen = samples

    cameras.update(aircraft, 0)
    expect(samples).toBe(beforeFrozen)
    cameras.dispose()
  })

  it('uses render time for camera auto-return instead of a wall-clock read', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)

    cameras.update(aircraft, 1 / 60)
    ;(cameras as unknown as { yaw: number }).yaw = 0.9
    cameras.update(aircraft, 1 / 60)
    expect((cameras as unknown as { yaw: number }).yaw).toBeCloseTo(0.9)

    for (let i = 0; i < 420; i++) cameras.update(aircraft, 1 / 60)
    expect((cameras as unknown as { yaw: number }).yaw).toBeLessThan(0.9)
    cameras.dispose()
  })

  it('keeps the external camera where the pilot left it when auto-return is disabled', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15_000, 0)
    cameras.setAutoReturnEnabled(false)
    cameras.update(aircraft, 1 / 60)
    ;(cameras as unknown as { yaw: number }).yaw = 0.9
    cameras.update(aircraft, 1 / 60)
    for (let i = 0; i < 720; i++) cameras.update(aircraft, 1 / 60)
    expect((cameras as unknown as { yaw: number }).yaw).toBeCloseTo(0.9)
    expect(cameras.autoReturnPreferenceEnabled).toBe(false)
    cameras.dispose()
  })

  it('suppresses cinematic camera motion while retaining the external rig', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15_000, 0)
    cameras.setCameraEffectsEnabled(false)
    cameras.impulse(1)
    cameras.setStormBuffet(1)
    cameras.update(aircraft, 1 / 60)
    const first = cameras.camera.position.clone()
    cameras.update(aircraft, 1 / 60)
    expect(cameras.camera.position).toEqual(first)
    expect(cameras.cameraEffectsAreEnabled).toBe(false)
    cameras.dispose()
  })

  it('clamps external look sensitivity without affecting cockpit mode', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    expect(cameras.setLookSensitivity(0.009)).toBeCloseTo(0.009)
    expect(cameras.lookSensitivity).toBeCloseTo(0.009)
    expect(cameras.setLookSensitivity(-1)).toBeCloseTo(0.0015)
    expect(cameras.setLookSensitivity(Number.NaN)).toBeCloseTo(0.005)
    cameras.setMode('cockpit')
    expect(cameras.lookSensitivity).toBeCloseTo(0.005)
    cameras.dispose()
  })

  it('clamps the live speed-framing scale to a finite envelope', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    expect(cameras.setSpeedFramingScale(1.35)).toBeCloseTo(1.35)
    expect(cameras.speedFramingScaleValue).toBeCloseTo(1.35)
    expect(cameras.setSpeedFramingScale(-1)).toBe(0)
    expect(cameras.setSpeedFramingScale(Number.NaN)).toBe(1)
    cameras.dispose()
  })

  it('keeps impact and boost camera effects above the terrain floor', () => {
    setGroundHeightSampler(() => 10)
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 12, 0)

    // The first update initializes the mode. Force a steep low-altitude rig
    // so the post-effect clamp is exercised at the edge of the terrain.
    cameras.update(aircraft, 1 / 60)
    ;(cameras as unknown as { pitch: number }).pitch = -1.4
    cameras.impulse(1)

    const floor = cameraMinY(0, 0, 1.15)
    let lowest = Number.POSITIVE_INFINITY
    for (let i = 0; i < 24; i++) {
      cameras.update(aircraft, 1 / 60)
      lowest = Math.min(lowest, cameras.camera.position.y)
    }

    expect(lowest).toBeGreaterThanOrEqual(floor - 1e-6)
    cameras.dispose()
  })

  it('stops the external rig before a loaded obstacle on the sightline', () => {
    setGroundHeightSampler(() => 0)
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 20, 0)
    cameras.setObstacleSampler((_x, _y, z) => z < -8)
    cameras.setMode('chase', aircraft)

    expect(cameras.camera.position.z).toBeGreaterThan(-8)
    cameras.dispose()
  })

  it('eases occlusion recovery instead of snapping through a cleared obstacle', () => {
    setGroundHeightSampler(() => 0)
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 20, 0)
    let blocked = true
    cameras.setObstacleSampler(() => blocked)
    cameras.setMode('chase', aircraft)
    cameras.update(aircraft, 1 / 60)

    const blockedDistance = cameras.camera.position.distanceTo(aircraft.displayPosition)
    blocked = false
    cameras.update(aircraft, 1 / 60)
    const firstClearDistance = cameras.camera.position.distanceTo(aircraft.displayPosition)
    for (let i = 0; i < 12; i++) cameras.update(aircraft, 1 / 60)
    const settlingDistance = cameras.camera.position.distanceTo(aircraft.displayPosition)
    for (let i = 0; i < 108; i++) cameras.update(aircraft, 1 / 60)
    const recoveredDistance = cameras.camera.position.distanceTo(aircraft.displayPosition)

    expect(firstClearDistance).toBeGreaterThan(blockedDistance)
    expect(firstClearDistance).toBeLessThan(settlingDistance)
    expect(recoveredDistance).toBeGreaterThan(blockedDistance + 1)
    cameras.dispose()
  })
})

describe('ground query cache', () => {
  afterEach(() => {
    setGroundHeightSampler(null)
  })

  it('reuses exact probes without surviving a sampler replacement', () => {
    let samples = 0
    setGroundHeightSampler(() => {
      samples++
      return 42
    })
    const cache = createGroundHeightCache(2)

    expect(sampleGroundHeightCached(12, -8, cache)).toBe(42)
    expect(sampleGroundHeightCached(12, -8, cache)).toBe(42)
    expect(samples).toBe(1)

    setGroundHeightSampler(() => {
      samples++
      return 84
    })
    expect(sampleGroundHeightCached(12, -8, cache)).toBe(84)
    expect(samples).toBe(2)
  })
})


describe('storm buffet camera drive', () => {
  it('suppresses storm buffet when reduced motion is enabled', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('window', target)
    const canvas = { ...target, style: {} } as unknown as HTMLCanvasElement
    const cameras = new CameraSystem(canvas)
    const aircraft = createRacer()
    aircraft.position.set(0, 15000, 0)
    cameras.setReducedMotion(true)
    cameras.setStormBuffet(1)
    cameras.update(aircraft, 1 / 60)
    const before = cameras.camera.position.clone()
    cameras.update(aircraft, 1 / 60)
    expect(cameras.camera.position).toEqual(before)
    cameras.dispose()
  })
})

it("keeps the chase bank on one side while rolling through inverted", () => {
  const cap = 0.62
  let bank = 0
  for (let deg = 0; deg <= 265; deg += 5) {
    const roll = Math.atan2(Math.sin(deg * Math.PI / 180), Math.cos(deg * Math.PI / 180))
    const next = stableBank(roll, bank, cap)
    expect(Math.abs(next - bank)).toBeLessThan(cap + 1e-9)
    if (deg > 90 && deg < 270) expect(Math.sign(next)).toBe(1)
    bank = next
  }
  expect(stableBank(-2.5, -0.62, cap)).toBeCloseTo(-0.62)
  expect(stableBank(0.3, 0.5, cap)).toBeCloseTo(0.3)
})

it('keeps the chase lens rigid to the racer during a rolling turn', () => {
  const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
  vi.stubGlobal('window', target)
  const cameras = new CameraSystem({ ...target, style: {} } as unknown as HTMLCanvasElement)
  const racer = createRacer()
  try {
    racer.position.y = 3000
    cameras.update(racer, 1 / 60)
    const pivot = racer.position.clone().add(new Vector3(0, 1.2, 0))
    const offset = cameras.camera.position.clone().sub(pivot)
    for (let i = 1; i <= 60; i++) {
      racer.mesh.rotation.set(.11, i / 60, i / 9, 'YXZ')
      cameras.update(racer, 1 / 60)
      const expected = offset.clone().applyQuaternion(racer.orientation).add(pivot)
      expect(cameras.camera.position.distanceTo(expected)).toBeLessThan(1e-6)
      expect(cameras.camera.up.distanceTo(new Vector3(0, 1, 0).applyQuaternion(racer.orientation))).toBeLessThan(1e-6)
    }
  } finally {
    cameras.dispose()
    vi.unstubAllGlobals()
  }
})
