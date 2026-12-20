import { MathUtils, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three'
import type { CameraSubject } from '../core/types'
import {
  CAMERA_MODE_LABELS,
  CAMERA_MODES,
  type CameraMode,
} from '../core/types'
import { headingFromOrientation } from '../core/attitude'
import {
  cameraMinYCached,
  clearGroundHeightCache,
  createGroundHeightCache,
} from '../world/ground'
import { CockpitMode } from './CockpitMode'
import { normalizeRenderQuality, type RenderQuality } from '../core/RenderQuality'
import {
  stormBuffetOffsetInto,
  stormBuffetViewScale,
  type StormBuffetOffset,
} from '../systems/StormBuffet'

const _offsetWorld = new Vector3()
const _look = new Vector3()
const _velLead = new Vector3()
const _pivot = new Vector3()
const _desired = new Vector3()
const _toCam = new Vector3()
const _groundSample = new Vector3()
const _aircraftDelta = new Vector3()
const _identity = new Quaternion()
const _headingQuat = new Quaternion()
const _orbitTurn = new Vector3()
const _bearingDelta = new Vector3()
const _bearingInverse = new Quaternion()
const _cameraRollInverse = new Quaternion()
const _cameraLocalUp = new Vector3()
const _Y_UP = new Vector3(0, 1, 0)
const _viewUp = new Vector3()
const _viewHeading = new Quaternion()

/** External / chase-style modes only. Cockpit is `CockpitMode`. */
type ChaseMode = Exclude<CameraMode, 'cockpit'>
export type CameraObstacleSampler = (x: number, y: number, z: number) => boolean

interface ModeConfig {
  lookOffset: Vector3
  fov: number
  lookLead: number
  maxLookLead: number
  minDist: number
  maxDist: number
  defaultYaw: number
  defaultPitch: number
  defaultDistance: number
  followStiffness: number
  /**
   * When true, the offset is rotated only by aircraft heading (yaw), avoiding
   * camera roll while retaining a readable external view.
   */
  yawOnly?: boolean
}

const MODE_CONFIG: Record<ChaseMode, ModeConfig> = {
  chase: {
    lookOffset: new Vector3(0, 1.1, 5.5),
    fov: 60,
    lookLead: 0.055,
    maxLookLead: 10,
    minDist: 5,
    maxDist: 24,
    defaultYaw: 0,
    defaultPitch: 0.2,
    defaultDistance: 14,
    followStiffness: 9,
    yawOnly: true,
  },
  orbit: {
    lookOffset: new Vector3(0, 1.6, 0),
    fov: 57,
    lookLead: 0.025,
    maxLookLead: 8,
    minDist: 16,
    maxDist: 48,
    defaultYaw: 0,
    defaultPitch: 0.34,
    defaultDistance: 30,
    followStiffness: 5.5,
  },
}

const PITCH_LIMIT = Math.PI / 2 - 0.05
/** ~6.67s idle before easing back to mode defaults. */
const AUTO_RETURN_DELAY = 10 * (2 / 3)
const AUTO_RETURN_RATE = 1.35
const LOOK_STIFFNESS = 14
/** Extra FOV (deg) at max airspeed. */
const SPEED_FOV_BOOST = 6
/** Small, non-crash camera pulse for a clean airborne touchdown. */
export const TOUCHDOWN_IMPULSE = 0.18
/** Chase distance stretch at max airspeed (1 = base). */
const SPEED_DIST_STRETCH = 0.14
/** How fast FOV/distance juice tracks airspeed. */
const JUICE_STIFFNESS = 3.2
/** Keep the external horizon readable while letting turns carry a little drama. */
const MAX_EXTERNAL_BANK = 0.62
const EXTERNAL_BANK_STIFFNESS = 8
/** Recover an occluded chase rig gently after a ridge/building clears. */
const OCCLUSION_RECOVERY_STIFFNESS = 6
// Preserve the original speed framing and clip distances independently
// of the race model and terrain generator.
const flightConfig = {
  maxSpeed: 680,
  boostChasePullback: 10,
  boostChaseLookLeadScale: 0.15,
  boostChaseLookOffsetZ: -2,
}
export const CAMERA_FAR = (80 + 2) * 420
export function cameraFarForQuality(quality: RenderQuality): number {
  return quality === 'low' ? (52 + 2) * 420 : CAMERA_FAR
}

/** Short feedback copy used when the pilot toggles between flight views. */
export function cameraModeCue(mode: CameraMode): string {
  if (mode === 'cockpit') return 'COCKPIT VIEW'
  if (mode === 'orbit') return 'ORBIT VIEW'
  return 'EXTERNAL VIEW'
}

/**
 * Stable external chase camera plus a dedicated cockpit view.
 */
export class CameraSystem {
  readonly camera: PerspectiveCamera
  mode: CameraMode = 'chase'
  readonly cockpit = new CockpitMode()

  /** Smoothed 0–1 speed juice for FOV / pullback. */
  private speedJuice = 0
  /** Optional turn damping for the high-speed cylinder. Only smooth the
   * nose vector so manual roll remains synchronous with the airframe. */
  smoothTurns = false
  // Cosmetic turn lean is independent of intentional Q/E roll.
  steeringLean = 0
  private readonly chasePose = new Quaternion()
  // The orbit rig keeps its launch reference instead of trying to stay
  // upright against the cylinder's ever-changing local radial axis.
  private readonly flightReference = new Quaternion()
  private readonly chaseNose = new Vector3()
  private readonly nose = new Vector3()
  private readonly chaseRotation = new Quaternion()
  /** Last reliable horizontal heading; retained while the nose is near vertical. */
  private stableHeading = 0
  /** Last aircraft position used to move the chase rig in the jet's frame. */
  private readonly lastAircraftPosition = new Vector3()
  private aircraftPositionReady = false

  /** Extra clearance above ground surface for the lens (meters). */
  groundClearance = 1.15

  /** Orbit yaw relative to aircraft heading (chase) or world (orbit). */
  private yaw = 0
  /** Aircraft heading the orbit rig sits behind; followed every frame with no lag. */
  private orbitHeading = 0
  private pitch = 0.28
  private distance = 20

  /** Captured pointer while holding middle mouse (button 1) to pan. */
  private panPointer: number | null = null
  private lastX = 0
  private lastY = 0
  private initialized = false

  /** Smoothed look-at target for stable framing. */
  private readonly lookSmoothed = new Vector3()
  private lookReady = false

  /** Simulation/render seconds since the last user camera adjustment. */
  private cameraIdleSeconds = 0
  /** Title showcase framing stays composed until the player launches. */
  private autoReturnEnabled = true
  /** Player preference restored whenever gameplay changes external modes. */
  private autoReturnPreference = true
  /** Cinematic lens motion can be disabled without changing speed framing. */
  private cameraEffectsEnabled = true
  /** Scale of external speed pullback, FOV, and velocity lead. */
  private speedFramingScale = 1

  private lookSensitivityValue = 0.005
  private readonly canvas: HTMLCanvasElement
  private shake = 0
  private shakePhase = 0
  private readonly shakeOffset = { x: 0, y: 0, z: 0 }
  private readonly speedFraming = { distance: 0, fov: 0, lookLeadLimit: 0 }
  private boostFraming = 0
  private boostSway = 0
  private boostPhase = 0
  private externalBank = 0
  private readonly boostOffset = { x: 0, y: 0, z: 0 }
  private stormSway = 0
  private stormPhase = 0
  private stormTarget = 0
  private readonly stormOffset: StormBuffetOffset = { x: 0, y: 0, z: 0 }
  private reducedMotion = false
  private disposed = false
  private crashShot = false
  private crashProgress = 0
  private crashYaw = 0
  private renderQuality: RenderQuality = 'balanced'
  private obstacleSampler: CameraObstacleSampler | null = null
  /** Reused ground probes for the external rig's per-frame occlusion solve. */
  private readonly groundHeightCache = createGroundHeightCache(8)
  /** Effective sightline distance; recovery is eased to prevent terrain jitter. */
  private occlusionDistance = 0
  private occlusionReady = false

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    // Terrain and clouds fade before the stream edge, so a tighter far plane
    // preserves depth precision without clipping anything the player can see.
    this.camera = new PerspectiveCamera(62, 1, 0.2, CAMERA_FAR)
    this.bindInput(canvas)
    this.applyModeDefaults('chase')
  }

  get modeLabel(): string {
    return CAMERA_MODE_LABELS[this.mode]
  }

  resetFlightReference(): void {
    this.flightReference.identity()
    this.stableHeading = 0
  }

  /** Express cached camera vectors in the next local reference frame. */
  transportFlightReference(delta: Quaternion): void {
    this.flightReference.premultiply(delta).normalize()
    this.chaseNose.applyQuaternion(delta)
    this.camera.position.applyQuaternion(delta)
    this.camera.quaternion.premultiply(delta)
    this.camera.up.applyQuaternion(delta)
    this.lookSmoothed.applyQuaternion(delta)
    this.lastAircraftPosition.applyQuaternion(delta)
  }

  /** Honor the browser's reduced-motion preference for camera-only effects. */
  setReducedMotion(enabled: boolean): void {
    if (this.disposed) return
    this.reducedMotion = enabled === true
    if (this.reducedMotion) {
      this.shake = 0
      this.boostSway = 0
      this.stormSway = 0
      this.stormTarget = 0
      this.externalBank = 0
    }
  }

  /** Apply the shared render preset to chase-camera terrain probe detail. */
  setRenderQuality(quality: RenderQuality): void {
    if (this.disposed) return
    const safeQuality = normalizeRenderQuality(quality)
    this.renderQuality = safeQuality
    const far = cameraFarForQuality(safeQuality)
    if (Math.abs(this.camera.far - far) > 0.5) {
      this.camera.far = far
      this.camera.updateProjectionMatrix()
    }
  }

  /** Adjust middle-mouse look response without changing cockpit controls. */
  setLookSensitivity(value: number): number {
    if (this.disposed) return this.lookSensitivityValue
    this.lookSensitivityValue = Number.isFinite(value)
      ? MathUtils.clamp(value, 0.0015, 0.012)
      : 0.005
    return this.lookSensitivityValue
  }

  get lookSensitivity(): number {
    return this.lookSensitivityValue
  }

  /** Persisted preference for easing an idle external view toward its defaults. */
  setAutoReturnEnabled(enabled: boolean): boolean {
    this.autoReturnPreference = enabled === true
    if (!this.disposed) this.autoReturnEnabled = this.autoReturnPreference
    return this.autoReturnPreference
  }

  get autoReturnPreferenceEnabled(): boolean {
    return this.autoReturnPreference
  }

  /** Toggle shake, afterburner sway, storm buffet, and external bank effects. */
  setCameraEffectsEnabled(enabled: boolean): boolean {
    this.cameraEffectsEnabled = enabled === true
    if (!this.cameraEffectsEnabled) {
      this.shake = 0
      this.boostSway = 0
      this.stormSway = 0
      this.stormTarget = 0
      this.externalBank = 0
    }
    return this.cameraEffectsEnabled
  }

  get cameraEffectsAreEnabled(): boolean {
    return this.cameraEffectsEnabled
  }

  /** Tune high-speed external framing without changing the flight model. */
  setSpeedFramingScale(value: number): number {
    this.speedFramingScale = Number.isFinite(value)
      ? MathUtils.clamp(value, 0, 1.5)
      : 1
    return this.speedFramingScale
  }

  get speedFramingScaleValue(): number {
    return this.speedFramingScale
  }

  /** Supply lightweight world colliders so external framing avoids buildings. */
  setObstacleSampler(sampler: CameraObstacleSampler | null): void {
    if (this.disposed) return
    this.obstacleSampler = sampler
  }

  get prefersReducedMotion(): boolean {
    return this.reducedMotion
  }

  setMode(mode: CameraMode, aircraft?: CameraSubject): void {
    if (this.disposed) return
    this.crashShot = false
    const leavingCockpit = this.mode === 'cockpit' && mode !== 'cockpit'
    this.autoReturnEnabled = this.autoReturnPreference
    this.mode = mode
    this.lookReady = false
    this.bumpInput()

    if (mode === 'cockpit') {
      this.cockpit.enter(this.camera)
    } else {
      // Every switch opens behind and a bit above the jet. Restoring the old
      // orbit yaw here used to open the chase view from the side.
      if (leavingCockpit) this.cockpit.exit(this.camera)
      this.applyModeDefaults(mode)
      if (mode === 'orbit' && aircraft && finiteQuaternion(aircraft.displayOrientation)) {
        this.orbitHeading = this.aircraftHeading(aircraft)
      }
    }

    if (aircraft) {
      if (mode === 'cockpit') this.cockpit.update(this.camera, aircraft)
      else this.applyRig(aircraft, 0, true)
      this.applyAircraftVisibility(aircraft)
    }
  }

  /**
   * Stage a readable three-quarter aircraft hero for the title screen.
   * Gameplay always calls setMode afterwards, restoring the normal chase rig.
   */
  setTitleFraming(aircraft?: CameraSubject): void {
    if (this.disposed || this.mode === 'cockpit') return
    this.autoReturnEnabled = false
    this.yaw = 0.55
    this.pitch = 0.18
    this.distance = 19
    this.bumpInput()
    this.lookReady = false
    if (aircraft) {
      this.applyRig(aircraft, 0, true)
      this.initialized = true
    }
  }

  /** Brief view punch (crash boom). */
  impulse(amount = 1): void {
    if (this.disposed || this.reducedMotion || !this.cameraEffectsEnabled) return
    this.shake = Math.max(this.shake, amount)
    if (amount > 0) this.shakePhase = (this.shakePhase + amount * 1.7) % (Math.PI * 2)
  }

  /** Hold the impact in frame, then gently rise and pull away from the burst. */
  beginCrashShot(aircraft: CameraSubject): void {
    if (this.disposed) return
    if (this.mode === 'cockpit') this.setMode('chase', aircraft)
    this.initialized = true
    this.crashShot = true
    this.crashProgress = 0
    this.endPan()
    this.canvas.style.cursor = 'crosshair'
    this.crashYaw = Math.atan2(
      this.camera.position.x - aircraft.position.x,
      -(this.camera.position.z - aircraft.position.z),
    )
    this.boostSway = this.stormSway = this.stormTarget = 0
    if (this.reducedMotion || !this.cameraEffectsEnabled) {
      _pivot.copy(aircraft.displayPosition)
      _pivot.y += 2
      this.camera.up.copy(_Y_UP)
      this.camera.lookAt(_pivot)
    }
    this.impulse(0.55)
  }

  setCrashProgress(progress: number): void {
    this.crashProgress = Number.isFinite(progress) ? MathUtils.clamp(progress, 0, 1) : 0
  }

  /**
   * Feed the active weather drive for continuous storm buffet.
   * Callers pass the already-gated 0..1 intensity (or 0 on pause / title).
   */
  setStormBuffet(intensity: number): void {
    if (this.disposed) return
    if (this.reducedMotion || !this.cameraEffectsEnabled || !Number.isFinite(intensity)) {
      this.stormTarget = 0
      return
    }
    this.stormTarget = MathUtils.clamp(intensity, 0, 1)
  }

  toggleMode(aircraft?: CameraSubject): CameraMode {
    if (this.disposed) return this.mode
    const idx = CAMERA_MODES.indexOf(this.mode)
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length]!
    this.setMode(next, aircraft)
    return this.mode
  }

  update(aircraft: CameraSubject, dt: number): void {
    if (this.disposed) return
    if (!this.initialized) {
      this.setMode(this.mode, aircraft)
      this.initialized = true
      return
    }

    // Paused, title, and results frames keep rendering the last camera pose.
    // Avoid re-running ground occlusion probes when no visual time elapsed.
    if (!Number.isFinite(dt) || dt <= 0) return

    if (this.crashShot) {
      // Comfort settings retain a stationary external impact shot.
      if (this.reducedMotion || !this.cameraEffectsEnabled) return
      clearGroundHeightCache(this.groundHeightCache)
      _pivot.copy(aircraft.displayPosition)
      _pivot.y += 2
      const p = this.crashProgress * this.crashProgress * (3 - 2 * this.crashProgress)
      this.sphericalOffset(_offsetWorld, this.crashYaw + p * 0.22, 0.34 + p * 0.12, 28 + p * 18)
      _desired.copy(_pivot).add(_offsetWorld)
      this.resolveGroundOcclusion(_pivot, _desired, _desired, dt, false)
      this.camera.position.lerp(_desired, 1 - Math.exp(-2.5 * dt))
      this.applyShake(dt)
      this.clampAboveGround(this.camera.position)
      this.camera.up.copy(_Y_UP)
      this.camera.lookAt(_pivot)
      const fov = MathUtils.damp(this.camera.fov, 58, 3, dt)
      if (Math.abs(fov - this.camera.fov) > 0.01) {
        this.camera.fov = fov
        this.camera.updateProjectionMatrix()
      }
      this.applyAircraftVisibility(aircraft)
      return
    }

    if (this.mode === 'cockpit') {
      this.cockpit.update(this.camera, aircraft)
      this.applyAircraftVisibility(aircraft)
      this.applyShake(dt)
      this.applyStormBuffet(dt, true)
      return
    }

    this.updateAutoReturn(dt)
    this.applyRig(aircraft, dt, false)
  }

  resize(width: number, height: number): void {
    const aspect = cameraViewportAspect(width, height)
    if (Math.abs(this.camera.aspect - aspect) < 1e-6) return
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }

  /** Add the camera to the render scene so camera-attached cockpit geometry draws. */
  attachToScene(scene: Scene): void {
    if (this.disposed) return
    if (this.camera.parent !== scene) scene.add(this.camera)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.endPan()
    const c = this.canvas
    const cap: AddEventListenerOptions = { capture: true }
    c.removeEventListener('pointerdown', this.onPointerDown, cap)
    c.removeEventListener('lostpointercapture', this.onLostPointerCapture, cap)
    window.removeEventListener('blur', this.endPan)
    window.removeEventListener('pointerup', this.onPointerUp, cap)
    window.removeEventListener('pointercancel', this.onPointerUp, cap)
    window.removeEventListener('pointermove', this.onPointerMove, cap)
    c.removeEventListener('wheel', this.onWheel)
    c.removeEventListener('auxclick', this.onAuxClick, cap)
    c.removeEventListener('mousedown', this.onMouseDownBlock, cap)
    this.cockpit.dispose()
    this.obstacleSampler = null
    this.camera.removeFromParent()
  }

  private bumpInput(): void {
    this.cameraIdleSeconds = 0
  }

  /**
   * After AUTO_RETURN_DELAY with no look/zoom, ease yaw/pitch/distance
   * toward this mode's default framing.
   */
  private updateAutoReturn(dt: number): void {
    if (!this.autoReturnEnabled || this.mode === 'cockpit' || this.panPointer !== null || dt <= 0) return

    this.cameraIdleSeconds = Math.min(
      AUTO_RETURN_DELAY + 1,
      this.cameraIdleSeconds + dt,
    )
    if (this.cameraIdleSeconds < AUTO_RETURN_DELAY) return

    const cfg = MODE_CONFIG[this.mode]
    const alpha = 1 - Math.exp(-AUTO_RETURN_RATE * dt)

    this.yaw = lerpAngle(this.yaw, cfg.defaultYaw, alpha)
    this.pitch = MathUtils.lerp(this.pitch, cfg.defaultPitch, alpha)
    this.distance = MathUtils.lerp(this.distance, cfg.defaultDistance, alpha)

    // Snap when close enough to avoid endless micro-drift
    if (
      Math.abs(deltaAngle(this.yaw, cfg.defaultYaw)) < 0.002 &&
      Math.abs(this.pitch - cfg.defaultPitch) < 0.002 &&
      Math.abs(this.distance - cfg.defaultDistance) < 0.02
    ) {
      this.yaw = cfg.defaultYaw
      this.pitch = cfg.defaultPitch
      this.distance = cfg.defaultDistance
    }
  }

  private applyModeDefaults(mode: ChaseMode): void {
    const cfg = MODE_CONFIG[mode]
    this.camera.fov = cfg.fov
    this.camera.updateProjectionMatrix()
    this.yaw = cfg.defaultYaw
    this.pitch = cfg.defaultPitch
    this.distance = cfg.defaultDistance
  }

  /**
   * Aircraft heading around world Y from body +Z forward.
   */
  private aircraftHeading(aircraft: CameraSubject): number {
    const orientation = this.mode === 'orbit'
      ? _viewHeading.copy(this.flightReference).invert().multiply(aircraft.displayOrientation)
      : aircraft.displayOrientation
    this.stableHeading = headingFromOrientation(orientation, this.stableHeading)
    return this.stableHeading
  }

  /**
   * Spherical offset in "behind the jet" frame: yaw=0 is aft, pitch up is +Y.
   */
  private sphericalOffset(out: Vector3, yaw: number, pitch: number, dist: number): void {
    const cp = Math.cos(pitch)
    const sp = Math.sin(pitch)
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    out.set(sy * cp * dist, sp * dist, -cy * cp * dist)
  }

  private applyRig(aircraft: CameraSubject, dt: number, snap: boolean): void {
    if (this.mode === 'cockpit') return
    if (!finiteVector3(aircraft.displayPosition) || !finiteQuaternion(aircraft.displayOrientation)) return
    clearGroundHeightCache(this.groundHeightCache)
    const cfg = MODE_CONFIG[this.mode]

    // Move the established rig by the aircraft's world translation before
    // smoothing its relative offset. Without this, exponential world-space
    // follow creates v / stiffness metres of unintended zoom-out at speed.
    if (!snap && dt > 0 && this.aircraftPositionReady) {
      _aircraftDelta.subVectors(aircraft.displayPosition, this.lastAircraftPosition)
      this.camera.position.add(_aircraftDelta)
      if (this.lookReady) this.lookSmoothed.add(_aircraftDelta)
    }
    this.lastAircraftPosition.copy(aircraft.displayPosition)
    this.aircraftPositionReady = true

    // Subtle speed sensation without making the aircraft disappear at Vmax.
    const speed = Number.isFinite(aircraft.speed) ? Math.max(0, aircraft.speed) : 0
    const speedT = MathUtils.clamp(speed / flightConfig.maxSpeed, 0, 1)
    const targetJuice = speedT * speedT * (3 - 2 * speedT) // smoothstep
    if (snap || dt <= 0) {
      this.speedJuice = targetJuice
    } else {
      const jA = 1 - Math.exp(-JUICE_STIFFNESS * dt)
      this.speedJuice = MathUtils.lerp(this.speedJuice, targetJuice, jA)
    }
    const juice = this.speedJuice
    const framing = resolveExternalSpeedFramingInto(
      this.speedFraming,
      this.distance,
      cfg.fov,
      cfg.maxLookLead,
      juice,
      cfg.maxDist,
      this.speedFramingScale,
    )

    // Reveal the long burner behind the nozzle while preserving dry framing.
    const boostTarget = this.mode === 'chase' && aircraft.engineState.afterburnerActive ? 1 : 0
    this.boostFraming = snap || dt <= 0 ? boostTarget : MathUtils.damp(this.boostFraming, boostTarget, 4, dt)
    framing.distance += flightConfig.boostChasePullback * this.boostFraming
    framing.lookLeadLimit *= MathUtils.lerp(1, flightConfig.boostChaseLookLeadScale, this.boostFraming)

    _pivot.copy(aircraft.displayPosition).addScaledVector(_viewUp.copy(_Y_UP).applyQuaternion(this.flightReference),1.2)

    this.camera.up.copy(_Y_UP)
    if (this.mode === 'orbit') this.camera.up.applyQuaternion(this.flightReference)
    this.sphericalOffset(_offsetWorld, this.yaw, this.pitch, framing.distance)
    const heading = cfg.yawOnly ? this.aircraftHeading(aircraft) : 0
    if (cfg.yawOnly) {
      _headingQuat.setFromAxisAngle(_Y_UP, heading)
    }

    const rigid = cfg.yawOnly === true && finiteQuaternion(aircraft.displayOrientation)
    let orientation = aircraft.displayOrientation
    if (rigid) {
      if (this.smoothTurns) {
        orientation = this.chasePose.copy(orientation).multiply(
          this.chaseRotation.setFromAxisAngle(this.nose.set(0, 0, 1), -.76 * this.steeringLean),
        )
        this.nose.applyQuaternion(orientation)
        if (snap || dt <= 0 || !this.lookReady) this.chaseNose.copy(this.nose)
        else {
          // A short exponential follow with a six-degree angular limit
          // keeps the line of travel readable on full-stick reversals.
          const angle = this.chaseNose.angleTo(this.nose)
          const lag = Math.min(0.105, angle * Math.exp(-dt / .055))
          this.chaseRotation.setFromUnitVectors(this.nose, this.chaseNose)
          this.chaseRotation.slerp(_identity, angle > 0 ? 1 - lag / angle : 1)
          this.chaseNose.copy(this.nose).applyQuaternion(this.chaseRotation)
          orientation = this.chaseRotation.multiply(orientation)
        }
      }
      _offsetWorld.applyQuaternion(orientation)
      this.camera.up.copy(_Y_UP).applyQuaternion(orientation)
    } else if (cfg.yawOnly) {
      _offsetWorld.applyQuaternion(_headingQuat)
    } else if (this.mode === 'orbit') {
      // Orbit stays locked directly behind the jet: follow its heading every
      // frame with no lag. Carry the current lens and look point around the
      // pivot by the heading change, so the follow lerp below still eases
      // zoom and speed framing but never trails a turn.
      let orbitTarget = this.aircraftHeading(aircraft)
      _viewUp.copy(this.camera.up)
      if (!snap && dt > 0) {
        // At the top of a loop the projected heading reverses in one
        // frame. Traverse that discontinuity without cutting to the nose.
        const delta = deltaAngle(this.orbitHeading, orbitTarget)
        const turn = this.smoothTurns ? MathUtils.clamp(delta, -3 * dt, 3 * dt) : delta
        orbitTarget = this.orbitHeading + turn
        if (turn !== 0) {
          _orbitTurn.subVectors(this.camera.position, _pivot).applyAxisAngle(_viewUp, turn)
          this.camera.position.copy(_pivot).add(_orbitTurn)
          if (this.lookReady) {
            _orbitTurn.subVectors(this.lookSmoothed, _pivot).applyAxisAngle(_viewUp, turn)
            this.lookSmoothed.copy(_pivot).add(_orbitTurn)
          }
        }
      }
      this.orbitHeading = orbitTarget
      _offsetWorld.applyAxisAngle(_Y_UP, this.orbitHeading).applyQuaternion(this.flightReference)
    }
    // Orbit: leave offset in world spherical space around the pivot

    _desired.copy(_pivot).add(_offsetWorld)
    this.resolveGroundOcclusion(_pivot, _desired, _desired, dt, snap)

    if (snap || dt <= 0 || rigid) {
      this.camera.position.copy(_desired)
    } else {
      const alpha = 1 - Math.exp(-cfg.followStiffness * dt)
      this.camera.position.lerp(_desired, alpha)
    }
    this.clampAboveGround(this.camera.position)
    // Shake and afterburner sway are applied after the rig solve. Keep their
    // final lens position above the terrain so a low pass cannot clip through
    // a ridge during a touchdown pulse or boost.
    const effectsMayMoveCamera = this.cameraEffectsEnabled && !this.reducedMotion && (
      this.shake > 0.002 ||
      this.boostSway > 0.001 ||
      this.stormSway > 0.001 ||
      this.stormTarget > 0.001 ||
      aircraft.engineState.afterburnerActive
    )
    this.applyShake(dt)
    this.applyBoostSway(aircraft.engineState.afterburnerActive, dt)
    this.applyStormBuffet(dt, false)
    if (effectsMayMoveCamera) this.clampAboveGround(this.camera.position)

    // Look slightly ahead of the jet (yaw-only offset + velocity lead)
    if (cfg.yawOnly) {
      _look.copy(cfg.lookOffset)
      _look.z = MathUtils.lerp(_look.z, flightConfig.boostChaseLookOffsetZ, this.boostFraming)
      _look.applyQuaternion(rigid ? orientation : _headingQuat)
    } else {
      _look.copy(cfg.lookOffset).applyQuaternion(this.flightReference)
    }
    _look.add(aircraft.displayPosition)

    if (!rigid && cfg.lookLead > 0 && finiteVector3(aircraft.velocity)) {
      // Slightly more lead at high speed so framing stays ahead of the jet
      _velLead.copy(aircraft.velocity).multiplyScalar(cfg.lookLead * (1 + juice * 0.4))
      // Prefer horizontal lead so banking does not yank the look target skyward
      _viewUp.copy(_Y_UP).applyQuaternion(this.flightReference)
      _velLead.addScaledVector(_viewUp, -.65 * _velLead.dot(_viewUp))
      _velLead.clampLength(0, framing.lookLeadLimit)
      _look.add(_velLead)
    }

    if (snap || dt <= 0 || !this.lookReady || rigid) {
      this.lookSmoothed.copy(_look)
      this.lookReady = true
    } else {
      const lookAlpha = 1 - Math.exp(-LOOK_STIFFNESS * dt)
      this.lookSmoothed.lerp(_look, lookAlpha)
    }

    this.camera.lookAt(this.lookSmoothed)

    const targetBank = rigid || this.reducedMotion || !this.cameraEffectsEnabled || this.mode === 'orbit'
      ? 0
      : stableBank(cameraBankAngle(aircraft.displayOrientation, Math.PI), this.externalBank, MAX_EXTERNAL_BANK)
    this.externalBank = snap || dt <= 0
      ? targetBank
      : MathUtils.damp(this.externalBank, targetBank, EXTERNAL_BANK_STIFFNESS, dt)
    this.camera.rotateZ(this.externalBank)

    if (Math.abs(this.camera.fov - framing.fov) > 0.05) {
      this.camera.fov = framing.fov
      this.camera.updateProjectionMatrix()
    }

    this.applyAircraftVisibility(aircraft)
  }

  private resolveGroundOcclusion(
    pivot: Vector3,
    desired: Vector3,
    out: Vector3,
    dt: number,
    snap: boolean,
  ): void {
    out.copy(desired)
    _toCam.subVectors(desired, pivot)

    // Check the whole sightline. Endpoint-only clamping lets the camera pass
    // through a ridge between the jet and its desired chase position. Short
    // rigs need fewer probes; long, user-zoomed sightlines keep the full
    // budget so distant ridges remain protected.
    const samples = cameraOcclusionSampleCount(_toCam.length(), this.renderQuality)
    for (let i = 1; i <= samples; i++) {
      const t = i / samples
      _groundSample.copy(pivot).addScaledVector(_toCam, t)
      const floor = cameraMinYCached(
        _groundSample.x,
        _groundSample.z,
        this.groundClearance,
        this.groundHeightCache,
      )
      const blocked = this.obstacleSampler?.(_groundSample.x, _groundSample.y, _groundSample.z) === true
      if (_groundSample.y >= floor && !blocked) continue

      const safeT = Math.max(0.06, (i - 1.25) / samples)
      out.copy(pivot).addScaledVector(_toCam, safeT)
      out.y = Math.max(
        out.y,
        cameraMinYCached(out.x, out.z, this.groundClearance, this.groundHeightCache),
      )
      break
    }

    const minSep = 1.5
    _toCam.subVectors(out, pivot)
    const sep = _toCam.length()
    if (sep < minSep && sep > 1e-6) {
      _toCam.multiplyScalar(minSep / sep)
      out.copy(pivot).add(_toCam)
      const floor = cameraMinYCached(out.x, out.z, this.groundClearance, this.groundHeightCache)
      if (out.y < floor) out.y = floor
    }
    _toCam.subVectors(out, pivot)

    // The blocked direction must be respected immediately so the lens never
    // spends a frame inside a ridge or building. When the path clears, ease
    // only the radial recovery; heading and pitch still track the pilot's
    // framing directly. This removes the rapid in/out oscillation that a
    // sampled sightline can otherwise create along a terrain shoulder.
    const targetDistance = _toCam.length()
    if (!Number.isFinite(targetDistance) || targetDistance <= 1e-6) return
    if (snap || dt <= 0 || !this.occlusionReady) {
      this.occlusionDistance = targetDistance
      this.occlusionReady = true
    } else if (targetDistance < this.occlusionDistance) {
      this.occlusionDistance = targetDistance
    } else {
      const alpha = 1 - Math.exp(-OCCLUSION_RECOVERY_STIFFNESS * dt)
      this.occlusionDistance = MathUtils.lerp(this.occlusionDistance, targetDistance, alpha)
    }
    if (this.occlusionDistance >= targetDistance) return
    out.copy(pivot).addScaledVector(_toCam, this.occlusionDistance / targetDistance)
    const floor = cameraMinYCached(out.x, out.z, this.groundClearance, this.groundHeightCache)
    if (out.y < floor) out.y = floor
  }

  private clampAboveGround(pos: Vector3): void {
    const minY = cameraMinYCached(pos.x, pos.z, this.groundClearance, this.groundHeightCache)
    if (pos.y < minY) pos.y = minY
  }

  private applyShake(dt: number): void {
    if (this.reducedMotion || !this.cameraEffectsEnabled) {
      this.shake = 0
      return
    }
    if (this.shake <= 0.002) {
      this.shake = 0
      return
    }
    this.shakePhase = (this.shakePhase + Math.max(dt, 0.008) * 28) % (Math.PI * 2)
    const offset = cameraShakeOffsetInto(this.shakeOffset, this.shakePhase, this.shake)
    this.camera.position.x += offset.x
    this.camera.position.y += offset.y
    this.camera.position.z += offset.z
    this.shake *= Math.exp(-7 * Math.max(dt, 0.008))
  }

  private applyBoostSway(active: boolean, dt: number): void {
    if (this.reducedMotion || !this.cameraEffectsEnabled) {
      this.boostSway = 0
      return
    }
    const target = active ? 1 : 0
    this.boostSway = dt <= 0
      ? target
      : MathUtils.damp(this.boostSway, target, 7, dt)
    if (this.boostSway <= 0.001) return
    this.boostPhase = (this.boostPhase + Math.max(dt, 0.008) * 18) % (Math.PI * 2)
    const offset = cameraBoostOffsetInto(this.boostOffset, this.boostPhase, this.boostSway)
    this.camera.position.x += offset.x
    this.camera.position.y += offset.y
    this.camera.position.z += offset.z
  }

  /** Restrained precipitation / gust buffet for chase and cockpit. */
  private applyStormBuffet(dt: number, cockpit: boolean): void {
    if (this.reducedMotion || !this.cameraEffectsEnabled) {
      this.stormSway = 0
      this.stormTarget = 0
      return
    }
    const viewScale = stormBuffetViewScale(cockpit, this.renderQuality === 'low')
    const target = this.stormTarget * viewScale
    this.stormSway = dt <= 0
      ? target
      : MathUtils.damp(this.stormSway, target, 5.5, dt)
    if (this.stormSway <= 0.001) {
      this.stormSway = 0
      return
    }
    this.stormPhase = (this.stormPhase + Math.max(dt, 0.008) * (9 + this.stormSway * 7)) % (Math.PI * 2)
    const offset = stormBuffetOffsetInto(this.stormOffset, this.stormPhase, this.stormSway)
    this.camera.position.x += offset.x
    this.camera.position.y += offset.y
    this.camera.position.z += offset.z
  }

  private applyAircraftVisibility(aircraft: CameraSubject): void {
    if (aircraft.status === 'crashed') {
      aircraft.mesh.visible = false
      return
    }
    aircraft.mesh.visible = this.mode !== 'cockpit'
  }

  private bindInput(canvas: HTMLCanvasElement): void {
    // Middle mouse button pan (button 1, buttons mask bit 4)
    const cap: AddEventListenerOptions = { capture: true }
    canvas.addEventListener('pointerdown', this.onPointerDown, cap)
    canvas.addEventListener('lostpointercapture', this.onLostPointerCapture, cap)
    window.addEventListener('blur', this.endPan)
    window.addEventListener('pointerup', this.onPointerUp, cap)
    window.addEventListener('pointercancel', this.onPointerUp, cap)
    window.addEventListener('pointermove', this.onPointerMove, cap)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    // Prevent default autoscroll on MMB
    canvas.addEventListener('auxclick', this.onAuxClick, cap)
    canvas.addEventListener('mousedown', this.onMouseDownBlock, cap)
  }

  private onMouseDownBlock = (e: MouseEvent): void => {
    if (e.button === 1) e.preventDefault()
  }

  private onAuxClick = (e: MouseEvent): void => {
    if (e.button === 1) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.crashShot || this.panPointer !== null) return
    if (e.button !== 1) return // middle mouse only
    e.preventDefault()
    e.stopPropagation()
    this.panPointer = e.pointerId
    this.lastX = e.clientX
    this.lastY = e.clientY
    this.canvas.style.cursor = 'grabbing'
    try {
      this.canvas.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    this.bumpInput()
  }

  private endPan = (): void => {
    const pointer = this.panPointer
    if (pointer === null) return
    this.panPointer = null
    this.canvas.style.cursor = 'crosshair'
    try {
      if (this.canvas.hasPointerCapture(pointer)) this.canvas.releasePointerCapture(pointer)
    } catch {
      // The pointer can disappear while the tab is losing focus.
    }
  }

  private onLostPointerCapture = (e: PointerEvent): void => {
    if (e.pointerId === this.panPointer) this.endPan()
  }

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.panPointer) return
    if (e.type === 'pointercancel' || e.button === 1 || (e.buttons & 4) === 0) this.endPan()
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.crashShot || e.pointerId !== this.panPointer) return
    if ((e.buttons & 4) === 0) {
      this.endPan()
      return
    }

    const dx = e.clientX - this.lastX
    const dy = e.clientY - this.lastY
    this.lastX = e.clientX
    this.lastY = e.clientY
    if (dx === 0 && dy === 0) return

    if (this.mode === 'cockpit') return

    this.yaw += dx * this.lookSensitivityValue
    this.yaw = MathUtils.euclideanModulo(this.yaw + Math.PI, Math.PI * 2) - Math.PI
    this.pitch = MathUtils.clamp(this.pitch + dy * this.lookSensitivityValue, -PITCH_LIMIT, PITCH_LIMIT)
    this.bumpInput()
  }

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    if (this.crashShot) return
    if (this.mode === 'cockpit') return

    const cfg = MODE_CONFIG[this.mode]
    const zoom = Math.exp(e.deltaY * 0.0012)
    this.distance = MathUtils.clamp(this.distance * zoom, cfg.minDist, cfg.maxDist)
    this.bumpInput()
  }
}

