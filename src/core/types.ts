import type { Object3D, Quaternion, Vector3 } from 'three'

/** The rig only consumes the presented pose and motion of its subject. */
export interface CameraSubject {
  position: Vector3
  displayPosition: Vector3
  displayOrientation: Quaternion
  velocity: Vector3
  readonly speed: number
  engineState: { afterburnerActive: boolean }
  status: string
  mesh: Object3D
}

/** The flight views toggled by C - see CameraSystem. */
export type CameraMode = 'chase' | 'orbit' | 'cockpit'

export const CAMERA_MODES: readonly CameraMode[] = [
  'chase',
  'orbit',
  'cockpit',
] as const

export const CAMERA_MODE_LABELS: Record<CameraMode, string> = {
  chase: 'external',
  orbit: 'orbit',
  cockpit: 'cockpit',
}
