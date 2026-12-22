/** Public release identity. Keep this separate from internal roadmap chunk IDs. */
export const APP_VERSION = '0.16.1' as const
export const ROADMAP_CHUNK = '11.049' as const
/** Last shipped roadmap chunk, kept explicit so release notes cannot drift. */
export const PREVIOUS_ROADMAP_CHUNK = '11.048' as const
export const RELEASE_NAME = 'High-speed flight' as const

export function appVersionLabel(): string {
  return `v${APP_VERSION}`
}

export function appReleaseLabel(): string {
  return `${appVersionLabel()} / ${RELEASE_NAME}`
}