/** Return a finite projection aspect even during zero-sized or malformed resizes. */
export function cameraViewportAspect(width: number, height: number): number {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 1
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 1
  return safeWidth / safeHeight
}

/** Distance-aware ground-occlusion probes for the external chase rig. */
export function cameraOcclusionSampleCount(distance: number, quality: RenderQuality = 'balanced'): number {
  const d = Number.isFinite(distance) ? Math.max(0, distance) : Infinity
  if (normalizeRenderQuality(quality) === 'low') {
    if (d <= 10) return 4
    if (d <= 22) return 5
    return 6
  }
  if (d <= 10) return 6
  if (d <= 22) return 8
  return 10
}

/**
 * Return a target's horizontal bearing in camera-local space without forcing
 * a matrix-world rebuild. The gameplay camera is attached directly to the
 * world scene, so its position and quaternion are already world-space state.
 */
export function cameraRelativeBearing(
  cameraPosition: Vector3,
  cameraOrientation: Quaternion,
  target: Vector3,
): number {
  if (
    !finiteVector3(cameraPosition) ||
    !finiteQuaternion(cameraOrientation) ||
    !finiteVector3(target)
  ) return 0
  _bearingDelta.subVectors(target, cameraPosition)
  _bearingInverse.copy(cameraOrientation).invert()
  _bearingDelta.applyQuaternion(_bearingInverse)
  return Math.atan2(_bearingDelta.x, -_bearingDelta.z)
}

