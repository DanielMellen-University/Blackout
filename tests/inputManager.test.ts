import { Vector3 } from 'three'
import { Aircraft } from '../src/aircraft/Aircraft'
import { setContactHeightSampler } from '../src/world/ground'
import {
  KEYBOARD_ROLL_STORAGE_KEY, KEYBOARD_YAW_STORAGE_KEY,
  readKeyboardRollPreference, readKeyboardYawPreference,
  writeKeyboardRollPreference, writeKeyboardYawPreference,
} from '../src/core/FlightPreferences'
import { describe, expect, it, vi } from 'vitest'
import { GAMEPAD_POLL_INTERVAL, InputManager, normalizeGamepadAxis } from '../src/core/InputManager'

type Listener = (event: {
  code: string
  repeat?: boolean
  preventDefault(): void
}) => void

function fakeWindow(): { target: Window; fire(type: string, code: string): void } {
  const listeners = new Map<string, Listener>()
  const target = {
    addEventListener(type: string, listener: Listener): void {
      listeners.set(type, listener)
    },
    removeEventListener(type: string): void {
      listeners.delete(type)
    },
  } as unknown as Window
  return {
    target,
    fire(type, code) {
      listeners.get(type)?.({ code, preventDefault() {} })
    },
  }
}

describe('flight input one-shot controls', () => {
  it('requires released standard controller buttons before each debrief action', () => {
    const buttons = [{ pressed: true }, { pressed: false }]
    let pad: unknown = { connected: true, mapping: 'standard', buttons }
    vi.stubGlobal('navigator', { getGamepads: () => [pad] })
    const input = new InputManager(fakeWindow().target)
    try {
      expect(input.sampleDebriefAction(false)).toBeNull()
      expect(input.sampleDebriefAction(true)).toBeNull()
      buttons[0]!.pressed = false
      expect(input.sampleDebriefAction(true)).toBeNull()
      buttons[0]!.pressed = true
      expect(input.sampleDebriefAction(true)).toBe('retry')
      expect(input.sampleDebriefAction(true)).toBeNull()
      buttons[0]!.pressed = false
      input.sampleDebriefAction(true)
      buttons[1]!.pressed = true
      expect(input.sampleDebriefAction(true)).toBe('choose')
      input.sampleDebriefAction(false)
      expect(input.sampleDebriefAction(true)).toBeNull()
      pad = null
      expect(input.sampleDebriefAction(true)).toBeNull()
      pad = { connected: true, mapping: 'standard', buttons: null }
      expect(input.sampleDebriefAction(true)).toBeNull()
      pad = { connected: true, mapping: '', buttons }
      expect(input.sampleDebriefAction(true)).toBeNull()
      input.dispose()
      expect(input.sampleDebriefAction(true)).toBeNull()
    } finally {
      input.dispose()
      vi.unstubAllGlobals()
    }
  })

  it('keeps hints on the last meaningful device, not idle controllers or menu typing', () => {
    let connected = true
    const axes = [0, 0, 0]
    vi.stubGlobal('navigator', { getGamepads: () => connected ? [{ connected: true, axes, buttons: [] }] : [] })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    try {
      expect(input.inputSource).toBeNull()
      fake.fire('keydown', 'KeyW')
      expect(input.inputSource).toBeNull()
      input.setFlightLive(true)
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBeNull()
      fake.fire('keydown', 'ShiftLeft')
      expect(input.inputSource).toBe('keyboard')
      fake.fire('keyup', 'ShiftLeft')
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBe('keyboard')
      axes[0] = .8
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBe('gamepad')
      fake.fire('keydown', 'KeyA')
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBe('keyboard')
      fake.fire('keyup', 'KeyA')
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBe('gamepad')
      connected = false
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBe('gamepad')
      input.sampleWithDt(GAMEPAD_POLL_INTERVAL)
      expect(input.inputSource).toBeNull()
      input.setKeyboardBindings({ boost: 'KeyH', airbrake: 'KeyJ', gear: 'KeyK' })
      fake.fire('keydown', 'KeyK')
      expect(input.inputSource).toBe('keyboard')
      input.setFlightLive(false)
      fake.fire('keydown', 'KeyW')
      expect(input.inputSource).toBe('keyboard')
    } finally {
      input.dispose()
      vi.unstubAllGlobals()
    }
  })

  it('maps the default A/D keys to A-right / D-left yaw', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    expect(input.keyboardYaw).toBe('a-right')

    fake.fire('keydown', 'KeyA')
    expect(input.sampleWithDt(0).yaw).toBe(-1)
    fake.fire('keyup', 'KeyA')
    fake.fire('keydown', 'KeyD')
    expect(input.sampleWithDt(0).yaw).toBe(1)

    input.dispose()
  })

  it.each(['arcade', 'conventional'] as const)('repairs old A/D direction on %s and honors later inversion', scheme => {
    const saved = new Map([[KEYBOARD_YAW_STORAGE_KEY, 'a-right'], [KEYBOARD_ROLL_STORAGE_KEY, 'q-left']])
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    }
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardControlScheme(scheme)
    const check = (left: number) => {
      input.setKeyboardYawPreference(readKeyboardYawPreference(storage))
      input.setKeyboardRollPreference(readKeyboardRollPreference(storage))
      // Seen from behind with the nose at +Z, +X is screen left.
      // A left turn moves the nose toward +X or lowers the +X wing.
      for (const key of ['KeyA', 'KeyD']) {
        fake.fire('keydown', key)
        const controls = input.sampleWithDt(1 / 60)
        const aircraft = new Aircraft()
        aircraft.position.set(0, 1000, 0)
        aircraft.velocity.set(0, 0, 150)
        aircraft.controls.yaw = controls.yaw
        aircraft.controls.roll = controls.roll
        fake.fire('keyup', key)
        for (let frame = 0; frame < 15; frame++) aircraft.step(1 / 60)
        const movement = scheme === 'arcade'
          ? new Vector3(0, 0, 1).applyQuaternion(aircraft.orientation).x
          : -new Vector3(1, 0, 0).applyQuaternion(aircraft.orientation).y
        expect(Math.sign(movement)).toBe(key === 'KeyA' ? left : -left)
      }
    }
    setContactHeightSampler(() => 0)
    try {
      check(1)
      saved.set(KEYBOARD_ROLL_STORAGE_KEY, 'q-right')
      check(1)
      writeKeyboardYawPreference(storage, 'a-right')
      writeKeyboardRollPreference(storage, 'q-right')
      check(-1)
      writeKeyboardYawPreference(storage, 'a-left')
      writeKeyboardRollPreference(storage, 'q-left')
      check(1)
    } finally {
      setContactHeightSampler(null)
      input.dispose()
    }
  })

  it('preserves the explicit A-right / D-left preference override', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardYawPreference('a-right')

    fake.fire('keydown', 'KeyA')
    expect(input.sampleWithDt(0).yaw).toBe(-1)
    fake.fire('keyup', 'KeyA')
    fake.fire('keydown', 'KeyD')
    expect(input.sampleWithDt(0).yaw).toBe(1)

    input.dispose()
  })

  it('supports the persisted A-left / D-right keyboard preference', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardYawPreference('a-left')

    fake.fire('keydown', 'KeyA')
    expect(input.sampleWithDt(0).yaw).toBe(1)
    fake.fire('keyup', 'KeyA')
    fake.fire('keydown', 'KeyD')
    expect(input.sampleWithDt(0).yaw).toBe(-1)

    input.dispose()
  })

  it('supports the persisted Q-left / E-right keyboard preference', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardRollPreference('q-left')

    fake.fire('keydown', 'KeyQ')
    expect(input.sampleWithDt(0).roll).toBe(1)
    fake.fire('keyup', 'KeyQ')
    fake.fire('keydown', 'KeyE')
    expect(input.sampleWithDt(0).roll).toBe(-1)

    input.dispose()
  })

  it('supports the conventional layout with A/D roll and Q/E yaw', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardControlScheme('conventional')

    fake.fire('keydown', 'KeyA')
    expect(input.sampleWithDt(0).roll).toBe(1)
    fake.fire('keyup', 'KeyA')
    fake.fire('keydown', 'KeyD')
    expect(input.sampleWithDt(0).roll).toBe(-1)
    fake.fire('keyup', 'KeyD')
    fake.fire('keydown', 'KeyQ')
    expect(input.sampleWithDt(0).yaw).toBe(-1)
    fake.fire('keyup', 'KeyQ')
    fake.fire('keydown', 'KeyE')
    expect(input.sampleWithDt(0).yaw).toBe(1)

    input.dispose()
  })

  it('supports the persisted W-down / S-up keyboard preference', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardPitchPreference('w-down')

    fake.fire('keydown', 'KeyW')
    expect(input.sampleWithDt(0).pitch).toBe(-1)
    fake.fire('keyup', 'KeyW')
    fake.fire('keydown', 'KeyS')
    expect(input.sampleWithDt(0).pitch).toBe(1)

    input.dispose()
  })

  it('uses persisted utility-key bindings for boost, brake, and gear', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setKeyboardBindings({ boost: 'KeyF', airbrake: 'KeyH', gear: 'KeyJ' })
    input.setFlightLive(true)

    fake.fire('keydown', 'KeyF')
    fake.fire('keydown', 'KeyH')
    fake.fire('keydown', 'KeyJ')
    expect(input.sampleWithDt(0).boost).toBe(true)
    expect(input.sampleWithDt(0).airbrake).toBe(true)
    expect(input.consumeGearToggle()).toBe(true)

    fake.fire('keyup', 'KeyF')
    fake.fire('keyup', 'KeyH')
    expect(input.sampleWithDt(0).boost).toBe(false)
    expect(input.sampleWithDt(0).airbrake).toBe(false)
    input.dispose()
  })

  it('queues the audio toggle only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    fake.fire('keydown', 'KeyM')
    expect(input.consumeAudioToggle()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyM')
    expect(input.consumeAudioToggle()).toBe(true)
    expect(input.consumeAudioToggle()).toBe(false)

    input.dispose()
  })

  it('queues radar target cycling only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    fake.fire('keydown', 'KeyT')
    expect(input.consumeRadarTargetCycle()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyT')
    expect(input.consumeRadarTargetCycle()).toBe(true)
    expect(input.consumeRadarTargetCycle()).toBe(false)

    input.dispose()
  })

  it('queues world-seed sharing only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    fake.fire('keydown', 'KeyY')
    expect(input.consumeWorldSeedCopy()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyY')
    expect(input.consumeWorldSeedCopy()).toBe(true)
    expect(input.consumeWorldSeedCopy()).toBe(false)

    input.dispose()
  })

  it('queues the keyboard pause shortcut only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    fake.fire('keydown', 'KeyP')
    expect(input.consumePauseToggle()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyP')
    expect(input.consumePauseToggle()).toBe(true)
    expect(input.consumePauseToggle()).toBe(false)

    fake.fire('keyup', 'KeyP')
    fake.fire('keydown', 'KeyP')
    expect(input.consumePauseToggle()).toBe(true)
    input.dispose()
  })

  it('queues best-run ghost visibility toggles only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    fake.fire('keydown', 'KeyX')
    expect(input.consumeGhostToggle()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyX')
    expect(input.consumeGhostToggle()).toBe(true)
    expect(input.consumeGhostToggle()).toBe(false)

    input.dispose()
  })

  it('queues landing-gear toggles only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    fake.fire('keydown', 'KeyG')
    expect(input.consumeGearToggle()).toBe(false)

    input.flightLive = true
    fake.fire('keydown', 'KeyG')
    expect(input.consumeGearToggle()).toBe(true)
    expect(input.consumeGearToggle()).toBe(false)

    input.dispose()
  })

  it('toggles stability assist only during live flight', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    fake.fire('keydown', 'KeyV')
    expect(input.consumeStabilityAssistToggle()).toBe(null)

    input.flightLive = true
    fake.fire('keydown', 'KeyV')
    expect(input.consumeStabilityAssistToggle()).toBe(true)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(true)
    expect(input.consumeStabilityAssistToggle()).toBe(null)

    fake.fire('keyup', 'KeyV')
    fake.fire('keydown', 'KeyV')
    expect(input.consumeStabilityAssistToggle()).toBe(false)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(false)
    input.dispose()
  })

  it('restores a persisted stability-assist state before flight input samples', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    input.setStabilityAssist(true)
    expect(input.stabilityAssistEnabled).toBe(true)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(true)
    input.setStabilityAssist(false)
    expect(input.stabilityAssistEnabled).toBe(false)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(false)

    input.dispose()
  })

  it('keeps the stability-assist control state synchronized when changed by settings', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    input.setStabilityAssist(true)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(true)
    input.setStabilityAssist(false)
    expect(input.sampleWithDt(0).stabilityAssist).toBe(false)

    input.dispose()
  })

  it('holds and releases the opt-in speed brake without changing default controls', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true

    expect(input.sampleWithDt(0).airbrake).toBe(false)
    fake.fire('keydown', 'KeyB')
    expect(input.sampleWithDt(0).airbrake).toBe(true)
    fake.fire('keyup', 'KeyB')
    expect(input.sampleWithDt(0).airbrake).toBe(false)

    input.dispose()
  })

  it('clears queued one-shot controls when focus leaves the window', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true
    fake.fire('keydown', 'KeyM')
    fake.fire('blur', '')
    expect(input.consumeAudioToggle()).toBe(false)
    input.dispose()
  })

  it('clears stale controls at the live-flight boundary', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)

    // Title/menu input is intentionally observed by the shared window target,
    // but it must not become a held control when Play takes ownership.
    fake.fire('keydown', 'KeyW')
    fake.fire('keydown', 'ShiftLeft')
    input.setFlightLive(true)
    expect(input.sampleWithDt(0).pitch).toBe(0)
    expect(input.sampleWithDt(0.05).throttle).toBe(0)
    expect(input.sampleWithDt(0).boost).toBe(false)

    fake.fire('keydown', 'KeyW')
    fake.fire('keydown', 'KeyC')
    expect(input.sampleWithDt(0).pitch).toBe(1)
    input.setFlightLive(false)
    expect(input.sampleWithDt(0).pitch).toBe(0)
    expect(input.consumeCameraToggle()).toBe(false)

    // A repeated false sync also scrubs keys collected by the title context.
    fake.fire('keydown', 'KeyD')
    input.setFlightLive(false)
    input.setFlightLive(true)
    expect(input.sampleWithDt(0).yaw).toBe(0)
    input.dispose()
  })

  it('reads a standard gamepad with dead zones and trigger throttle', () => {
    vi.stubGlobal('navigator', {
      getGamepads: () => [{
        connected: true,
        axes: [.6, -.7, .4],
        buttons: [
          { pressed: true, value: 1 },
          {}, {}, {}, { pressed: true, value: 1 }, {},
          { pressed: false, value: 0.1 },
          { pressed: false, value: 0.8 },
        ],
      }],
    })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true
    const controls = input.sampleWithDt(1)
    expect(controls.roll).toBeGreaterThan(0.5)
    expect(controls.pitch).toBeGreaterThan(0.5)
    expect(controls.yaw).toBeGreaterThan(0.2)
    expect(controls.boost).toBe(true)
    expect(controls.airbrake).toBe(true)
    expect(controls.throttle).toBeCloseTo(0.063, 5)
    fake.fire('keydown', 'KeyW')
    expect(input.sampleWithDt(.05).pitch).toBe(1)
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('queues standard gamepad camera and gear edges without repeating held buttons', () => {
    const pad = {
      connected: true,
      axes: [0, 0, 0],
      buttons: [
        {}, {}, { pressed: true }, { pressed: true }, {}, {}, {}, {},
      ],
    }
    vi.stubGlobal('navigator', { getGamepads: () => [pad] })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true

    input.sampleWithDt(1)
    expect(input.consumeCameraToggle()).toBe(true)
    expect(input.consumeGearToggle()).toBe(true)

    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeCameraToggle()).toBe(false)
    expect(input.consumeGearToggle()).toBe(false)

    pad.buttons[2] = { pressed: false }
    pad.buttons[3] = { pressed: false }
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    pad.buttons[2] = { pressed: true }
    pad.buttons[3] = { pressed: true }
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeCameraToggle()).toBe(true)
    expect(input.consumeGearToggle()).toBe(true)
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('queues standard gamepad utility edges and clears them on release', () => {
    const pad: {
      connected: boolean
      axes: number[]
      buttons: Array<{ pressed?: boolean; value?: number }>
    } = {
      connected: true,
      axes: [0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }
    const press = (index: number): void => { pad.buttons[index] = { pressed: true } }
    press(1)
    press(8)
    press(12)
    press(13)
    press(14)
    press(15)
    press(9)
    vi.stubGlobal('navigator', { getGamepads: () => [pad] })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true

    input.sampleWithDt(1)
    expect(input.consumeStabilityAssistToggle()).toBe(true)
    expect(input.consumeAudioToggle()).toBe(true)
    expect(input.consumeWeatherCycle()).toBe(true)
    expect(input.consumeReset()).toBe(true)
    expect(input.consumeGhostToggle()).toBe(true)
    expect(input.consumeRadarTargetCycle()).toBe(true)
    expect(input.consumePauseToggle()).toBe(true)

    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeStabilityAssistToggle()).toBe(null)
    expect(input.consumeAudioToggle()).toBe(false)
    expect(input.consumeWeatherCycle()).toBe(false)
    expect(input.consumeGhostToggle()).toBe(false)
    expect(input.consumeRadarTargetCycle()).toBe(false)
    expect(input.consumePauseToggle()).toBe(false)

    pad.buttons = Array.from({ length: 16 }, () => ({ pressed: false }))
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    press(1)
    press(8)
    press(12)
    press(13)
    press(14)
    press(15)
    press(9)
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeStabilityAssistToggle()).toBe(false)
    expect(input.consumeAudioToggle()).toBe(true)
    expect(input.consumeWeatherCycle()).toBe(true)
    expect(input.consumeReset()).toBe(true)
    expect(input.consumeGhostToggle()).toBe(true)
    expect(input.consumeRadarTargetCycle()).toBe(true)
    expect(input.consumePauseToggle()).toBe(true)
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('reports debounced controller link transitions without repeating steady state', () => {
    const pad = {
      connected: true,
      axes: [0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }
    vi.stubGlobal('navigator', { getGamepads: () => [pad] })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true

    input.sampleWithDt(1)
    expect(input.consumeGamepadConnection()).toBe('connected')
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeGamepadConnection()).toBe(null)

    pad.connected = false
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeGamepadConnection()).toBe(null)
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeGamepadConnection()).toBe('disconnected')
    input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)
    expect(input.consumeGamepadConnection()).toBe(null)

    input.dispose()
    vi.unstubAllGlobals()
  })

  it('fails closed when a browser returns malformed gamepad payloads', () => {
    vi.stubGlobal('navigator', {
      getGamepads: () => ({ connected: true }),
    })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true

    expect(() => input.sampleWithDt(1)).not.toThrow()
    expect(input.sampleWithDt(0)).toMatchObject({
      pitch: 0,
      roll: 0,
      yaw: 0,
      throttle: 0,
      boost: false,
      airbrake: false,
    })
    expect(input.consumePauseToggle()).toBe(false)

    vi.stubGlobal('navigator', {
      getGamepads: () => [{ connected: true }],
    })
    expect(() => input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 2)).not.toThrow()
    expect(input.sampleWithDt(0)).toMatchObject({ pitch: 0, roll: 0, yaw: 0 })
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('clears stale controller axes immediately when focus leaves', () => {
    vi.stubGlobal('navigator', {
      getGamepads: () => [{
        connected: true,
        axes: [.8, -.8, .8],
        buttons: [{ pressed: true, value: 1 }, {}, {}, {}, {}, {}, {}, { value: 1 }],
      }],
    })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true
    const active = input.sampleWithDt(0)
    expect(active.roll).toBeGreaterThan(0.7)
    expect(active.boost).toBe(true)

    fake.fire('blur', '')
    input.flightLive = false
    const cleared = input.sampleWithDt(GAMEPAD_POLL_INTERVAL * 0.25)
    expect(cleared.roll).toBe(0)
    expect(cleared.pitch).toBe(0)
    expect(cleared.yaw).toBe(0)
    expect(cleared.boost).toBe(false)
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('keeps the input surface terminal after disposal', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.setFlightLive(true)
    fake.fire('keydown', 'KeyW')
    input.sampleWithDt(0)

    input.dispose()
    input.dispose()
    input.setFlightLive(true)
    expect(input.sampleWithDt(.05)).toMatchObject({
      pitch: 0,
      yaw: 0,
      roll: 0,
      throttle: 0,
      boost: false,
    })
    expect(input.consumeCameraToggle()).toBe(false)
  })

  it('normalizes gamepad axes without leaking invalid values', () => {
    expect(normalizeGamepadAxis(0.1)).toBe(0)
    expect(normalizeGamepadAxis(1)).toBe(1)
    expect(normalizeGamepadAxis(-1)).toBe(-1)
    expect(normalizeGamepadAxis(Number.NaN)).toBe(0)
    expect(normalizeGamepadAxis(0.5, Number.NaN)).toBeCloseTo(normalizeGamepadAxis(0.5))
  })

  it('contains malformed frame and controller telemetry', () => {
    vi.stubGlobal('navigator', {
      getGamepads: () => [{
        connected: true,
        axes: [Number.NaN, Number.POSITIVE_INFINITY, Number.NaN],
        buttons: [{ pressed: false, value: false }, {}, {}, {}, {}, {},
          { pressed: false, value: Number.NaN },
          { pressed: false, value: Number.POSITIVE_INFINITY }],
      }],
    })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    input.flightLive = true
    const controls = input.sampleWithDt(Number.NaN)

    expect(controls.pitch).toBe(0)
    expect(controls.roll).toBe(0)
    expect(controls.yaw).toBe(0)
    expect(controls.throttle).toBe(0)
    expect(Number.isFinite(controls.throttle)).toBe(true)

    input.resetFlightControls(Number.NaN)
    expect(input.sampleWithDt(Number.POSITIVE_INFINITY).throttle).toBe(0)
    input.dispose()
    vi.unstubAllGlobals()
  })

  it('repairs malformed control preferences and freezes them after disposal', () => {
    const input = new InputManager(fakeWindow().target)
    input.setKeyboardYawPreference('sideways' as never)
    input.setKeyboardRollPreference(42 as never)
    input.setKeyboardPitchPreference(null as never)
    input.setKeyboardControlScheme('joystick' as never)
    expect(input.keyboardYaw).toBe('a-right')
    expect(input.keyboardRoll).toBe('q-left')
    expect(input.keyboardPitch).toBe('w-up')
    expect(input.keyboardScheme).toBe('arcade')
    input.setKeyboardBindings({ boost: 'KeyG', airbrake: 'KeyG', gear: 'Escape' } as never)
    const repaired = input.bindings
    expect(new Set([repaired.boost, repaired.airbrake, repaired.gear]).size).toBe(3)
    expect(repaired.boost).toBe('KeyG')
    input.setStabilityAssist('yes' as never)
    expect(input.stabilityAssistEnabled).toBe(false)

    input.dispose()
    input.setKeyboardYawPreference('a-left')
    input.setKeyboardRollPreference('q-right')
    input.setKeyboardPitchPreference('w-down')
    input.setKeyboardControlScheme('conventional')
    input.setStabilityAssist(true)
    expect(input.keyboardYaw).toBe('a-right')
    expect(input.keyboardRoll).toBe('q-left')
    expect(input.keyboardPitch).toBe('w-up')
    expect(input.keyboardScheme).toBe('arcade')
    expect(input.stabilityAssistEnabled).toBe(false)
  })

  it('ramps keyboard engine power at a bounded rate and clamps it', () => {
    vi.stubGlobal('navigator', { getGamepads: () => [] })
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    try {
      input.resetFlightControls(0.5)
      fake.fire('keydown', 'ShiftLeft')
      expect(input.sampleWithDt(0.05).throttle).toBeCloseTo(0.59)
      // One long frame cannot jump the throttle further than a normal step.
      expect(input.sampleWithDt(2).throttle).toBeCloseTo(0.68)
      for (let i = 0; i < 20; i++) input.sampleWithDt(0.05)
      expect(input.sampleWithDt(0.05).throttle).toBe(1)
      fake.fire('keyup', 'ShiftLeft')
      fake.fire('keydown', 'Digit1')
      expect(input.sampleWithDt(0.05).throttle).toBeCloseTo(0.91)
      fake.fire('keyup', 'Digit1')
      fake.fire('keydown', 'ControlRight')
      for (let i = 0; i < 30; i++) input.sampleWithDt(0.05)
      expect(input.sampleWithDt(0.05).throttle).toBe(0)
    } finally {
      input.dispose()
      vi.unstubAllGlobals()
    }
  })

  it('resets flight controls to a clamped throttle with the gear down', () => {
    const fake = fakeWindow()
    const input = new InputManager(fake.target)
    fake.fire('keydown', 'KeyW')
    expect(input.sampleWithDt(0).pitch).not.toBe(0)
    input.resetFlightControls(4)
    const controls = input.sampleWithDt(0)
    expect(controls.throttle).toBe(1)
    expect(controls.gearDown).toBe(true)
    input.release('KeyW')
    expect(input.sampleWithDt(0).pitch).toBe(0)
    input.resetFlightControls(-1)
    expect(input.sampleWithDt(0).throttle).toBe(0)
    input.dispose()
  })
})