/** Cap a full roll for the chase view without flipping sides. Rolling with
 * Q/E through inverted wraps atan2 at pi; a plain clamp then jumped the bank
 * from +cap to -cap in one frame. Past 90 degrees, hold the current side. */
export function stableBank(roll: number, previous: number, maxBank = MAX_EXTERNAL_BANK): number {
  if (!Number.isFinite(roll)) return 0
  const cap = Math.max(0, maxBank)
  if (Math.abs(roll) > Math.PI / 2 && previous !== 0 && Math.sign(previous) !== Math.sign(roll)) return Math.sign(previous) * cap
  return MathUtils.clamp(roll, -cap, cap)
}

/** Small external-view bank derived from the airframe roll, capped for readability. */
export function cameraBankAngle(orientation: Quaternion, maxBank = MAX_EXTERNAL_BANK): number {
  if (!finiteQuaternion(orientation)) return 0
  _cameraRollInverse.copy(orientation).invert()
  _cameraLocalUp.set(0, 1, 0).applyQuaternion(_cameraRollInverse)
  const roll = Math.atan2(-_cameraLocalUp.x, _cameraLocalUp.y)
  const safeMax = Number.isFinite(maxBank) ? Math.max(0, maxBank) : MAX_EXTERNAL_BANK
  return MathUtils.clamp(Number.isFinite(roll) ? roll : 0, -safeMax, safeMax)
}

export interface ExternalSpeedFraming {
  distance: number
  fov: number
  lookLeadLimit: number
}

export interface CameraShakeOffset {
  x: number
  y: number
  z: number
}

export type CameraBoostOffset = CameraShakeOffset

/** Smooth, bounded impact shake that avoids frame-to-frame white-noise jitter. */
export function cameraShakeOffset(phase: number, intensity: number): CameraShakeOffset {
  return cameraShakeOffsetInto({ x: 0, y: 0, z: 0 }, phase, intensity)
}

/** Fill a caller-owned shake record for the camera loop without allocating. */
export function cameraShakeOffsetInto(
  out: CameraShakeOffset,
  phase: number,
  intensity: number,
): CameraShakeOffset {
  const safePhase = Number.isFinite(phase) ? phase : 0
  const safeIntensity = Number.isFinite(intensity) ? Math.max(0, intensity) : 0
  const scale = safeIntensity ** 2
  if (scale === 0) {
    out.x = 0
    out.y = 0
    out.z = 0
    return out
  }
  out.x = (Math.sin(safePhase * 1.7) * .72 + Math.sin(safePhase * 3.1 + 1.2) * .28) * 2.4 * scale
  out.y = (Math.sin(safePhase * 2.1 + .7) * .75 + Math.sin(safePhase * 4.3) * .25) * 1.6 * scale
  out.z = (Math.cos(safePhase * 1.9 + 2) * .72 + Math.sin(safePhase * 3.7 - .8) * .28) * 2.4 * scale
  return out
}

/** Smooth, tiny afterburner sway for the external chase camera. */
export function cameraBoostOffset(phase: number, intensity: number): CameraBoostOffset {
  return cameraBoostOffsetInto({ x: 0, y: 0, z: 0 }, phase, intensity)
}

export function cameraBoostOffsetInto(
  out: CameraBoostOffset,
  phase: number,
  intensity: number,
): CameraBoostOffset {
  const safePhase = Number.isFinite(phase) ? phase : 0
  const safeIntensity = Number.isFinite(intensity) ? intensity : 0
  const scale = Math.min(1, Math.max(0, safeIntensity))
  if (scale === 0) {
    out.x = 0
    out.y = 0
    out.z = 0
    return out
  }
  out.x = (Math.sin(safePhase * 1.6) * .7 + Math.sin(safePhase * 2.9 + .8) * .3) * .028 * scale
  out.y = (Math.sin(safePhase * 2.2 + .4) * .72 + Math.sin(safePhase * 3.7) * .28) * .016 * scale
  out.z = (Math.cos(safePhase * 1.4 + 1.1) * .7 + Math.sin(safePhase * 3.2 - .5) * .3) * .035 * scale
  return out
}

/** Pure external-camera envelope, exposed for regression tests and tuning. */
export function resolveExternalSpeedFraming(
  baseDistance: number,
  baseFov: number,
  maxLookLead: number,
  speedJuice: number,
  maxDistance = Infinity,
  intensity = 1,
): ExternalSpeedFraming {
  return resolveExternalSpeedFramingInto(
    { distance: 0, fov: 0, lookLeadLimit: 0 },
    baseDistance,
    baseFov,
    maxLookLead,
    speedJuice,
    maxDistance,
    intensity,
  )
}

/** Fill a caller-owned framing record for per-frame camera updates. */
export function resolveExternalSpeedFramingInto(
  out: ExternalSpeedFraming,
  baseDistance: number,
  baseFov: number,
  maxLookLead: number,
  speedJuice: number,
  maxDistance = Infinity,
  intensity = 1,
): ExternalSpeedFraming {
  const safeDistance = Number.isFinite(baseDistance) ? Math.max(0, baseDistance) : 17
  const safeFov = Number.isFinite(baseFov) ? baseFov : 60
  const safeLead = Number.isFinite(maxLookLead) ? Math.max(0, maxLookLead) : 10
  const safeMaxDistance = Number.isFinite(maxDistance) && maxDistance > 0 ? maxDistance : Infinity
  const t = Number.isFinite(speedJuice) ? MathUtils.clamp(speedJuice, 0, 1) : 0
  const effect = Number.isFinite(intensity) ? MathUtils.clamp(intensity, 0, 1.5) : 1
  const scaledT = t * effect
  out.distance = Math.min(safeMaxDistance, safeDistance * (1 + scaledT * SPEED_DIST_STRETCH))
  out.fov = safeFov + scaledT * SPEED_FOV_BOOST
  out.lookLeadLimit = MathUtils.lerp(safeLead * 0.45, safeLead, MathUtils.clamp(scaledT, 0, 1))
  return out
}

function finiteVector3(value: Vector3): boolean {
  return Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z)
}

function finiteQuaternion(value: Quaternion): boolean {
  return Number.isFinite(value.x) && Number.isFinite(value.y) &&
    Number.isFinite(value.z) && Number.isFinite(value.w)
}

/** Shortest-path angle difference in (-π, π]. */
function deltaAngle(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI
}

/** Lerp angles along the shortest arc. */
function lerpAngle(from: number, to: number, t: number): number {
  return from + deltaAngle(from, to) * t
}
