import { getTerrainProfile } from './TerrainProfile'
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, Group,
  InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D, Scene, SphereGeometry,
  MeshBasicMaterial, type Camera,
} from 'three'
import { FOG_FAR } from './TerrainSystem'
import { getOpsPad, getOpsPadInto, sampleClimate, type OpsPadSnapshot } from './terrainSample'
import { createClimateSample } from './Geography'
import { getWorldSeed, hash2 } from './noise'
import {
  settlementAnchorForCell, settlementForCell, SETTLEMENT_CELL_SIZE, MAX_LOCAL_ROAD_POINTS,
  type SettlementBuilding, type SettlementPlan, type SettlementRoad,
} from './SettlementPlan'
import * as settlementPlanApi from './SettlementPlan'
import { buildableRegionalLinksForSettlement, regionalRoadKey, roadBetweenSettlements } from './RegionalRoads'
import type { RegionalRoadEndpoint, RegionalRoadLink } from './RegionalRoads'
import { MAX_ROAD_PROFILE_POINTS, MAX_ROAD_SUPPORTS, bridgeSupportPoints, groundRoadJunction } from './RoadSurface'
import { MAX_SETTLEMENT_GROUND_PATCHES, MAX_SETTLEMENT_GROUND_VERTICES } from './SettlementGround'
import { fitRoadTerrainSteps } from './RoadTerrainFit'
import { computeSurfaceNormals } from './SurfaceNormals'
import { SurfaceDraper } from './SurfaceDraper'
import { groundSamplerRevision } from './ground'
import type { SettlementWorkerReply, SettlementWorkerRequest, ProtectedSettlementSpec } from './settlement.worker'
import type { RadarLandmark } from '../systems/RadarSystem'
import { normalizeRenderQuality, type RenderQuality } from '../core/RenderQuality'
import { WorkerWatchdog } from '../core/WorkerWatchdog'
import { warmupMaterials, type WarmupRenderer } from '../core/RendererWarmup'

function isSettlementWorkerReply(value: unknown): value is SettlementWorkerReply {
  if (!isRecord(value) || !['settlement', 'road', 'links'].includes(String(value.type)) ||
    typeof value.key !== 'string' || !Number.isFinite(value.generation)) return false
  if (value.type === 'settlement') {
    return value.plan === null || isSettlementPlan(value.plan)
  }
  if (value.type === 'links') {
    if (!Array.isArray(value.links) || value.links.length > 2) return false
    if (value.links.length === 2 && isRecord(value.links[0]) && isRecord(value.links[1]) && value.links[0].key === value.links[1].key) return false
    for (const link of value.links) {
      if (!isRecord(link) || !isRoadEndpoint(link.from) || !isRoadEndpoint(link.to) ||
        link.from.id >= link.to.id || link.key !== regionalRoadKey(link.from, link.to)) return false
      const source = link.from.id === value.key ? link.from : link.to.id === value.key ? link.to : null
      if (!source || (source.kind === 'village' && value.links.length > 1)) return false
    }
    return true
  }
  return (value.road === null || isSettlementRoad(value.road)) &&
    typeof value.fromId === 'string' && typeof value.toId === 'string'
}

function isRoadEndpoint(value: unknown): value is RegionalRoadEndpoint {
  return isRecord(value) && typeof value.id === 'string' && typeof value.biome === 'string'
    && (value.kind === 'city' || value.kind === 'village')
    && ['x', 'y', 'z', 'radius'].every(key => isFiniteNumber(value[key]))
    && Array.isArray(value.roads) && value.roads.length === 1
    && isSettlementRoad(value.roads[0]) && value.roads[0].points.length === 1
    && value.roads[0].points[0]!.structure === 'ground' && !value.roads[0].points[0]!.bridge
}

function isSettlementPlan(value: unknown): value is SettlementPlan {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.biome !== 'string' ||
    (value.kind !== 'city' && value.kind !== 'village') ||
    !isFiniteNumber(value.x) || !isFiniteNumber(value.y) ||
    !isFiniteNumber(value.z) || !isFiniteNumber(value.radius) ||
    !Array.isArray(value.buildings) || !Array.isArray(value.roads)) return false
  for (const building of value.buildings) if (!isSettlementBuilding(building)) return false
  let roadPoints = 0
  for (const road of value.roads) {
    if (!isSettlementRoad(road)) return false
    roadPoints += road.points.length
    if (roadPoints > MAX_LOCAL_ROAD_POINTS) return false
  }
  if (value.ground !== undefined) {
    if (!Array.isArray(value.ground) || value.ground.length > MAX_SETTLEMENT_GROUND_PATCHES) return false
    let vertices = 0
    for (const patch of value.ground) {
      if (!isRecord(patch) || !['park', 'plaza', 'field', 'forecourt', 'path'].includes(String(patch.use)) ||
        !isFiniteNumber(patch.color) || !Array.isArray(patch.positions) || patch.positions.length % 9 ||
        patch.positions.length / 3 > MAX_SETTLEMENT_GROUND_VERTICES ||
        !patch.positions.every(isFiniteNumber)) return false
      vertices += patch.positions.length / 3
      if (vertices > MAX_SETTLEMENT_GROUND_VERTICES) return false
    }
  }
  return true
}

function isSettlementBuilding(value: unknown): value is SettlementBuilding {
  if (!isRecord(value) || !isFiniteNumber(value.x) || !isFiniteNumber(value.y) ||
    !isFiniteNumber(value.z) || !isFiniteNumber(value.width) || !isFiniteNumber(value.depth) ||
    !isFiniteNumber(value.height) || !isFiniteNumber(value.yaw) ||
    !isFiniteNumber(value.wallColor) || !isFiniteNumber(value.roofColor)) return false
  if (value.service !== undefined) {
    const service = value.service
    if (!isRecord(service) || !['x', 'y', 'z', 'yaw'].every(key => isFiniteNumber(service[key]))) return false
  }
  return (value.shape === 'block' || value.shape === 'slab' || value.shape === 'tower' ||
    value.shape === 'stepped' || value.shape === 'hangar') &&
    (value.roof === 'pitched' || value.roof === 'flat')
}

function isSettlementRoad(value: unknown): value is SettlementRoad {
  if (!isRecord(value) || !isFiniteNumber(value.width) || value.width <= 0 ||
    !Array.isArray(value.points) || value.points.length > MAX_ROAD_PROFILE_POINTS ||
    value.gateway !== undefined && typeof value.gateway !== 'boolean') return false
  for (const point of value.points) {
    if (!isRecord(point)) return false
    if (!isFiniteNumber(point.x) || !isFiniteNumber(point.y) || !isFiniteNumber(point.z) ||
      point.leftX !== undefined && !isFiniteNumber(point.leftX) ||
      point.leftY !== undefined && !isFiniteNumber(point.leftY) ||
      point.leftZ !== undefined && !isFiniteNumber(point.leftZ) ||
      point.rightX !== undefined && !isFiniteNumber(point.rightX) ||
      point.rightY !== undefined && !isFiniteNumber(point.rightY) ||
      point.rightZ !== undefined && !isFiniteNumber(point.rightZ) ||
      point.groundY !== undefined && !isFiniteNumber(point.groundY) ||
      point.leftGroundY !== undefined && !isFiniteNumber(point.leftGroundY) ||
      point.rightGroundY !== undefined && !isFiniteNumber(point.rightGroundY) ||
      point.shoulderLeftY !== undefined && !isFiniteNumber(point.shoulderLeftY) ||
      point.shoulderRightY !== undefined && !isFiniteNumber(point.shoulderRightY) ||
      point.bridge !== undefined && typeof point.bridge !== 'boolean' ||
      point.structure !== undefined && !['ground', 'bridge', 'embankment', 'viaduct'].includes(String(point.structure))) return false
  }
  return true
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function finiteWeather01(value: number): number {
  return Number.isFinite(value) ? MathUtils.clamp(value, 0, 1) : 0
}

// Terrain horizon growth must not quadruple settlement planning work.
const LOAD_RADIUS = Math.min(FOG_FAR, 15120)
const DETAIL_RADIUS = 4200
const ROAD_LOAD_RADIUS = LOAD_RADIUS + 3000
const ROAD_KEEP_RADIUS = ROAD_LOAD_RADIUS + 5000
// Protected landmarks only need another admission attempt when the stream
// changes or a budget slot opens. A short retry window still catches an
// aircraft moving into range without scanning and filtering the queue every
// render frame while the anchor is off-screen or the budget is full.
const PROTECTED_RETRY_INTERVAL_FRAMES = 12

interface SettlementQueueJob {
  cx: number
  cz: number
  key: string
  /** Cached focus-relative priority, refreshed on stream-cell changes. */
  score: number
  /** Cached geometric distance used for stable tie-breaking. */
  distance: number
}

/** Resolve the bounded landmark-aware queue priority once per pending cell. */
function settlementQueuePriority(
  cx: number,
  cz: number,
  distance: number,
  pad: OpsPadSnapshot | null,
): number {
  let anchor: 'city' | 'village' | null = null
  try {
    anchor = settlementPlanApi.settlementAnchorForCell?.(cx, cz, pad) ?? null
  } catch {
    // A partial test or worker harness may omit the optional anchor resolver.
  }
  const bonus = anchor === 'city' ? 12000 : anchor === 'village' ? 8000 : 0
  return distance - bonus
}

// Waterfront and bridge presentation probes run serially during attachment.
// Reuse one climate record so visual settlement details do not allocate a full
// biome-weight sample for every shoreline or pier point.
const settlementRuntimeClimateScratch = createClimateSample()

// These secondary meshes improve close-range readability but do not define
// settlement silhouettes or collision routes. Low quality can drop them as a
// group, reducing draw calls without hiding buildings, roads, or landmarks.
const DECORATIVE_SETTLEMENT_DETAIL_NAMES = new Set([
  'SettlementStreetLightPoles',
  'SettlementStreetLightGlow',
  'SettlementWaterfrontDecks',
  'SettlementWaterfrontPosts',
  'SettlementRoadMarkings',
])

// Generation can be generous without letting a dense slice of the world turn
// into an unbounded set of instance buffers or road meshes around the player.
export const MAX_LOADED_SETTLEMENTS = 4
export const MAX_LOADED_BUILDINGS = 1500
/** Roads stream independently from settlement building roots. */
export const MAX_LOADED_REGIONAL_ROADS = 6

/** Coarse collision bins keep the exact building tests local in large cities. */
const COLLISION_BUCKET_SIZE = 512
interface CollisionIndex {
  radius: number
  buckets: Map<number, Map<number, CollisionBuilding[]>>
}

interface CollisionBuilding {
  building: SettlementBuilding
  cosYaw: number
  sinYaw: number
  halfWidth: number
  halfDepth: number
  /** Last multi-bucket query that visited this building. */
  seenToken: number
  boxOnly?: boolean
}
const collisionIndexes = new WeakMap<SettlementPlan, CollisionIndex>()
const exactCollisionBoxes = new WeakSet<SettlementBuilding>()
let collisionQueryToken = 0

export interface SettlementCollisionPadding {
  readonly x: number
  readonly y: number
  readonly z: number
}

// The broadphase margin covers the jet envelope used by World.hitObstacleSegment
// as well as the fixed settlement jet margin. Keeping this generous avoids
// rebuilding indexes when a probe crosses a coarse bucket boundary.
const COLLISION_INDEX_MARGIN = 10

/** Lower values are protected spawn landmarks and should stream first. */
export function settlementLoadPriority(plan: Pick<SettlementPlan, 'anchor' | 'kind'>): number {
  if (plan.anchor === 'city') return 0
  if (plan.anchor === 'village') return 1
  return plan.kind === 'city' ? 2 : 3
}

/** Oriented walls and roof volumes with a small jet margin. */
export function hitsSettlement(
  plan: SettlementPlan,
  x: number,
  y: number,
  z: number,
  padding?: SettlementCollisionPadding,
): boolean {
  const index = getCollisionIndex(plan)
  const paddingX = Number.isFinite(padding?.x) ? Math.max(0, padding!.x) : 0
  const paddingY = Number.isFinite(padding?.y) ? Math.max(0, padding!.y) : 0
  const paddingZ = Number.isFinite(padding?.z) ? Math.max(0, padding!.z) : 0
  const queryRadius = Math.hypot(paddingX, paddingZ)
  const planRadius = index.radius + queryRadius
  const planDx = x - plan.x
  const planDz = z - plan.z
  if (planDx * planDx + planDz * planDz > planRadius * planRadius) return false
  const minBucketX = Math.floor((x - paddingX) / COLLISION_BUCKET_SIZE)
  const maxBucketX = Math.floor((x + paddingX) / COLLISION_BUCKET_SIZE)
  const minBucketZ = Math.floor((z - paddingZ) / COLLISION_BUCKET_SIZE)
  const maxBucketZ = Math.floor((z + paddingZ) / COLLISION_BUCKET_SIZE)
  const multiBucket = minBucketX !== maxBucketX || minBucketZ !== maxBucketZ
  const queryToken = multiBucket ? nextCollisionQueryToken() : 0
  for (let bucketX = minBucketX; bucketX <= maxBucketX; bucketX++) {
    const column = index.buckets.get(bucketX)
    if (!column) continue
    for (let bucketZ = minBucketZ; bucketZ <= maxBucketZ; bucketZ++) {
      const bucket = column.get(bucketZ)
      if (!bucket) continue
      for (const candidate of bucket) {
        if (queryToken !== 0) {
          if (candidate.seenToken === queryToken) continue
          candidate.seenToken = queryToken
        }
        const b = candidate.building
        const dx = x - b.x, dz = z - b.z
        const lx = Math.abs(dx * candidate.cosYaw - dz * candidate.sinYaw)
        const lz = Math.abs(dx * candidate.sinYaw + dz * candidate.cosYaw)
        const localPaddingWidth = Math.abs(candidate.cosYaw) * paddingX + Math.abs(candidate.sinYaw) * paddingZ
        const localPaddingDepth = Math.abs(candidate.sinYaw) * paddingX + Math.abs(candidate.cosYaw) * paddingZ
        const halfWidth = candidate.halfWidth + localPaddingWidth
        const halfDepth = candidate.halfDepth + localPaddingDepth
        if (candidate.boxOnly) {
          if (lx <= halfWidth && lz <= halfDepth && y >= b.y - paddingY && y <= b.y + b.height + paddingY) return true
          continue
        }
        if (y < b.y - 2 - paddingY || lx > halfWidth || lz > halfDepth) continue
        const top = b.y + b.height
        const shape = b.shape ?? 'block'
        if (shape === 'tower' && (lx / halfWidth) ** 2 + (lz / halfDepth) ** 2 > 1) continue
        if (shape === 'stepped' && y > b.y + b.height * .68 + 2 + paddingY
          && (lx > b.width * .34 + 2.6 + localPaddingWidth || lz > b.depth * .36 + 2.6 + localPaddingDepth)) continue
        if (y <= top + 2 + paddingY) return true
        if (b.roof === 'pitched') {
          const roofHeight = Math.min(b.width, b.depth) * .3
            * Math.max(0, 1 - Math.max(0, lx - 2 - localPaddingWidth) / (b.width / 2 + .6 + localPaddingWidth))
          if (y <= top + roofHeight + 2 + paddingY) return true
          continue
        }
        if (y <= top + 3.2 + paddingY) return true
        if (plan.kind === 'city' && b.height > 250 && y <= top + b.height * .1 + 2 + paddingY
          && lx <= b.width * .24 + 2 + localPaddingWidth && lz <= b.depth * .275 + 2 + localPaddingDepth) return true
      }
    }
  }
  return false
}

function getCollisionIndex(plan: SettlementPlan): CollisionIndex {
  const cached = collisionIndexes.get(plan)
  if (cached) return cached

  const buckets = new Map<number, Map<number, CollisionBuilding[]>>()
  let radius = 0
  const collisionParts: { building: SettlementBuilding; boxOnly?: boolean }[] = []
  for (const building of plan.buildings) {
    collisionParts.push({ building, boxOnly: exactCollisionBoxes.has(building) })
    if (building.service) {
      const s = building.service, c = Math.cos(s.yaw), sn = Math.sin(s.yaw)
      const part = (dx: number, dz: number, y: number, width: number, height: number, depth: number) =>
        collisionParts.push({ boxOnly: true, building: { ...building, x: s.x + c * dx + sn * dz,
          z: s.z - sn * dx + c * dz, y: s.y + y, width, height, depth, yaw: s.yaw, roof: 'flat', shape: 'block', service: undefined } })
      part(0, 0, 6.275, 25, .85, 17)
      for (let j = 0; j < 4; j++) {
        part(j % 2 ? 10 : -10, j < 2 ? -6 : 6, 0, .6, 6.4, .6)
        part(j % 2 ? 5 : -5, j < 2 ? -3 : 3, 0, 1.3, 2, .9)
      }
    }
  }
  for (const building of roadObstacleBuildings(plan.roads)) collisionParts.push({ building, boxOnly: true })
  if (plan.anchor && plan.buildings.length) {
    let roof = plan.buildings[0]!
    for (const building of plan.buildings) if (building.y + building.height > roof.y + roof.height) roof = building
    const height = plan.kind === 'city' ? 45 : 18, width = plan.kind === 'city' ? 1.8 : 1
    const roofHeight = roof.roof === 'pitched' ? Math.min(roof.width, roof.depth) * .3 : 1.2
    collisionParts.push({ boxOnly: true, building: { ...roof, service: undefined, shape: 'block', roof: 'flat',
      y: roof.y + roof.height + roofHeight, width, depth: width, height } })
  }
  for (const { building, boxOnly } of collisionParts) {
    const extent = Math.hypot(building.width, building.depth) / 2 + COLLISION_INDEX_MARGIN
    radius = Math.max(radius, Math.hypot(building.x - plan.x, building.z - plan.z) + extent)
    const minX = Math.floor((building.x - extent) / COLLISION_BUCKET_SIZE)
    const maxX = Math.floor((building.x + extent) / COLLISION_BUCKET_SIZE)
    const minZ = Math.floor((building.z - extent) / COLLISION_BUCKET_SIZE)
    const maxZ = Math.floor((building.z + extent) / COLLISION_BUCKET_SIZE)
    const indexed: CollisionBuilding = {
      building,
      cosYaw: Math.cos(building.yaw),
      sinYaw: Math.sin(building.yaw),
      halfWidth: building.width / 2 + (boxOnly ? 0 : 2.6),
      halfDepth: building.depth / 2 + (boxOnly ? 0 : 2.6),
      boxOnly,
      seenToken: 0,
    }
    for (let bx = minX; bx <= maxX; bx++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        let column = buckets.get(bx)
        if (!column) {
          column = new Map<number, CollisionBuilding[]>()
          buckets.set(bx, column)
        }
        const bucket = column.get(bz)
        if (bucket) bucket.push(indexed)
        else column.set(bz, [indexed])
      }
    }
  }

  const index = { radius, buckets }
  collisionIndexes.set(plan, index)
  return index
}

function nextCollisionQueryToken(): number {
  collisionQueryToken = collisionQueryToken >= Number.MAX_SAFE_INTEGER
    ? 1
    : collisionQueryToken + 1
  return collisionQueryToken
}

function roofGeometry(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([
    -.5, 0, -.5, .5, 0, -.5, 0, 1, -.5,
    -.5, 0, .5, .5, 0, .5, 0, 1, .5,
  ], 3))
  geometry.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4])
  geometry.computeVertexNormals()
  return geometry
}

function segmentDistanceSquared(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / Math.max(1, dx * dx + dz * dz)))
  const rx = px - ax - dx * t
  const rz = pz - az - dz * t
  return rx * rx + rz * rz
}

/** Exact route proximity prevents a curved connector disappearing near its bend. */
function roadDistanceSquared(px: number, pz: number, road: SettlementRoad): number {
  let nearest = Infinity
  for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1]!, b = road.points[i]!
    nearest = Math.min(nearest, segmentDistanceSquared(px, pz, a.x, a.z, b.x, b.z))
  }
  return nearest
}

/** Developer-only on-demand sampling of the actual road triangles. */
function inspectRoadHeight(root: Group | undefined, material: MeshStandardMaterial, x: number, z: number): number | null {
  if (!root) return null
  let height = -Infinity
  root.traverse(object => {
    if (!(object instanceof Mesh) || object.material !== material) return
    const positions = object.geometry.getAttribute('position')
    const indices = object.geometry.getIndex()
    const px = x - root.position.x, pz = z - root.position.z
    for (let i = 0; i + 2 < (indices?.count ?? positions.count); i += 3) {
      const ia = indices?.getX(i) ?? i, ib = indices?.getX(i + 1) ?? i + 1, ic = indices?.getX(i + 2) ?? i + 2
      const ax = positions.getX(ia), az = positions.getZ(ia), bx = positions.getX(ib), bz = positions.getZ(ib)
      const cx = positions.getX(ic), cz = positions.getZ(ic)
      if (px < Math.min(ax, bx, cx) - .01 || px > Math.max(ax, bx, cx) + .01 ||
        pz < Math.min(az, bz, cz) - .01 || pz > Math.max(az, bz, cz) + .01) continue
      const denominator = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
      if (Math.abs(denominator) < 1e-8) continue
      const a = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / denominator
      const b = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / denominator
      if (a < -.001 || b < -.001 || a + b > 1.001) continue
      height = Math.max(height, root.position.y + a * positions.getY(ia) + b * positions.getY(ib) + (1 - a - b) * positions.getY(ic))
    }
  })
  return Number.isFinite(height) ? height : null
}

function *createRoadGeometrySteps(roads: SettlementRoad[], originX: number, originY: number, originZ: number,
  groundOffset?: number, junctionRoad?: SettlementRoad, innerScale?: number, terrainFit = false): Generator<void, BufferGeometry | null> {
  const positions: number[] = [], offsets: number[] = []
  let indices: number[] = []
  const centres = new Map<string, number>()
  const add = (x: number, y: number, z: number, offset: number): number => {
    const index = positions.length / 3
    positions.push(x - originX, y - originY, z - originZ); offsets.push(offset)
    return index
  }
  const centre = (x: number, y: number, z: number): number => {
    // Weld in the same Float32 coordinate space the renderer/draper consumes.
    const key = `${Math.fround(x - originX)},${Math.fround(z - originZ)}`
    const existing = centres.get(key)
    if (existing !== undefined) return existing
    const index = add(x, y, z, groundOffset!)
    centres.set(key, index); return index
  }
  const isGround = (point: SettlementRoad['points'][number]) =>
    !point.bridge && (point.structure === undefined || point.structure === 'ground')
  let processed = 0
  for (const road of roads) {
    if (++processed % 64 === 0) yield
    if (road.points.length < 2) continue
    const hollow = innerScale !== undefined
    const wide = !hollow && groundOffset !== undefined && road.width >= 4
    let previousLeft = 0, previousMiddle = 0, previousInnerRight = 0, previousRight = 0
    let previousBottomLeft = 0, previousBottomRight = 0, previousFit = false
    for (let i = 0; i < road.points.length; i++) {
      if (i && i % 128 === 0) yield
      const point = road.points[i]!, previous = road.points[Math.max(0, i - 1)]!
      const next = road.points[Math.min(road.points.length - 1, i + 1)]!
      const length = Math.hypot(next.x - previous.x, next.z - previous.z) || 1
      const nx = -(next.z - previous.z) / length * road.width / 2
      const nz = (next.x - previous.x) / length * road.width / 2
      // Keep engineered transition anchors fixed, matching their deck/fill.
      const fit = groundOffset !== undefined && isGround(point) && isGround(previous) && isGround(next)
      const offset = fit ? groundOffset! : -1
      const leftX = point.leftX ?? point.x + nx, leftZ = point.leftZ ?? point.z + nz
      const rightX = point.rightX ?? point.x - nx, rightZ = point.rightZ ?? point.z - nz
      const leftY = point.leftY ?? point.y, rightY = point.rightY ?? point.y
      const left = add(leftX, leftY, leftZ, offset)
      let middle = 0, innerRight = 0
      if (hollow) {
        // Keep only the preceding row. A suspended preparation must not retain
        // one JavaScript array per cross-section in addition to its buffers.
        // Leave the asphalt lane open. A full gravel cap can cut through it
        // between draped vertices even when lower at every sampled centre.
        middle = add(point.x + (leftX - point.x) * innerScale!, point.y + (leftY - point.y) * innerScale!,
          point.z + (leftZ - point.z) * innerScale!, terrainFit && fit ? .43 : offset)
        innerRight = add(point.x + (rightX - point.x) * innerScale!, point.y + (rightY - point.y) * innerScale!,
          point.z + (rightZ - point.z) * innerScale!, terrainFit && fit ? .43 : offset)
      } else if (wide) middle = fit ? centre(point.x, point.y, point.z) : add(point.x, point.y, point.z, -1)
      const right = add(rightX, rightY, rightZ, offset)
      if (i) {
        if (hollow) indices.push(previousLeft, left, previousMiddle, previousMiddle, left, middle,
          previousInnerRight, innerRight, previousRight, previousRight, innerRight, right)
        else if (wide) indices.push(previousLeft, left, previousMiddle, previousMiddle, left, middle,
          previousMiddle, middle, previousRight, previousRight, middle, right)
        else indices.push(previousLeft, left, previousRight, previousRight, left, right)
      }
      if (terrainFit && hollow && fit) {
        // Close the exposed soil edge against the terrain, using the same
        // shoulder mesh and drape budget. The inner lip meets the asphalt.
        const bottomLeft = add(leftX, leftY - .3, leftZ, 0)
        const bottomRight = add(rightX, rightY - .3, rightZ, 0)
        if (i && previousFit) indices.push(previousLeft, previousBottomLeft, left,
          left, previousBottomLeft, bottomLeft, previousRight, right, previousBottomRight,
          right, bottomRight, previousBottomRight)
        previousBottomLeft = bottomLeft; previousBottomRight = bottomRight
      }
      previousFit = fit
      previousLeft = left; previousMiddle = middle; previousInnerRight = innerRight; previousRight = right
    }
  }
  if (junctionRoad && groundOffset !== undefined) for (const point of [junctionRoad.points[0], junctionRoad.points.at(-1)]) {
    if (!point || point.bridge || point.structure !== 'ground') continue
    const patch = groundRoadJunction(point, junctionRoad.width,
      (x, z) => sampleClimate(x, z, settlementRuntimeClimateScratch), groundOffset)
    if (!patch) continue
    const ring = new Map<string, number>()
    for (let i = 0; i < patch.length; i += 3) {
      const x = patch[i]!, y = patch[i + 1]!, z = patch[i + 2]!
      if (i % 9 === 0) { indices.push(centre(x, y, z)); continue }
      const key = `${Math.fround(x - originX)},${Math.fround(z - originZ)}`
      let index = ring.get(key)
      if (index === undefined) { index = add(x, y, z, groundOffset); ring.set(key, index) }
      indices.push(index)
    }
  }
  if (!indices.length) return null
  if (terrainFit) indices = yield* fitRoadTerrainSteps(positions, offsets, indices, originX, originZ, (x, z) => {
    const climate = sampleClimate(x, z, settlementRuntimeClimateScratch)
    // Wet grids may promote to non-lattice water detail. Keep their full fit.
    return climate.height > (climate.waterLevel ?? 0) ? climate.height - originY : null
  })
  yield
  const geometry = new BufferGeometry()
  let complete = false
  try {
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    if (groundOffset !== undefined) geometry.setAttribute('groundOffset', new Float32BufferAttribute(offsets, 1))
    geometry.setIndex(indices)
    if (terrainFit) {
      // Regional roads can span several cells. Give the scheduler a chance to
      // stop between buffer conversion, indexed normals and bounds.
      yield
      geometry.setAttribute('normal', new BufferAttribute(new Float32Array(positions.length), 3))
      computeSurfaceNormals(geometry)
      yield
    } else geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    complete = true
    return geometry
  } finally {
    // Until this generator returns, the parent root cannot dispose this mesh.
    if (!complete) geometry.dispose()
  }
}

/** Split long centerlines into readable dashes without adding draw calls. */
function *dashedRoadSteps(roads: SettlementRoad[], dashLength: number, gapLength: number): Generator<void, SettlementRoad[]> {
  const dashed: SettlementRoad[] = []
  const cycle = Math.max(1, dashLength + gapLength)
  for (const road of roads) {
    let travelled = 0
    for (let i = 1; i < road.points.length; i++) {
      if (i % 64 === 0) yield
      const a = road.points[i - 1]!, b = road.points[i]!
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < 1) continue
      for (let cursor = 0; cursor < length;) {
        const phase = (travelled + cursor) % cycle
        if (phase >= dashLength) { cursor += Math.min(length - cursor, cycle - phase); continue }
        const start = cursor / length
        const distance = Math.min(length - cursor, dashLength - phase)
        const end = (cursor + distance) / length
        cursor += Math.max(distance, 1e-6)
        if (distance < .05) continue
        dashed.push({
          width: road.width,
          points: [
            { x: a.x + dx * start, y: a.y + dy * start, z: a.z + dz * start,
              structure: a.structure === 'ground' ? b.structure : a.structure ?? b.structure,
              bridge: a.bridge || b.bridge },
            { x: a.x + dx * end, y: a.y + dy * end, z: a.z + dz * end,
              structure: a.structure === 'ground' ? b.structure : a.structure ?? b.structure,
              bridge: a.bridge || b.bridge },
          ],
        })
      }
      travelled += length
    }
  }
  return dashed
}

/** Keep wet route spans together so a connector can change deck material once. */
function bridgeSpans(road: SettlementRoad): SettlementRoad[] {
  const spans: SettlementRoad[] = []
  let points: SettlementRoad['points'] = []
  for (let i = 0; i < road.points.length; i++) {
    const point = road.points[i]!
    if (point.bridge || point.structure === 'viaduct') {
      if (!points.length && i > 0) points.push(road.points[i - 1]!)
      points.push(point)
    } else if (points.length) {
      points.push(point)
      if (points.length > 1) spans.push({ width: road.width, points })
      points = []
    }
  }
  if (points.length > 1) spans.push({ width: road.width, points })
  return spans
}


/** Bounded bridge deck/support boxes reuse the existing spatial collision
 * index. Geometry below a deck remains open, rather than one solid tall box. */
export function roadObstacleBuildings(roads: readonly SettlementRoad[]): SettlementBuilding[] {
  const parts: SettlementBuilding[] = []
  const box = (x: number, y: number, z: number, width: number, height: number, depth: number, yaw = 0) => {
    const part: SettlementBuilding = { x, y, z, width, height, depth, yaw,
      roof: 'flat', shape: 'block', wallColor: 0, roofColor: 0 }
    exactCollisionBoxes.add(part); parts.push(part)
  }
  for (const road of roads) {
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1]!, b = road.points[i]!
      if (!a.bridge && !b.bridge && a.structure !== 'viaduct' && b.structure !== 'viaduct' &&
        a.structure !== 'embankment' && b.structure !== 'embankment') continue
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
      if (!length) continue
      const fill = !a.bridge && !b.bridge && a.structure !== 'viaduct' && b.structure !== 'viaduct'
      const low = fill ? Math.min(a.groundY ?? a.y, b.groundY ?? b.y) - 1 : Math.min(a.y, b.y) - 1.4
      box((a.x + b.x) / 2, low, (a.z + b.z) / 2, length + road.width * .25,
        Math.max(a.y, b.y) + 1.1 - low, road.width * (fill ? 1.55 : 1.15), -Math.atan2(dz, dx))
    }
    for (const point of bridgeSupportPoints(road)) {
      const bed = (point.groundY ?? point.y - 6) - 3
      box(point.x, bed, point.z, Math.max(1.2, road.width * .1), Math.max(1, point.y - bed), Math.max(1.2, road.width * .1))
    }
  }
  return parts
}

/** Exclude deck spans from asphalt/soil so two coplanar materials never fight. */
function groundedRoadSpans(road: SettlementRoad): SettlementRoad[] {
  const spans: SettlementRoad[] = []
  let points: SettlementRoad['points'] = []
  for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1]!, b = road.points[i]!
    if (a.bridge || b.bridge || a.structure === 'viaduct' || b.structure === 'viaduct') {
      if (points.length > 1) spans.push({ width: road.width, points })
      points = []; continue
    }
    if (!points.length) points.push(a)
    points.push(b)
  }
  if (points.length > 1) spans.push({ width: road.width, points })
  return spans
}

/** One bounded mesh per link for deck thickness/rails or soil approach fills. */
export function roadStructureGeometry(road: SettlementRoad, originX: number, originZ: number,
  bridge: boolean): BufferGeometry | null {
  const positions: number[] = []
  const wall = (ax: number, az: number, ay: number, floorA: number,
    bx: number, bz: number, by: number, floorB: number) => positions.push(
    ax - originX, ay, az - originZ, bx - originX, by, bz - originZ, ax - originX, floorA, az - originZ,
    ax - originX, floorA, az - originZ, bx - originX, by, bz - originZ, bx - originX, floorB, bz - originZ)
  for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1]!, b = road.points[i]!
    const elevated = a.bridge || b.bridge || a.structure === 'viaduct' || b.structure === 'viaduct'
    if (bridge ? !elevated : elevated || (a.structure !== 'embankment' && b.structure !== 'embankment')) continue
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
    if (!length) continue
    const nx = -dz / length * road.width / 2, nz = dx / length * road.width / 2
    const factor = bridge ? 1 : 1.55
    const ax = a.x + (a.leftX !== undefined ? a.leftX - a.x : nx) * factor
    const az = a.z + (a.leftZ !== undefined ? a.leftZ - a.z : nz) * factor
    const bx = b.x + (b.leftX !== undefined ? b.leftX - b.x : nx) * factor
    const bz = b.z + (b.leftZ !== undefined ? b.leftZ - b.z : nz) * factor
    const arx = a.x + (a.rightX !== undefined ? a.rightX - a.x : -nx) * factor
    const arz = a.z + (a.rightZ !== undefined ? a.rightZ - a.z : -nz) * factor
    const brx = b.x + (b.rightX !== undefined ? b.rightX - b.x : -nx) * factor
    const brz = b.z + (b.rightZ !== undefined ? b.rightZ - b.z : -nz) * factor
    if (bridge) {
      wall(ax, az, a.y, a.y - 1.4, bx, bz, b.y, b.y - 1.4)
      wall(brx, brz, b.y, b.y - 1.4, arx, arz, a.y, a.y - 1.4)
      positions.push(
        ax - originX, a.y - 1.4, az - originZ, arx - originX, a.y - 1.4, arz - originZ, bx - originX, b.y - 1.4, bz - originZ,
        arx - originX, a.y - 1.4, arz - originZ, brx - originX, b.y - 1.4, brz - originZ, bx - originX, b.y - 1.4, bz - originZ)
      wall(ax, az, a.y + 1.1, a.y + .15, bx, bz, b.y + 1.1, b.y + .15)
      wall(brx, brz, b.y + 1.1, b.y + .15, arx, arz, a.y + 1.1, a.y + .15)
    } else {
      wall(ax, az, a.y - .08, (a.shoulderLeftY ?? a.leftGroundY ?? a.y) - .3,
        bx, bz, b.y - .08, (b.shoulderLeftY ?? b.leftGroundY ?? b.y) - .3)
      wall(brx, brz, b.y - .08, (b.shoulderRightY ?? b.rightGroundY ?? b.y) - .3,
        arx, arz, a.y - .08, (a.shoulderRightY ?? a.rightGroundY ?? a.y) - .3)
    }
  }
  if (!positions.length) return null
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals(); geometry.computeBoundingSphere()
  return geometry
}

function localRoadStructureGeometry(roads: SettlementRoad[], x: number, y: number, z: number,
  bridge: boolean): BufferGeometry | null {
  const positions: number[] = []
  for (const road of roads) {
    const geometry = roadStructureGeometry(road, x, z, bridge)
    if (!geometry) continue
    const attribute = geometry.getAttribute('position')
    for (let i = 0; i < attribute.count; i++) positions.push(attribute.getX(i), attribute.getY(i) - y, attribute.getZ(i))
    geometry.dispose()
  }
  if (!positions.length) return null
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals(); geometry.computeBoundingSphere()
  return geometry
}

export interface SettlementStreetLightPoint {
  x: number
  y: number
  z: number
  yaw: number
}

/** Deterministic, capped light positions for city roads. */
export function settlementStreetLightPoints(
  plan: Pick<SettlementPlan, 'kind' | 'x' | 'z' | 'roads'>,
): SettlementStreetLightPoint[] {
  if (plan.kind !== 'city') return []
  const points: SettlementStreetLightPoint[] = []
  const seen = new Set<string>()
  for (let roadIndex = 0; roadIndex < plan.roads.length; roadIndex++) {
    const road = plan.roads[roadIndex]!
    const spacing = road.width > 48 ? 420 : 340
    for (let segmentIndex = 1; segmentIndex < road.points.length; segmentIndex++) {
      const a = road.points[segmentIndex - 1]!, b = road.points[segmentIndex]!
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < spacing * .7) continue
      const nx = -dz / length, nz = dx / length
      for (let distance = 170; distance < length; distance += spacing) {
        const t = distance / length
        const side = (roadIndex + Math.floor(distance / spacing)) % 2 ? -1 : 1
        const offset = road.width * .5 + 38
        const x = a.x + dx * t + nx * offset * side
        const z = a.z + dz * t + nz * offset * side
        // Keep the civic plaza open so the light rhythm frames the space
        // instead of filling it with poles.
        if (Math.hypot(x - plan.x, z - plan.z) < 760) continue
        const key = String(Math.round(x / 120)) + ',' + String(Math.round(z / 120))
        if (seen.has(key)) continue
        seen.add(key)
        points.push({ x, y: a.y + dy * t + .6, z, yaw: Math.atan2(dz, dx) })
        if (points.length >= 72) return points
      }
    }
  }
  return points
}

export interface SettlementWaterfrontPoint {
  x: number
  y: number
  z: number
  yaw: number
  length: number
  width: number
}

/** Find a few real basin edges so settlements can grow rare waterfront docks. */
export function settlementWaterfrontPoints(
  plan: Pick<SettlementPlan, 'kind' | 'x' | 'z' | 'radius'>,
): SettlementWaterfrontPoint[] {
  const points: SettlementWaterfrontPoint[] = []
  const maxPoints = plan.kind === 'city' ? 3 : 1
  const sectors = plan.kind === 'city' ? 18 : 12
  const phase = hash2(Math.floor(plan.x / 240), Math.floor(plan.z / 240)) * Math.PI * 2
  const usedSectors: number[] = []
  const isWater = (biome: string, coastal: number, lake: number, pond: number): boolean =>
    biome === 'water' || biome === 'ocean' || coastal > .72 || lake > .58 || pond > .58
  for (let sector = 0; sector < sectors && points.length < maxPoints; sector++) {
    if (usedSectors.some(other => {
      const delta = Math.abs(sector - other)
      return Math.min(delta, sectors - delta) < 2
    })) continue
    const angle = phase + sector / sectors * Math.PI * 2
    let previous: { x: number; z: number; height: number } | null = null
    for (let step = 0; step < 8; step++) {
      const distance = plan.radius * .76 + step * 180
      const x = plan.x + Math.cos(angle) * distance
      const z = plan.z + Math.sin(angle) * distance
      const climate = sampleClimate(x, z, settlementRuntimeClimateScratch)
      if (!isWater(climate.biome, climate.coastal, climate.features.lake, climate.features.pond)) {
        if (climate.biome !== 'ocean' && climate.biome !== 'water') previous = { x, z, height: climate.height }
        continue
      }
      if (!previous) break
      const waterLevel = climate.waterLevel ?? (climate.biome === 'ocean' ? 0 : .35)
      const waterDistance = distance + 80
      const landDistance = Math.max(plan.radius * .68, distance - 180)
      const dockLength = Math.max(220, Math.min(620, waterDistance - landDistance + 140))
      const centerDistance = landDistance + dockLength * .5
      points.push({
        x: plan.x + Math.cos(angle) * centerDistance,
        y: Math.max(waterLevel + 1.8, previous.height + .35),
        z: plan.z + Math.sin(angle) * centerDistance,
        yaw: Math.PI * .5 - angle,
        length: dockLength,
        width: plan.kind === 'city' ? 24 : 18,
      })
      usedSectors.push(sector)
      break
    }
  }
  return points
}

interface LoadedSettlement { plan: SettlementPlan; root: Group; detail: Group }
interface LoadedRoad { root: Group; from: RegionalRoadEndpoint; to: RegionalRoadEndpoint; road: SettlementRoad; collisionPlan: SettlementPlan }
interface RoadJob { key: string; from: RegionalRoadEndpoint; to: RegionalRoadEndpoint }
interface GraphJob { key: string; cx: number; cz: number; x: number; z: number; kind: 'city' | 'village' }
interface ReadyRoad extends RoadJob { road: SettlementRoad }

export interface SettlementSweepPoint {
  readonly x: number
  readonly y?: number
  readonly z: number
}

/** One bounded vertex-colour draw for parks, paths, fields and forecourts. */
export function settlementGroundGeometry(plan: SettlementPlan): BufferGeometry | null {
  const positions: number[] = [], colors: number[] = [], offsets: number[] = []
  const tint = new Color()
  for (const patch of plan.ground ?? []) {
    tint.setHex(patch.color)
    for (let i = 0; i < patch.positions.length; i += 3) {
      const x = patch.positions[i]!, y = patch.positions[i + 1]!, z = patch.positions[i + 2]!
      positions.push(x - plan.x, y - plan.y, z - plan.z)
      offsets.push(patch.use === 'path' ? .16 : .12)
      const row = patch.use === 'field' ? Math.floor((x - plan.x + (z - plan.z) * .3) / 12) % 2 ? .92 : 1.04 : 1
      colors.push(tint.r * row, tint.g * row, tint.b * row)
    }
  }
  if (!positions.length) return null
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('groundOffset', new Float32BufferAttribute(offsets, 1))
  geometry.computeVertexNormals(); geometry.computeBoundingSphere()
  return geometry
}

/** Independent scenery stream: shared geometry, instanced buildings, no shadow passes. */
export class SettlementSystem {
  readonly root = new Group()
  private readonly box = new BoxGeometry(1, 1, 1)
  private readonly tower = new CylinderGeometry(.5, .5, 1, 8)
  /** Shared civic accents keep city silhouettes varied without per-building draws. */
  private readonly spire = new ConeGeometry(.5, 1, 8)
  /** One shared low-poly marker makes guaranteed landmarks readable through flight fog. */
  private readonly anchorBeacon = new ConeGeometry(.5, 1, 8)
  private readonly dome = new SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI * .5)
  private readonly streetLampPole = new CylinderGeometry(.1, .16, 1, 5)
  private readonly streetLampGlowGeometry = new SphereGeometry(.5, 8, 4)
  private readonly dockDeck = new BoxGeometry(1, 1, 1)
  private readonly dockPost = new CylinderGeometry(.16, .22, 1, 6)
  private readonly roof = roofGeometry()
  private readonly walls = new MeshStandardMaterial({ roughness: .82, metalness: .06 })
  private readonly roofs = new MeshStandardMaterial({ roughness: .95 })
  private readonly cityBeacon = new MeshBasicMaterial({ color: 0xffbd68, transparent: true, opacity: .86, depthWrite: false, fog: false })
  private readonly villageBeacon = new MeshBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: .82, depthWrite: false, fog: false })
  private readonly streetLampPoleMaterial = new MeshStandardMaterial({ color: 0x292824, roughness: .76, metalness: .35 })
  private readonly streetLampGlow = new MeshBasicMaterial({ color: 0xffb45c, transparent: true, opacity: .06, depthWrite: false })
  private readonly dockDeckMaterial = new MeshStandardMaterial({ color: 0x72563e, roughness: .92 })
  private readonly dockPostMaterial = new MeshStandardMaterial({ color: 0x45392d, roughness: .98 })
  private readonly groundMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 1,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  private readonly asphalt = new MeshStandardMaterial({ color: 0x4b4c48, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  private readonly gravelShoulder = new MeshStandardMaterial({ color: 0x887d66, emissive: 0x17140f, emissiveIntensity: .12,
    roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  private readonly streetMark = new MeshStandardMaterial({ color: 0xd2bd6b, emissive: 0x453b16, emissiveIntensity: .12,
    roughness: .82, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  // Regional links need a readable silhouette through the flight fog. A
  // restrained cool emissive lift keeps asphalt visible at distance without
  // making close roads glow or adding another material pass.
  private readonly highway = new MeshStandardMaterial({ color: 0x667176, emissive: 0x182126, emissiveIntensity: .24,
    roughness: .92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  private readonly bridgeDeck = new MeshStandardMaterial({ color: 0x777a76, roughness: .9, metalness: .02,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  // Three.js caches the current instancing/colour variant per material. Give
  // each existing bridge draw type its own material so switching decks/piers
  // does not rebuild shader parameters and uniform lists on every frame.
  private readonly localPierMaterial = this.bridgeDeck.clone()
  private readonly regionalPierMaterial = this.bridgeDeck.clone()
  private readonly highwayMark = new MeshStandardMaterial({ color: 0xe6cf6a, emissive: 0x806825, emissiveIntensity: .38,
    roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  private readonly highwayEdge = new MeshStandardMaterial({ color: 0xd9cf9f, emissive: 0x65582c, emissiveIntensity: .2,
    roughness: .86, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  private readonly roadRain = { value: 0 }
  private readonly roadSnow = { value: 0 }
  private readonly buildingRain = { value: 0 }
  private readonly buildingSnow = { value: 0 }
  private readonly buildingDaylight = { value: 1 }
  /** Stable read-only snapshots for diagnostics and HUD integrations. */
  private readonly weatherEffectsState = { rain: 0, snow: 0 }
  private readonly lightingEffectsState = { daylight: 1 }
  private readonly loaded = new Map<string, LoadedSettlement>()
  /** Bounded collision plan view avoids a Map iterator on every physics sweep. */
  private readonly loadedCollisionPlans: SettlementPlan[] = []
  private readonly roadCollisionPlans: SettlementPlan[] = []
  private readonly radarLandmarkCache: RadarLandmark[] = []
  private readonly connections = new Map<string, LoadedRoad>()
  private readonly checked = new Set<string>()
  private readonly checkedLinks = new Set<string>()
  /** Protected landmarks that must remain discoverable after a stream reset. */
  private readonly protectedAnchors = new Map<'city' | 'village', string>()
  /** Remembers whether a protected cell came from the deterministic fallback. */
  private readonly protectedAnchorKinds = new Map<'city' | 'village', 'city' | 'village'>()
  /** At most two chosen blueprints, retained independently of mesh admission.
   * Fallback cells have different ordinary plans; every graph discovery and
   * worker completion must refer to the selected site, even while unloaded. */
  private readonly protectedPlans = new Map<string, SettlementPlan>()
  private readonly protectedSpecs: ProtectedSettlementSpec[] = []
  private readonly resolveRoadNeighbour = (cx: number, cz: number): SettlementPlan | null =>
    this.protectedPlans.get(`${cx},${cz}`) ?? settlementForCell(cx, cz)
  /** One canonical job per graph edge, retained while one nearby cell owns it. */
  private readonly roadJobs = new Map<string, RoadJob>()
  private readonly roadSources = new Map<string, Set<string>>()
  /** One graph job per nearby cell, sharing the single existing worker slot. */
  private readonly graphQueue = new Map<string, GraphJob>()
  private readonly checkedGraphs = new Set<string>()
  private dispatchTurn = 0
  private queue: SettlementQueueJob[] = []
  /** Reused stream-cell staging containers; crossings are event-driven but can happen frequently at top speed. */
  private readonly wantedCells = new Set<string>()
  private readonly pendingCells: { cx: number; cz: number; key: string }[] = []
  private readonly retainedQueue: SettlementQueueJob[] = []
  private readonly retainedQueueKeys = new Set<string>()
  private linkQueue: RoadJob[] = []
  /** Numeric stream-cell coordinates avoid a string allocation on every frame. */
  private lastCellX = Number.NaN
  private lastCellZ = Number.NaN
  private focusX = 0
  private focusZ = 0
  private protectedRetryPending = false
  private protectedRetryCooldown = 0
  private worker: Worker | null = null
  private inFlight: SettlementWorkerRequest | null = null
  private readonly workerWatchdog = new WorkerWatchdog()
  private ready: { key: string; plan: SettlementPlan }[] = []
  private readyRoads: ReadyRoad[] = []
  /** One private assembly keeps the resident limits intact while work yields. */
  private assembly: { key: string; road: boolean;
    steps: Generator<void, LoadedSettlement | LoadedRoad> } | null = null
  private generation = 0
  private disposed = false
  private renderQuality: RenderQuality = 'balanced'
  private detailRadius = DETAIL_RADIUS
  private roadDetailRadius = ROAD_LOAD_RADIUS
  /** Structured-clone staging record for settlement worker requests. */
  private readonly streamPadSnapshot: OpsPadSnapshot = { x: 0, z: 0, y: 0, yaw: 0 }
  private readonly draper: SurfaceDraper | null
  private readonly renderedHeight: ((x: number, z: number) => number | null) | undefined
  private readonly terrainCoverage: ((minX: number, minZ: number, maxX: number, maxZ: number) => boolean) | undefined

  constructor(scene: Scene, renderedHeight?: (x: number, z: number) => number | null,
    heightRevision?: (x: number, z: number) => number,
    terrainCoverage?: (minX: number, minZ: number, maxX: number, maxZ: number) => boolean) {
    this.renderedHeight = renderedHeight
    this.terrainCoverage = terrainCoverage
    this.draper = renderedHeight ? new SurfaceDraper(renderedHeight, groundSamplerRevision, heightRevision) : null
    this.root.name = 'Settlements'
    this.root.matrixAutoUpdate = false
    scene.add(this.root)
    if (typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('./settlement.worker.ts', import.meta.url), { type: 'module' })
        this.worker.onmessage = (event: MessageEvent<SettlementWorkerReply>) => {
          if (this.disposed) return
          const result = event?.data
          if (!isSettlementWorkerReply(result)) {
            // A worker can stay alive after returning a malformed protocol
            // payload. Fail closed and return the active job through the
            // synchronous path instead of throwing through the render loop or
            // leaving the stream permanently blocked.
            if (this.inFlight) this.handleWorkerFailure()
            return
          }
          // A reseed can clear the stream while the previous worker request is
          // still running. Only the matching request may release the current
          // in-flight slot; an older reply must never unblock or overwrite a
          // newer destination stream.
          const current = this.inFlight
          const matchesCurrent = !!current
            && current.generation === result.generation
            && current.key === result.key
            && current.type === result.type
          if (matchesCurrent && current.type === 'links' && result.type === 'links' &&
            !result.links.every(link => {
              const source = link.from.id === result.key ? link.from : link.to
              if (source.x !== current.x || source.z !== current.z || source.kind !== current.kind) return false
              return [link.from, link.to].every(endpoint => {
                const protectedPlan = this.protectedPlans.get(endpoint.id)
                return !protectedPlan || (protectedPlan.kind === endpoint.kind && protectedPlan.x === endpoint.x &&
                  protectedPlan.y === endpoint.y && protectedPlan.z === endpoint.z && protectedPlan.radius === endpoint.radius)
              })
            })) {
            this.handleWorkerFailure()
            return
          }
          if (matchesCurrent) {
            this.inFlight = null
            this.workerWatchdog.clear()
          }
          if (!matchesCurrent || result.generation !== this.generation) return
          if (result.type === 'settlement') {
            const plan = this.protectedPlans.get(result.key) ?? result.plan
            if (this.checked.has(result.key) && plan) {
              this.scheduleLinks(plan, result.key)
              this.ready.push({ key: result.key, plan })
            }
          } else if (result.type === 'links') {
            if (this.checkedGraphs.has(result.key)) this.queueRoadLinks(result.links, result.key)
          } else if (this.checkedLinks.has(result.key) && result.road) {
            const job = this.roadJobs.get(result.key)
            if (job) this.readyRoads.push({ ...job, road: result.road })
          }
        }
        this.worker.onerror = () => this.handleWorkerFailure()
        this.worker.onmessageerror = () => this.handleWorkerFailure()
      } catch {
        this.worker = null
      }
    }
    for (const material of [this.asphalt, this.gravelShoulder, this.highway, this.bridgeDeck, this.localPierMaterial, this.regionalPierMaterial, this.highwayEdge]) {
      this.configureWeatherRoadMaterial(material)
    }
    this.configureWeatherRoofMaterial()
    // Facade windows live in the body shader, not thousands of separate meshes.
    this.walls.onBeforeCompile = shader => {
      shader.uniforms.settlementRain = this.buildingRain
      shader.uniforms.settlementSnow = this.buildingSnow
      shader.uniforms.settlementDaylight = this.buildingDaylight
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        varying vec2 settlementUv;
        varying float settlementWall;
        varying float settlementSeed;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        settlementWall = 1.0 - abs(normal.y);
        settlementSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(.013, .017))) * 43758.5453);
        settlementUv = uv * vec2(abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 settlementUv;
        varying float settlementWall;
        varying float settlementSeed;
        uniform float settlementRain;
        uniform float settlementSnow;
        uniform float settlementDaylight;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        // Deterministic per-building facade rhythm keeps the skyline from
        // reading as one repeated apartment texture while remaining one draw.
        // A sparse facade rhythm reads as windows at flight scale. The old
        // 8-15 by 7-14 grid made rural buildings look like dark perforated
        // boxes, especially when a village occupied the whole review frame.
        float columns = mix(5.0, 10.0, settlementSeed);
        float rows = mix(4.0, 9.0, fract(settlementSeed * 7.31));
        vec2 grid = settlementUv / vec2(columns, rows);
        vec2 pane = fract(grid + vec2(fract(settlementSeed * 5.1), fract(settlementSeed * 9.7)) * .35);
        vec2 aa = max(fwidth(grid), vec2(.001));
        vec2 windowShape = smoothstep(vec2(.22, .3) - aa, vec2(.22, .3) + aa, pane)
          * (1.0 - smoothstep(vec2(.72, .75) - aa, vec2(.72, .75) + aa, pane));
        float windowMask = settlementWall * windowShape.x * windowShape.y
          * (1.0 - smoothstep(.2, .55, max(aa.x, aa.y)));
        vec3 warmWindows = vec3(1.15, .5, .18);
        vec3 coolWindows = vec3(.075, .12, .15);
        vec3 windowColor = mix(warmWindows, coolWindows, settlementDaylight);
        windowColor = mix(windowColor, vec3(.32, .58, .78), smoothstep(.72, .96, fract(settlementSeed * 13.7)) * .42);
        // High-frequency facade rhythm is useful close to the aircraft but
        // turns into shimmer across a distant skyline. Fade it in view space
        // so far buildings keep their silhouette without spending the same
        // contrast budget as near walls.
        float settlementDetailFade = 1.0 - smoothstep(560.0, 2600.0, length(vViewPosition));
        float lightVariation = mix(.58, 1.0, smoothstep(.18, .82, fract(settlementSeed * 19.1 + grid.x * .13)));
        float windowStrength = windowMask * lightVariation * (.42 + (1.0 - settlementDaylight) * .24);
        windowStrength *= settlementDetailFade;
        diffuseColor.rgb = mix(diffuseColor.rgb, windowColor, windowStrength);
        // Night lighting can leave a whole skyline below the tone-mapper's
        // useful range when the moon is behind cloud or below the horizon.
        // Add a tiny cool facade lift and let the window pattern glow at
        // night. This keeps silhouettes readable without changing daytime
        // materials, adding lights, or creating extra draw calls.
        float nightFactor = 1.0 - settlementDaylight;
        totalEmissiveRadiance += vec3(.012, .018, .03) * nightFactor;
        totalEmissiveRadiance += windowColor * windowMask * nightFactor * settlementDetailFade * .16;
        // A second, low-contrast scale breaks large walls into readable
        // facade panels and floor bands. It is material-only, so villages
        // and cities gain architectural rhythm without extra instance draws.
        float panelPeriod = mix(48.0, 130.0, fract(settlementSeed * 7.4));
        float panelCell = fract(settlementUv.x / panelPeriod);
        float panelEdge = 1.0 - smoothstep(.035, .11, min(panelCell, 1.0 - panelCell));
        float floorPeriod = mix(34.0, 90.0, fract(settlementSeed * 13.2));
        float floorCell = fract(settlementUv.y / floorPeriod);
        float floorEdge = 1.0 - smoothstep(.04, .13, min(floorCell, 1.0 - floorCell));
        vec3 facadeTrim = mix(vec3(.68, .72, .7), vec3(1.04, .92, .72), fract(settlementSeed * 3.7));
        float trimMask = settlementWall * (panelEdge * .7 + floorEdge * .42) * settlementDetailFade;
        diffuseColor.rgb = mix(diffuseColor.rgb, facadeTrim, trimMask * .12);
        diffuseColor.rgb *= 1.0 - settlementRain * .08;
        float wallSnowMask = (1.0 - settlementWall) * settlementSnow * .2;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.68, .74, .8), wallSnowMask);`)
    }
    this.walls.customProgramCacheKey = () => 'settlement-facades-weather-v6'
  }

  setWeatherEffects(rain: number, snow: number, daylight = this.buildingDaylight.value): void {
    const safeRain = finiteWeather01(rain)
    const safeSnow = finiteWeather01(snow)
    const safeDaylight = finiteWeather01(daylight)
    this.roadRain.value = safeRain
    this.roadSnow.value = safeSnow
    this.buildingRain.value = this.roadRain.value
    this.buildingSnow.value = this.roadSnow.value
    this.buildingDaylight.value = safeDaylight
    this.weatherEffectsState.rain = safeRain
    this.weatherEffectsState.snow = safeSnow
    this.lightingEffectsState.daylight = safeDaylight
    this.streetLampGlow.opacity = .06 + (1 - this.buildingDaylight.value) * .72
  }

  get weatherEffects(): Readonly<{ rain: number; snow: number }> {
    return this.weatherEffectsState
  }

  get lightingEffects(): Readonly<{ daylight: number }> {
    return this.lightingEffectsState
  }

  private configureWeatherRoadMaterial(material: MeshStandardMaterial): void {
    material.onBeforeCompile = shader => {
      shader.uniforms.settlementRain = this.roadRain
      shader.uniforms.settlementSnow = this.roadSnow
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nvarying vec3 settlementRoadWorld;\n',
      ).replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nsettlementRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying vec3 settlementRoadWorld;\nuniform float settlementRain;\nuniform float settlementSnow;\n',
      ).replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nfloat roadPuddleField = .5 + .5 * sin(settlementRoadWorld.x * .021 + sin(settlementRoadWorld.z * .013) * 1.7);\nfloat roadPuddleMask = smoothstep(.68, .9, roadPuddleField) * settlementRain;\nroughnessFactor = mix(roughnessFactor, .2, roadPuddleMask * .72 + settlementRain * .05);',
      ).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb *= 1.0 - settlementRain * 0.2;
        float puddleField = .5 + .5 * sin(settlementRoadWorld.x * .021 +
          sin(settlementRoadWorld.z * .013) * 1.7);
        float puddleMask = smoothstep(.68, .9, puddleField) * settlementRain;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .1, .11), puddleMask * .24);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.72, 0.74), settlementSnow * 0.22);`,
      )
    }
    material.customProgramCacheKey = () => 'settlement-road-weather-v3'
  }

  private configureWeatherRoofMaterial(): void {
    this.roofs.onBeforeCompile = shader => {
      shader.uniforms.settlementRain = this.buildingRain
      shader.uniforms.settlementSnow = this.buildingSnow
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        varying float settlementRoofTop;`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        settlementRoofTop = objectNormal.y;`)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying float settlementRoofTop;\nuniform float settlementRain;\nuniform float settlementSnow;\n',
      ).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float roofSnowMask = smoothstep(.34, .92, settlementRoofTop) * settlementSnow * .7;
        diffuseColor.rgb *= 1.0 - settlementRain * .12;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .78, .84), roofSnowMask);`,
      )
    }
    this.roofs.customProgramCacheKey = () => 'settlement-roofs-weather-v1'
  }

  /** Compile the existing material variants even when the initial protected
   * roots have no waterfront, bridge or regional road. The private fixtures
   * are attached only during boot warmup and own no shared asset lifetime. */
  async warmupMaterials(renderer: WarmupRenderer, camera: Camera, scene: Scene): Promise<void> {
    const fixtures = new Group()
    const colored = this.box.clone()
    colored.setAttribute('color', new Float32BufferAttribute(new Float32Array(
      colored.getAttribute('position').count * 3).fill(1), 3))
    const instance = (material: Mesh['material'], tint = false) => {
      const mesh = new InstancedMesh(this.box, material, 1)
      if (tint) mesh.setColorAt(0, new Color(0xffffff))
      fixtures.add(mesh)
    }
    instance(this.walls, true); instance(this.roofs, true); instance(this.localPierMaterial, true)
    for (const material of [this.streetLampPoleMaterial, this.streetLampGlow, this.dockDeckMaterial,
      this.dockPostMaterial, this.regionalPierMaterial]) instance(material)
    for (const material of [this.asphalt, this.gravelShoulder, this.streetMark, this.highway,
      this.bridgeDeck, this.highwayMark, this.highwayEdge, this.cityBeacon, this.villageBeacon]) {
      fixtures.add(new Mesh(this.box, material))
    }
    fixtures.add(new Mesh(colored, this.groundMaterial))
    try { await warmupMaterials(renderer, fixtures, camera, scene) }
    finally {
      fixtures.traverse(object => { if (object instanceof InstancedMesh) { this.removeFoundation(object); object.dispose() } })
      colored.dispose()
    }
  }

  get count(): number { return this.loaded.size }

  private setLoaded(key: string, settlement: LoadedSettlement): void {
    this.loaded.set(key, settlement)
    this.loadedCollisionPlans.push(settlement.plan)
  }

  private deleteLoaded(key: string): LoadedSettlement | undefined {
    const settlement = this.loaded.get(key)
    if (!settlement) return undefined
    this.loaded.delete(key)
    const index = this.loadedCollisionPlans.indexOf(settlement.plan)
    // Keep the bounded view in the same insertion order as the source map.
    // It is small (MAX_LOADED_SETTLEMENTS), and eviction is rare compared to
    // collision/radar reads, so a splice is preferable to silently reordering
    // equal-distance landmarks after a swap-remove.
    if (index >= 0) this.loadedCollisionPlans.splice(index, 1)
    return settlement
  }

  /** Toggle the streamed settlement layer without discarding generated data. */
  setVisible(visible: boolean): void {
    this.root.visible = visible === true
  }

  /** Keep the settlement silhouette and routes while trimming secondary draws on Low. */
  setRenderQuality(quality: RenderQuality): void {
    if (this.disposed) return
    this.renderQuality = normalizeRenderQuality(quality)
    for (const { detail } of this.loaded.values()) this.applyDetailQuality(detail)
  }

  /** Keep secondary settlement meshes inside the active render-quality budget. */
  setDetailRadius(radius: number): void {
    if (this.disposed) return
    this.detailRadius = MathUtils.clamp(
      Number.isFinite(radius) ? radius : DETAIL_RADIUS,
      1200,
      6000,
    )
  }

  /** Keep regional road meshes inside the active render-quality budget. */
  setRoadDetailRadius(radius: number): void {
    if (this.disposed) return
    this.roadDetailRadius = MathUtils.clamp(
      Number.isFinite(radius) ? radius : ROAD_LOAD_RADIUS,
      8000,
      ROAD_KEEP_RADIUS,
    )
  }

  private applyDetailQuality(detail: Group): void {
    const showDecorativeDetail = this.renderQuality !== 'low'
    for (const child of detail.children) {
      if (DECORATIVE_SETTLEMENT_DETAIL_NAMES.has(child.name)) child.visible = showDecorativeDetail
    }
  }
  get buildingCount(): number {
    let count = 0
    for (const plan of this.loadedCollisionPlans) count += plan.buildings.length
    return count
  }
  get pendingCount(): number {
    return (this.assembly ? 1 : 0) + this.queue.length + this.ready.length + this.linkQueue.length + this.graphQueue.size + this.readyRoads.length + (this.inFlight ? 1 : 0)
  }
  get roadCount(): number { return this.connections.size }

  /** Developer-only inspection of a resident route, without generation or cloning. */
  nearestRoadReview(x: number, z: number): { key: string; road: SettlementRoad } | null {
    let result: ReturnType<SettlementSystem['nearestRoadReview']> = null, nearest = Infinity
    for (const [key, connection] of this.connections) {
      const distance = roadDistanceSquared(x, z, connection.road)
      if (distance < nearest) { nearest = distance; result = { key, road: connection.road } }
    }
    return result
  }

  /** Inspect a real connector endpoint only when its local street is loaded. */
  nearestRoadJoinView(x: number, z: number): { x: number; y: number; z: number; dx: number; dz: number; id: string;
    localY: number | null; roadY: number | null; shoulderY: number | null } | null {
    let result: ReturnType<SettlementSystem['nearestRoadJoinView']> = null, nearest = Infinity
    for (const connection of this.connections.values()) for (const end of [false, true]) {
      const plan = end ? connection.to : connection.from
      if (!this.loadedCollisionPlans.some(loaded => loaded.id === plan.id && loaded.kind === plan.kind &&
        loaded.x === plan.x && loaded.z === plan.z)) continue
      const points = connection.road.points
      const point = end ? points.at(-1) : points[0], ahead = end ? points.at(-2) : points[1]
      if (!point || !ahead || point.structure !== 'ground') continue
      const distance = Math.hypot(point.x - x, point.z - z)
      if (distance >= nearest) continue
      const length = Math.hypot(ahead.x - point.x, ahead.z - point.z)
      if (!length) continue
      nearest = distance; result = { x: point.x, y: point.y, z: point.z,
        dx: (ahead.x - point.x) / length, dz: (ahead.z - point.z) / length,
        id: `${connection.from.id}|${connection.to.id}`,
        localY: inspectRoadHeight(this.loaded.get(plan.id)?.root, this.asphalt, point.x, point.z),
        roadY: inspectRoadHeight(connection.root, this.highway, point.x, point.z),
        shoulderY: inspectRoadHeight(connection.root, this.gravelShoulder,
          point.x - (ahead.z - point.z) / length * connection.road.width * .65,
          point.z + (ahead.x - point.x) / length * connection.road.width * .65) }
    }
    return result
  }

  /** On-demand low-altitude artwork target from loaded blueprints only. */
  nearestPlaceView(x: number, z: number, place: 'centre' | 'farm' | 'service' | 'industrial' | 'residential'):
    { x: number; y: number; z: number; yaw: number; kind: SettlementPlan['kind']; id: string; use: string } | null {
    let result: ReturnType<SettlementSystem['nearestPlaceView']> = null, nearest = Infinity
    for (const plan of this.loadedCollisionPlans) for (const building of plan.buildings) {
      const match = place === 'farm' ? building.use === 'barn'
        : place === 'service' ? !!building.service
          : place === 'centre' ? building.district === 'centre' && building.use !== 'office'
            : building.district === place
      if (!match) continue
      const distance = (building.x - x) ** 2 + (building.z - z) ** 2
      if (distance >= nearest) continue
      nearest = distance
      result = { x: building.x, y: building.y + building.height, z: building.z, yaw: building.yaw,
        kind: plan.kind, id: plan.id, use: building.use ?? 'building' }
    }
    return result
  }

  /** Read-only pose for inspecting an actually streamed bridge, not a fixture
   * placed over unrelated water. Invoked on demand by the developer review. */
  nearestBridgeView(x: number, z: number, kind: 'bridge' | 'viaduct' = 'bridge'): { x: number; y: number; z: number; dx: number; dz: number; span: number } | null {
    let result: ReturnType<SettlementSystem['nearestBridgeView']> = null, nearest = Infinity
    const matches = (point: SettlementRoad['points'][number]) => kind === 'bridge' ? point.bridge : point.structure === 'viaduct'
    const inspect = (road: SettlementRoad) => {
      for (let i = 0; i < road.points.length; i++) {
        if (!matches(road.points[i]!)) continue
        const start = i
        while (i + 1 < road.points.length && matches(road.points[i + 1]!)) i++
        const a = road.points[Math.max(0, start - 1)]!, b = road.points[Math.min(road.points.length - 1, i + 1)]!
        const mid = road.points[Math.floor((start + i) / 2)]!
        const distance = Math.hypot(mid.x - x, mid.z - z)
        if (distance >= nearest) continue
        const length = Math.hypot(b.x - a.x, b.z - a.z)
        nearest = distance; result = { x: mid.x, y: mid.y, z: mid.z,
          dx: (b.x - a.x) / Math.max(1, length), dz: (b.z - a.z) / Math.max(1, length), span: length }
      }
    }
    for (const plan of this.loadedCollisionPlans) for (const road of plan.roads) inspect(road)
    for (const connection of this.connections.values()) inspect(connection.road)
    return result
  }

  /** Return nearby loaded landmarks through a fixed-size reusable snapshot. */
  getRadarLandmarks(x: number, z: number, maxRange: number): readonly RadarLandmark[] {
    if (this.disposed) return this.radarLandmarkCache
    const safeX = Number.isFinite(x) ? x : 0
    const safeZ = Number.isFinite(z) ? z : 0
    const range = Number.isFinite(maxRange) ? Math.max(0, maxRange) : 0
    const rangeSquared = range * range
    let count = 0
    for (const plan of this.loadedCollisionPlans) {
      if (count >= MAX_LOADED_SETTLEMENTS) break
      const dx = plan.x - safeX
      const dz = plan.z - safeZ
      if (dx * dx + dz * dz > rangeSquared) continue
      const landmark = this.radarLandmarkCache[count] ?? {
        x: 0, y: 0, z: 0, kind: 'village' as const, name: '', id: '', biome: '',
      }
      landmark.x = plan.x
      landmark.y = plan.y
      landmark.z = plan.z
      landmark.kind = plan.kind
      landmark.name = plan.name ?? ''
      landmark.id = plan.id
      landmark.biome = plan.biome
      this.radarLandmarkCache[count] = landmark
      count++
    }
    this.radarLandmarkCache.length = count
    return this.radarLandmarkCache
  }

  clearAll(): void {
    this.assembly?.steps.return(undefined as never)
    this.assembly = null
    this.draper?.clear()
    this.roadCollisionPlans.length = 0
    for (const settlement of this.loaded.values()) this.remove(settlement)
    for (const connection of this.connections.values()) this.removeRoad(connection)
    this.loaded.clear()
    this.loadedCollisionPlans.length = 0
    this.connections.clear()
    this.checked.clear()
    this.checkedLinks.clear()
    this.protectedAnchors.clear()
    this.protectedAnchorKinds.clear()
    this.protectedPlans.clear()
    this.protectedSpecs.length = 0
    this.graphQueue.clear()
    this.checkedGraphs.clear()
    this.dispatchTurn = 0
    this.roadJobs.clear()
    this.roadSources.clear()
    this.queue = []
    this.wantedCells.clear()
    this.pendingCells.length = 0
    this.retainedQueue.length = 0
    this.retainedQueueKeys.clear()
    this.linkQueue = []
    this.ready = []
    this.readyRoads = []
    // The worker may still be finishing a plan from the previous seed or
    // destination. Let the next update dispatch immediately; stale replies
    // are ignored by the generation check above.
    this.inFlight = null
    this.workerWatchdog.clear()
    this.generation++
    this.lastCellX = Number.NaN
    this.lastCellZ = Number.NaN
    this.focusX = 0
    this.focusZ = 0
    this.protectedRetryPending = false
    this.protectedRetryCooldown = 0
  }

  /**
   * Build the two protected landmarks before the first rendered frame.
   *
   * The normal stream is intentionally asynchronous, but a new world starts
   * with a small queue of ordinary cells that can occupy the settlement budget
   * before the worker reaches the guaranteed city and village. Priming only
   * the deterministic anchors makes those destinations immediately visible;
   * every organic settlement and regional road still uses the worker stream.
   */
  primeAnchors(x: number, z: number): void {
    const pad = getOpsPad()
    if (!pad) return
    const cells = new Set<string>()
    const anchorKinds = new Map<string, 'city' | 'village'>()
    // Scan only the small protected ring. This avoids duplicating the full
    // settlement queue while remaining robust if the anchor cell offset or
    // ring size changes later.
    const padCellX = Math.floor(pad.x / SETTLEMENT_CELL_SIZE)
    const padCellZ = Math.floor(pad.z / SETTLEMENT_CELL_SIZE)
    for (let cx = padCellX - 1; cx <= padCellX + 1; cx++) for (let cz = padCellZ - 1; cz <= padCellZ + 1; cz++) {
      const key = `${cx},${cz}`
      if (cells.has(key)) continue
      const anchor = settlementAnchorForCell(cx, cz, pad)
      if (anchor) {
        cells.add(key)
        anchorKinds.set(key, anchor)
      }
    }
    for (const key of cells) {
      if (this.checked.has(key) || this.loaded.has(key)) continue
      const [cx, cz] = key.split(',').map(Number)
      const plan = settlementForCell(cx!, cz!, anchorKinds.get(key))
      if (!plan) {
        // A deterministic anchor can still fail terrain validation on a
        // future generator revision. Keep the cell checked only when there
        // is no plan to retry, otherwise it would spin every frame.
        this.checked.add(key)
        continue
      }
      const anchor = anchorKinds.get(key)
      if (anchor) {
        this.protectedAnchors.set(anchor, key)
        this.protectedAnchorKinds.set(anchor, anchor)
        this.protectedPlans.set(key, plan)
        this.protectedRetryPending = true
        this.protectedRetryCooldown = 0
      }
      if (this.canLoad(plan, x, z)) {
        this.checked.add(key)
        this.setLoaded(key, this.build(plan))
      } else {
        // Do not permanently consume an anchor when the shared instance
        // budget is temporarily full. Leaving it unchecked lets the normal
        // nearest-first queue retry after an ordinary settlement is evicted.
        this.removeQueuedCell(key)
      }
    }
    // A protected cell can still fail if the new terrain revision puts its
    // entire survey on water or a steep shelf. Try the remaining deterministic
    // ring cells before giving up, forcing the same tier only for this rescue
    // pass so organic rarity remains unchanged everywhere else.
    for (const kind of ['village', 'city'] as const) {
      if (this.protectedAnchors.has(kind)) continue
      let candidates: [number, number][] = []
      try {
        candidates = settlementPlanApi.settlementAnchorCells?.(kind, pad) ?? []
      } catch {
        // Partial SettlementPlan mocks do not need to model fallback anchors.
      }
      for (const [cx, cz] of candidates) {
        const key = `${cx},${cz}`
        if (cells.has(key) || this.checked.has(key) || this.loaded.has(key)) continue
        const plan = settlementForCell(cx, cz, kind)
        if (!plan) continue
        cells.add(key)
        anchorKinds.set(key, kind)
        this.protectedAnchors.set(kind, key)
        this.protectedAnchorKinds.set(kind, kind)
        this.protectedPlans.set(key, plan)
        this.protectedRetryPending = true
        this.protectedRetryCooldown = 0
        if (this.canLoad(plan, x, z)) {
          this.checked.add(key)
          this.setLoaded(key, this.build(plan))
        } else {
          this.removeQueuedCell(key)
        }
        break
      }
    }
    // Resolve both protected sites before discovering any edges. Otherwise
    // the first landmark can permanently queue a link to the second cell's
    // ordinary blueprint before its fallback promotion has been selected.
    this.protectedSpecs.length = 0
    for (const [key, plan] of this.protectedPlans) {
      const [cx, cz] = key.split(',').map(Number)
      this.protectedSpecs.push({ cx: cx!, cz: cz!, kind: plan.kind })
    }
    for (const [key, plan] of this.protectedPlans) this.scheduleLinks(plan, key)
  }

  /**
   * Re-admit a protected landmark if a transient budget or worker handoff
   * rejected it during the previous frame. Ordinary streaming is allowed to
   * fill the queue, but it can never permanently consume the two spawn slots.
   */
  private retryProtectedAnchors(x: number, z: number): void {
    if (!this.protectedAnchors.size || !this.protectedRetryPending || this.protectedRetryCooldown > 0) return
    let retryPending = false
    for (const [kind, key] of this.protectedAnchors) {
      if (this.loaded.has(key) || this.ready.some(result => result.key === key)) continue
      if (this.inFlight?.key === key) continue
      // A protected cell can be re-enqueued by the normal radius scan before
      // this retry runs. Remove that ordinary job so the fallback tier is
      // rebuilt synchronously instead of waiting behind unrelated cells.
      this.removeQueuedCell(key)
      const [cx, cz] = key.split(',').map(Number)
      // Fallback cells are not returned by settlementAnchorForCell, so the
      // ordinary call would rebuild them as a random settlement after a
      // stream reset and the protected landmark would lose its priority.
      const plan = this.protectedPlans.get(key) ?? settlementForCell(cx!, cz!, this.protectedAnchorKinds.get(kind) ?? kind)
      if (!plan) continue
      this.scheduleLinks(plan, key)
      if (!this.canAdmit(plan, x, z)) {
        retryPending = true
        continue
      }
      this.checked.add(key)
      this.ready.push({ key, plan })
    }
    this.protectedRetryPending = retryPending
    if (retryPending) this.protectedRetryCooldown = PROTECTED_RETRY_INTERVAL_FRAMES
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.clearAll()
    this.worker?.terminate(); this.worker = null
    this.root.removeFromParent()
    this.box.dispose(); this.tower.dispose(); this.spire.dispose(); this.anchorBeacon.dispose(); this.dome.dispose()
    this.streetLampPole.dispose(); this.streetLampGlowGeometry.dispose(); this.dockDeck.dispose(); this.dockPost.dispose(); this.roof.dispose()
    this.walls.dispose(); this.roofs.dispose(); this.asphalt.dispose(); this.gravelShoulder.dispose(); this.highway.dispose(); this.bridgeDeck.dispose(); this.localPierMaterial.dispose(); this.regionalPierMaterial.dispose(); this.highwayMark.dispose(); this.highwayEdge.dispose()
    this.cityBeacon.dispose(); this.villageBeacon.dispose(); this.streetLampPoleMaterial.dispose(); this.streetLampGlow.dispose()
    this.dockDeckMaterial.dispose(); this.dockPostMaterial.dispose()
    this.groundMaterial.dispose()
  }

  /** Remove one protected cell without allocating a replacement queue. */
  private removeQueuedCell(key: string): void {
    for (let index = this.queue.length - 1; index >= 0; index--) {
      if (this.queue[index]!.key === key) this.queue.splice(index, 1)
    }
  }

  update(x: number, z: number, dt = 1 / 60): void {
    if (this.disposed) return
    this.draper?.update()
    const safeX = Number.isFinite(x) ? x : this.focusX
    const safeZ = Number.isFinite(z) ? z : this.focusZ
    this.focusX = safeX
    this.focusZ = safeZ
    const activeDt = Number.isFinite(dt) ? Math.max(0, Math.min(.1, dt)) : 0
    if (this.inFlight && this.workerWatchdog.advance(activeDt)) this.handleWorkerFailure()
    x = safeX
    z = safeZ
    if (this.protectedRetryCooldown > 0) this.protectedRetryCooldown--
    const cellX = Math.floor(x / 1000)
    const cellZ = Math.floor(z / 1000)
    if (cellX !== this.lastCellX || cellZ !== this.lastCellZ) {
      this.lastCellX = cellX
      this.lastCellZ = cellZ
      if (this.protectedAnchors.size) {
        this.protectedRetryPending = true
        this.protectedRetryCooldown = 0
      }
      const wanted = this.wantedCells
      wanted.clear()
      const pending = this.pendingCells
      pending.length = 0
      const r = LOAD_RADIUS + SETTLEMENT_CELL_SIZE
      for (let cx = Math.floor((x - r) / SETTLEMENT_CELL_SIZE); cx <= Math.floor((x + r) / SETTLEMENT_CELL_SIZE); cx++) {
        for (let cz = Math.floor((z - r) / SETTLEMENT_CELL_SIZE); cz <= Math.floor((z + r) / SETTLEMENT_CELL_SIZE); cz++) {
          const key = `${cx},${cz}`
          const dx = (cx + .5) * SETTLEMENT_CELL_SIZE - x
          const dz = (cz + .5) * SETTLEMENT_CELL_SIZE - z
          if (dx * dx + dz * dz > r * r) continue
          wanted.add(key)
          if (!this.checked.has(key)) pending.push({ cx, cz, key })
        }
      }
      for (const key of this.checked) {
        if (wanted.has(key)) continue
        const settlement = this.loaded.get(key)
        if (settlement) {
          this.remove(settlement); this.deleteLoaded(key)
        }
        this.releaseLinksForCell(key)
        this.checked.delete(key)
      }
      // Keep queued cells that are still inside the new envelope. Replacing
      // the queue on every kilometre discarded work faster than the worker
      // could finish it at top speed, making valid settlements appear absent.
      const retained = this.retainedQueue
      retained.length = 0
      const retainedKeys = this.retainedQueueKeys
      retainedKeys.clear()
      for (const job of this.queue) {
        if (!wanted.has(job.key) || this.checked.has(job.key)) continue
        // Keep the existing job record. Distance and priority are refreshed
        // below, so cloning here only creates garbage during fast cell hops.
        job.score = 0
        retained.push(job)
        retainedKeys.add(job.key)
      }
      for (const job of pending) {
        if (!retainedKeys.has(job.key)) {
          retained.push({ cx: job.cx, cz: job.cz, key: job.key, score: 0, distance: 0 })
        }
      }
      this.queue.length = 0
      this.queue.push(...retained)
      const pad = getOpsPad()
      for (const job of this.queue) {
        const dx = (job.cx + .5) * SETTLEMENT_CELL_SIZE - x
        const dz = (job.cz + .5) * SETTLEMENT_CELL_SIZE - z
        job.distance = Math.hypot(dx, dz)
        // Anchors get a bounded distance bonus, not an absolute rank. The
        // old all-or-nothing ordering let a protected city near the runway
        // block the actual city or village the player had flown toward.
        // A nearby anchor still wins the opening stream, while a selected
        // destination wins once it is materially closer to the aircraft.
        job.score = settlementQueuePriority(job.cx, job.cz, job.distance, pad)
      }
      this.queue.sort((a, b) => {
        // Keep the farthest job at index zero so pop() consumes the nearest
        // cell without shifting every queued plan on each dispatch.
        return b.score - a.score || b.distance - a.distance
      })
    }
    if (!this.assembly) this.retryProtectedAnchors(x, z)
    this.pruneDistantRoads(x, z)
    // Worker completion order is nondeterministic. Prune stale replies and
    // select the nearest protected plan without sorting the whole ready list
    // on every frame. The list is bounded by the worker stream budget.
    let readyWrite = 0
    for (let readyRead = 0; readyRead < this.ready.length; readyRead++) {
      const candidate = this.ready[readyRead]!
      if (!this.checked.has(candidate.key)) continue
      this.ready[readyWrite++] = candidate
    }
    this.ready.length = readyWrite
    let readyIndex = -1
    let readyPriority = Infinity
    // Ranking only compares distances, so squared distance keeps the same
    // nearest pick without a square root per ready plan each frame.
    let readyDistanceSquared = Infinity
    for (let index = 0; index < this.ready.length; index++) {
      const candidate = this.ready[index]!
      // An oversized city may need to wait for an anchor to leave. Keep its
      // reply, but do not let it monopolize admission ahead of a village that
      // fits. Previewing admission must never evict any existing roots.
      if (!this.canAdmit(candidate.plan, x, z)) continue
      const priority = settlementLoadPriority(candidate.plan)
      const dx = candidate.plan.x - x, dz = candidate.plan.z - z
      const distanceSquared = dx * dx + dz * dz
      if (priority < readyPriority || (priority === readyPriority && distanceSquared < readyDistanceSquared)) {
        readyIndex = index
        readyPriority = priority
        readyDistanceSquared = distanceSquared
      }
    }
    let ready: { key: string; plan: SettlementPlan } | undefined
    if (!this.assembly && readyIndex >= 0) {
      ready = this.ready[readyIndex]!
      const last = this.ready.pop()!
      if (readyIndex < this.ready.length) this.ready[readyIndex] = last
    }
    if (ready && this.checked.has(ready.key)) {
      if (this.canAdmit(ready.plan, x, z)) this.assembly = { key: ready.key, road: false,
        steps: this.buildSteps(ready.plan) }
      else this.ready.push(ready)
    }
    const readyRoadIndex = this.nearestReadyRoad(x, z)
    if (!this.assembly && !ready && readyRoadIndex >= 0) {
      const readyRoad = this.readyRoads[readyRoadIndex]!
      if (this.canLoadRoad(readyRoad, x, z, false)) {
        const lastRoad = this.readyRoads.pop()!
        if (readyRoadIndex < this.readyRoads.length) this.readyRoads[readyRoadIndex] = lastRoad
        if (!this.connections.has(readyRoad.key)) {
          if (!this.worker) {
            this.canLoadRoad(readyRoad, x, z)
            this.connections.set(readyRoad.key, this.buildRegionalRoad(readyRoad.road, readyRoad.from, readyRoad.to))
          }
          else this.assembly = { key: readyRoad.key, road: true,
            steps: this.buildRegionalRoadSteps(readyRoad.road, readyRoad.from, readyRoad.to) }
        }
      }
    }
    this.advanceAssembly()
    this.dispatchNearbyJob(x, z)
    for (const { plan, root, detail } of this.loaded.values()) {
      const dx = plan.x - x
      const dz = plan.z - z
      const distanceSquared = dx * dx + dz * dz
      const loadRadius = LOAD_RADIUS + plan.radius
      const detailRadius = this.detailRadius + plan.radius
      const inRange = distanceSquared < loadRadius * loadRadius && !root.userData.foundationsPending
      // Latch terrain support: resident-tree LOD swaps can briefly report no
      // coverage, which hid whole villages for a frame (visible flicker).
      // A real unload persists, so hide only after support stays missing.
      if (!inRange) { root.userData.terrainSupported = false; root.userData.supportMisses = 0 }
      else if (this.hasTerrainSupport(plan)) { root.userData.terrainSupported = true; root.userData.supportMisses = 0 }
      else if (root.userData.terrainSupported && ++root.userData.supportMisses > 20) root.userData.terrainSupported = false
      root.visible = inRange && root.userData.terrainSupported === true
      // Hysteresis so detail does not thrash at the radius edge.
      const detailEdge = detail.visible ? detailRadius + 40 : detailRadius
      detail.visible = distanceSquared < detailEdge * detailEdge
    }
    for (const connection of this.connections.values()) {
      connection.root.visible = roadDistanceSquared(x, z, connection.road) < this.roadDetailRadius * this.roadDetailRadius
    }
  }

  /** A newly reached city must not appear over an empty terrain stream.
   * The world uses an exact resident-quadtree coverage query. Keep
   * admission, collision, distances and the geometry budgets independent of
   * this presentation readiness check. Covered LOD replacements stay visible. */
  private hasTerrainSupport(plan: SettlementPlan): boolean {
    if (this.terrainCoverage) return this.terrainCoverage(plan.x - plan.radius, plan.z - plan.radius,
      plan.x + plan.radius, plan.z + plan.radius)
    // Standalone hosts without a terrain tree retain a bounded support check.
    if (!this.renderedHeight) return true
    for (let iz = -1; iz <= 1; iz++) for (let ix = -1; ix <= 1; ix++) {
      const height = this.renderedHeight(plan.x + ix * plan.radius, plan.z + iz * plan.radius)
      if (height === null || !Number.isFinite(height)) return false
    }
    return true
  }

  /** Preparation has its own cooperative slice. This does not change worker,
   * terrain upload, resident, instance, distance or draw limits. A mesh phase
   * may finish past the deadline; never start a second phase after it. */
  private advanceAssembly(): void {
    const assembly = this.assembly
    if (!assembly) return
    if (!(assembly.road ? this.checkedLinks : this.checked).has(assembly.key)) {
      assembly.steps.return(undefined as never); this.assembly = null; return
    }
    const deadline = performance.now() + 2
    do {
      const result = assembly.steps.next()
      if (result.done) {
        if (assembly.road) {
          const built = result.value as LoadedRoad
          const candidate = { key: assembly.key, from: built.from, to: built.to, road: built.road }
          if (this.canLoadRoad(candidate, this.focusX, this.focusZ)) this.connections.set(assembly.key, built)
          else { this.removeRoad(built); this.deferRoad(candidate) }
        } else {
          const built = result.value as LoadedSettlement
          if (this.canLoad(built.plan, this.focusX, this.focusZ)) this.setLoaded(assembly.key, built)
          else { this.remove(built); this.ready.push({ key: assembly.key, plan: built.plan }) }
        }
        this.assembly = null
        return
      }
    } while (performance.now() < deadline)
  }

  /** Fairly share one worker slot between roots, graph discovery and profiles.
   * Continuous settlement traffic must not starve already discovered roads. */
  private dispatchNearbyJob(x: number, z: number): void {
    if (this.inFlight) return
    for (let offset = 0; offset < 3; offset++) {
      const lane = (this.dispatchTurn + offset) % 3
      if (lane === 0 && this.queue.length) {
        const job = this.queue.pop()!
        this.dispatchTurn = 1
        this.checked.add(job.key)
        if (this.worker) this.postWorker({ type: 'settlement', ...job, generation: this.generation,
          seed: getWorldSeed(), terrainProfile: getTerrainProfile(), pad: getOpsPadInto(this.streamPadSnapshot) })
        else {
          const plan = this.protectedPlans.get(job.key) ?? settlementForCell(job.cx, job.cz)
          if (plan) {
            this.scheduleLinks(plan, job.key)
            if (this.canLoad(plan, x, z)) this.setLoaded(job.key, this.build(plan))
          }
        }
        return
      }
      if (lane === 1 && this.graphQueue.size) {
        let job: GraphJob | undefined, distance = Infinity
        for (const candidate of this.graphQueue.values()) {
          const dx = candidate.x - x, dz = candidate.z - z, squared = dx * dx + dz * dz
          if (squared < distance || (squared === distance && (!job || candidate.key < job.key))) {
            job = candidate; distance = squared
          }
        }
        if (!job) continue
        this.graphQueue.delete(job.key); this.dispatchTurn = 2
        if (this.worker) this.postWorker({ type: 'links', ...job, generation: this.generation,
          seed: getWorldSeed(), terrainProfile: getTerrainProfile(), pad: getOpsPadInto(this.streamPadSnapshot), protected: this.protectedSpecs })
        else {
          const plan = this.protectedPlans.get(job.key) ?? settlementForCell(job.cx, job.cz)
          if (plan) this.queueRoadLinks(buildableRegionalLinksForSettlement(plan, this.resolveRoadNeighbour,
            [...this.protectedPlans.values()]), job.key)
        }
        return
      }
      if (lane === 2 && this.linkQueue.length) {
        const link = this.takeNearestRoadJob(x, z)!
        this.dispatchTurn = 0
        if (this.worker) this.postWorker({ type: 'road', ...link, generation: this.generation,
          seed: getWorldSeed(), terrainProfile: getTerrainProfile(), pad: getOpsPadInto(this.streamPadSnapshot), protected: this.protectedSpecs })
        else {
          const road = roadBetweenSettlements(link.from, link.to, this.resolveRoadNeighbour, [...this.protectedPlans.values()])
          if (road && this.checkedLinks.has(link.key)) this.readyRoads.push({ ...link, road })
        }
        return
      }
    }
  }

  private postWorker(request: SettlementWorkerRequest): void {
    this.inFlight = request
    this.workerWatchdog.begin()
    try { this.worker!.postMessage(request) } catch { this.handleWorkerFailure() }
  }

  /** Stop a broken worker and put its current job back through safe fallback. */
  private handleWorkerFailure(): void {
    if (this.worker) {
      this.worker.onmessage = null
      this.worker.onerror = null
      this.worker.onmessageerror = null
    }
    this.worker?.terminate()
    this.worker = null
    const failed = this.inFlight
    if (failed?.generation === this.generation) {
      if (failed.type === 'settlement') {
        this.checked.delete(failed.key)
        const distance = Math.hypot(
          (failed.cx + .5) * SETTLEMENT_CELL_SIZE - this.focusX,
          (failed.cz + .5) * SETTLEMENT_CELL_SIZE - this.focusZ,
        )
        // The queue is reverse-prioritized and consumed with pop(). Append the
        // failed job so it remains the next retry without losing its priority.
        const failedJob: SettlementQueueJob = {
          cx: failed.cx,
          cz: failed.cz,
          key: failed.key,
          score: settlementQueuePriority(failed.cx, failed.cz, distance, getOpsPad()),
          distance,
        }
        this.queue.push(failedJob)
        this.queue.sort((a, b) => {
          return b.score - a.score || b.distance - a.distance
        })
      } else if (failed.type === 'links') {
        if (this.checkedGraphs.has(failed.key)) this.graphQueue.set(failed.key,
          { key: failed.key, cx: failed.cx, cz: failed.cz, x: failed.x, z: failed.z, kind: failed.kind })
      } else {
        // Keep the canonical edge marked while the synchronous fallback
        // consumes it. Otherwise a second endpoint can enqueue a duplicate.
        // The road queue is reverse-prioritized and consumed with pop().
        if (this.roadSources.has(failed.key)) this.linkQueue.push(failed)
      }
    }
    this.inFlight = null
    this.workerWatchdog.clear()
  }

  hitObstacle(x: number, y: number, z: number, padding?: SettlementCollisionPadding): boolean {
    for (const plan of this.loadedCollisionPlans) if (hitsSettlement(plan, x, y, z, padding)) return true
    for (const plan of this.roadCollisionPlans) if (hitsSettlement(plan, x, y, z, padding)) return true
    return false
  }

  /**
   * Exact bounded sweep against loaded building footprints. Point probes are
   * adequate for normal physics steps, but a capped probe count can tunnel
   * through a narrow building when a long segment crosses a city. Reuse the
   * existing bucket indexes and clip the segment against each candidate's
   * oriented footprint once, then resolve the vertical overlap over the same
   * interval. The result is conservative for stepped/tower roofs, so it may
   * report a harmless false positive but never lets a building be skipped.
   */
  segmentHitsObstacle(
    previous: SettlementSweepPoint,
    current: SettlementSweepPoint,
    padding?: SettlementCollisionPadding,
  ): boolean {
    const px = Number.isFinite(previous.x) ? previous.x : 0
    const pz = Number.isFinite(previous.z) ? previous.z : 0
    const cx = Number.isFinite(current.x) ? current.x : px
    const cz = Number.isFinite(current.z) ? current.z : pz
    const paddingX = Number.isFinite(padding?.x) ? Math.max(0, padding!.x) : 0
    const paddingY = Number.isFinite(padding?.y) ? Math.max(0, padding!.y) : 0
    const paddingZ = Number.isFinite(padding?.z) ? Math.max(0, padding!.z) : 0
    const minX = Math.min(px, cx) - paddingX
    const maxX = Math.max(px, cx) + paddingX
    const minZ = Math.min(pz, cz) - paddingZ
    const maxZ = Math.max(pz, cz) + paddingZ
    const yKnown = Number.isFinite(previous.y) && Number.isFinite(current.y)
    const py = yKnown ? previous.y! : 0
    const cy = yKnown ? current.y! : py
    const dy = cy - py

    for (let planIndex = 0; planIndex < this.loadedCollisionPlans.length + this.roadCollisionPlans.length; planIndex++) {
      const plan = planIndex < this.loadedCollisionPlans.length ? this.loadedCollisionPlans[planIndex]!
        : this.roadCollisionPlans[planIndex - this.loadedCollisionPlans.length]!
      const index = getCollisionIndex(plan)
      const planRadius = Math.max(0, Number.isFinite(plan.radius) ? plan.radius : index.radius) +
        Math.hypot(paddingX, paddingZ) + COLLISION_INDEX_MARGIN
      if (segmentDistanceSquared(plan.x, plan.z, px, pz, cx, cz) > planRadius * planRadius) continue

      const minBucketX = Math.floor(minX / COLLISION_BUCKET_SIZE)
      const maxBucketX = Math.floor(maxX / COLLISION_BUCKET_SIZE)
      const minBucketZ = Math.floor(minZ / COLLISION_BUCKET_SIZE)
      const maxBucketZ = Math.floor(maxZ / COLLISION_BUCKET_SIZE)
      const queryToken = nextCollisionQueryToken()
      for (let bucketX = minBucketX; bucketX <= maxBucketX; bucketX++) {
        const column = index.buckets.get(bucketX)
        if (!column) continue
        for (let bucketZ = minBucketZ; bucketZ <= maxBucketZ; bucketZ++) {
          const bucket = column.get(bucketZ)
          if (!bucket) continue
          for (const candidate of bucket) {
            if (candidate.seenToken === queryToken) continue
            candidate.seenToken = queryToken
            const b = candidate.building
            const startDx = px - b.x
            const startDz = pz - b.z
            const endDx = cx - b.x
            const endDz = cz - b.z
            const startX = startDx * candidate.cosYaw - startDz * candidate.sinYaw
            const startZ = startDx * candidate.sinYaw + startDz * candidate.cosYaw
            const endX = endDx * candidate.cosYaw - endDz * candidate.sinYaw
            const endZ = endDx * candidate.sinYaw + endDz * candidate.cosYaw
            const localPaddingWidth = Math.abs(candidate.cosYaw) * paddingX + Math.abs(candidate.sinYaw) * paddingZ
            const localPaddingDepth = Math.abs(candidate.sinYaw) * paddingX + Math.abs(candidate.cosYaw) * paddingZ
            const halfWidth = candidate.halfWidth + localPaddingWidth
            const halfDepth = candidate.halfDepth + localPaddingDepth
            let enter = 0
            let exit = 1
            const localDx = endX - startX
            const localDz = endZ - startZ

            if (Math.abs(localDx) < 1e-7) {
              if (Math.abs(startX) > halfWidth) continue
            } else {
              let t0 = (-halfWidth - startX) / localDx
              let t1 = (halfWidth - startX) / localDx
              if (t0 > t1) { const swap = t0; t0 = t1; t1 = swap }
              enter = Math.max(enter, t0)
              exit = Math.min(exit, t1)
              if (enter > exit) continue
            }
            if (Math.abs(localDz) < 1e-7) {
              if (Math.abs(startZ) > halfDepth) continue
            } else {
              let t0 = (-halfDepth - startZ) / localDz
              let t1 = (halfDepth - startZ) / localDz
              if (t0 > t1) { const swap = t0; t0 = t1; t1 = swap }
              enter = Math.max(enter, t0)
              exit = Math.min(exit, t1)
              if (enter > exit) continue
            }

            if (yKnown) {
              const yEnter = py + dy * enter
              const yExit = py + dy * exit
              const segmentMinY = Math.min(yEnter, yExit)
              const segmentMaxY = Math.max(yEnter, yExit)
              const roofHeight = Math.min(b.width, b.depth) * .3 + 3.2
              const civicCap = plan.kind === 'city' && b.height > 250 ? b.height * .1 + 2 : 0
              const top = b.y + b.height + (candidate.boxOnly ? 0 : Math.max(roofHeight, civicCap)) + paddingY
              if (segmentMaxY < b.y - (candidate.boxOnly ? 0 : 2) - paddingY || segmentMinY > top) continue
            }
            return true
          }
        }
      }
    }
    return false
  }

  /**
   * Conservative broadphase for a swept aircraft segment. A whole segment
   * that misses every loaded settlement footprint cannot hit one of its
   * buildings, so the detailed bucket query can be skipped for every probe.
   * The margin covers the aircraft envelope and the building-index padding;
   * false positives are harmless, false negatives are not possible.
   */
  segmentMayHitObstacle(
    previous: SettlementSweepPoint,
    current: SettlementSweepPoint,
    padding?: SettlementCollisionPadding,
  ): boolean {
    const px = Number.isFinite(previous.x) ? previous.x : 0
    const pz = Number.isFinite(previous.z) ? previous.z : 0
    const cx = Number.isFinite(current.x) ? current.x : px
    const cz = Number.isFinite(current.z) ? current.z : pz
    const paddingX = Number.isFinite(padding?.x) ? Math.max(0, padding!.x) : 0
    const paddingZ = Number.isFinite(padding?.z) ? Math.max(0, padding!.z) : 0
    const margin = Math.hypot(paddingX, paddingZ) + COLLISION_INDEX_MARGIN
    const minX = Math.min(px, cx)
    const maxX = Math.max(px, cx)
    const minZ = Math.min(pz, cz)
    const maxZ = Math.max(pz, cz)
    for (let planIndex = 0; planIndex < this.loadedCollisionPlans.length + this.roadCollisionPlans.length; planIndex++) {
      const plan = planIndex < this.loadedCollisionPlans.length ? this.loadedCollisionPlans[planIndex]!
        : this.roadCollisionPlans[planIndex - this.loadedCollisionPlans.length]!
      const radius = Math.max(0, Number.isFinite(plan.radius) ? plan.radius : 0) + margin
      if (plan.x < minX - radius || plan.x > maxX + radius ||
        plan.z < minZ - radius || plan.z > maxZ + radius) continue
      if (segmentDistanceSquared(plan.x, plan.z, px, pz, cx, cz) <= radius * radius) return true
    }
    return false
  }

  /** Check the irreducible resident set before making destructive evictions.
   * At most four roots are inspected, without allocations or terrain probes. */
  private canAdmit(plan: SettlementPlan, x: number, z: number): boolean {
    if (this.loaded.has(plan.id)) return false
    if (plan.buildings.length > MAX_LOADED_BUILDINGS) return false
    const candidateDx = plan.x - x, candidateDz = plan.z - z
    const candidateDistanceSquared = candidateDx * candidateDx + candidateDz * candidateDz
    // Cell centres are only a coarse streaming index. An anchored city can
    // sit near a cell edge, so the cell may be inside the envelope while its
    // actual buildings are already behind the fog. Do not spend the protected
    // instance budget on an off-screen plan; this is what previously hid the
    // selected village or city behind a stale anchor.
    const loadReach = LOAD_RADIUS + plan.radius + 3000
    if (loadReach < 0 || candidateDistanceSquared > loadReach * loadReach) return false
    let requiredCount = 1, requiredBuildings = plan.buildings.length
    for (const { plan: resident } of this.loaded.values()) {
      const dx = resident.x - x, dz = resident.z - z
      if (!resident.anchor && (plan.anchor || dx * dx + dz * dz > candidateDistanceSquared)) continue
      requiredCount++
      requiredBuildings += resident.buildings.length
    }
    return requiredCount <= MAX_LOADED_SETTLEMENTS && requiredBuildings <= MAX_LOADED_BUILDINGS
  }

  private canLoad(plan: SettlementPlan, x: number, z: number): boolean {
    if (!this.canAdmit(plan, x, z)) return false
    const candidateDx = plan.x - x, candidateDz = plan.z - z
    const candidateDistanceSquared = candidateDx * candidateDx + candidateDz * candidateDz
    while (this.loaded.size >= MAX_LOADED_SETTLEMENTS ||
      this.buildingCount + plan.buildings.length > MAX_LOADED_BUILDINGS) {
      let farthestKey = ''
      let farthestDistanceSquared = -Infinity
      let farthestPriority = -Infinity
      for (const [key, loaded] of this.loaded) {
        // Anchor landmarks are mutually protected. Only ordinary settlements
        // can be displaced to make room for a missing guaranteed tier.
        if (loaded.plan.anchor) continue
        const dx = loaded.plan.x - x, dz = loaded.plan.z - z
        const distanceSquared = dx * dx + dz * dz
        // Rank only roots we may actually evict. A closer village must not
        // prevent replacing a farther city simply because its tier is lower.
        if (!plan.anchor && candidateDistanceSquared >= distanceSquared) continue
        const priority = settlementLoadPriority(loaded.plan)
        if (priority > farthestPriority || (priority === farthestPriority && distanceSquared > farthestDistanceSquared)) {
          farthestPriority = priority
          farthestDistanceSquared = distanceSquared
          farthestKey = key
        }
      }
      if (!farthestKey) return false
      const farthest = this.loaded.get(farthestKey)
      if (!farthest) return false
      this.remove(farthest)
      this.deleteLoaded(farthestKey)
    }
    return true
  }

  private build(plan: SettlementPlan): LoadedSettlement {
    const steps = this.buildSteps(plan)
    let result = steps.next()
    while (!result.done) result = steps.next()
    return result.value
  }

  private *buildSteps(plan: SettlementPlan): Generator<void, LoadedSettlement> {
    const root = new Group(), detail = new Group()
    let committed = false
    try {
      root.name = `${plan.kind}_${plan.id}`
      root.position.set(plan.x, plan.y, plan.z)
      root.add(detail)
      const transform = new Object3D(), color = new Color()
      const regular: SettlementBuilding[] = []
      const towers: SettlementBuilding[] = []
      const stepped: SettlementBuilding[] = []
      const spireBuildings: SettlementBuilding[] = []
      const domeBuildings: SettlementBuilding[] = []
      const pitched: SettlementBuilding[] = []
      const flat: SettlementBuilding[] = []
      const flatHangars: SettlementBuilding[] = []
      const crowns: SettlementBuilding[] = []
      const services: SettlementBuilding[] = []
      const barns: SettlementBuilding[] = []
      let highestRoof = plan.y
      let landmarkRoof: SettlementBuilding | undefined
      for (let i = 0; i < plan.buildings.length; i++) {
        const building = plan.buildings[i]!
        const shape = building.shape ?? 'block'
        if (shape === 'tower') towers.push(building)
        else if (shape === 'stepped') stepped.push(building)
        else regular.push(building)
        if (building.roof === 'pitched') pitched.push(building)
        else {
          flat.push(building)
          if (shape === 'hangar') flatHangars.push(building)
          if (plan.kind === 'city' && building.height > 250) crowns.push(building)
        }
        if (!landmarkRoof || building.y + building.height > highestRoof) {
          highestRoof = building.y + building.height; landmarkRoof = building
        }
        if (building.service) services.push(building)
        if (building.use === 'barn') barns.push(building)
        if (plan.kind === 'city') {
          if (building.height > 140 && i % 17 === 4 && spireBuildings.length < 12) spireBuildings.push(building)
          if (building.use === 'civic' && domeBuildings.length < 12) domeBuildings.push(building)
        } else {
          if (building.use === 'civic' && spireBuildings.length < 3) spireBuildings.push(building)
        }
      }
      // A few high-rise and hall lots become deterministic civic landmarks. The
      // accents are instanced and capped, so a 1,000-building city adds at most
      // twenty-four transforms while breaking the repeated-box skyline. Larger
      // villages borrow the same shared accents at a much smaller cap, giving
      // each rural profile a readable civic center without new draw families.
      const body = new InstancedMesh(this.box, this.walls, regular.length)
      const towerBodies = new InstancedMesh(this.tower, this.walls, towers.length)
      const stepBodies = new InstancedMesh(this.box, this.walls, stepped.length * 2)
      const spires = new InstancedMesh(this.spire, this.roofs, spireBuildings.length)
      const domes = new InstancedMesh(this.dome, this.roofs, domeBuildings.length)
      const gables = new InstancedMesh(this.roof, this.roofs, pitched.length)
      const caps = new InstancedMesh(this.box, this.roofs, flat.length + crowns.length)
      const hangarCaps = new InstancedMesh(this.roof, this.roofs, flatHangars.length)
      const put = (mesh: InstancedMesh, index: number, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number) => {
        transform.position.set(x - plan.x, y - plan.y, z - plan.z)
        transform.scale.set(w, h, d); transform.rotation.set(0, yaw, 0); transform.updateMatrix()
        mesh.setMatrixAt(index, transform.matrix)
        mesh.setColorAt(index, color.setHex(tint))
      }
      yield
      regular.forEach((b, i) => put(body, i, b.x, b.y + b.height / 2, b.z, b.width, b.height, b.depth, b.yaw, b.wallColor))
      yield
      towers.forEach((b, i) => put(towerBodies, i, b.x, b.y + b.height / 2, b.z, b.width, b.height, b.depth, b.yaw, b.wallColor))
      yield
      stepped.forEach((b, i) => {
        put(stepBodies, i * 2, b.x, b.y + b.height * .34, b.z, b.width, b.height * .68, b.depth, b.yaw, b.wallColor)
        put(stepBodies, i * 2 + 1, b.x, b.y + b.height * .84, b.z, b.width * .68, b.height * .32, b.depth * .72, b.yaw, b.wallColor)
      })
      yield
      spireBuildings.forEach((b, i) => {
        const height = plan.kind === 'city' ? Math.min(b.height * .08, 110) : Math.min(b.height * .12, 70)
        const radius = Math.max(1.4, Math.min(b.width, b.depth) * .2)
        put(spires, i, b.x, b.y + b.height + height * .5, b.z, radius, height, radius, b.yaw, b.roofColor)
      })
      yield
      domeBuildings.forEach((b, i) => {
        const height = plan.kind === 'city'
          ? Math.max(2.5, Math.min(24, Math.min(b.width, b.depth) * .2))
          : Math.max(1.5, Math.min(8, Math.min(b.width, b.depth) * .18))
        const radius = Math.max(3, Math.min(b.width, b.depth) * .42)
        put(domes, i, b.x, b.y + b.height + height * .5, b.z, radius, height, radius, b.yaw, b.roofColor)
      })
      yield
      pitched.forEach((b, i) => put(gables, i, b.x, b.y + b.height, b.z, b.width + 1.2, Math.min(b.width, b.depth) * .3, b.depth + 1.2, b.yaw, b.roofColor))
      yield
      flat.forEach((b, i) => {
        const topScaleX = b.shape === 'stepped' ? .68 : b.shape === 'tower' ? .72 : 1
        const topScaleZ = b.shape === 'stepped' ? .72 : b.shape === 'tower' ? .72 : 1
        put(caps, i, b.x, b.y + b.height + .6, b.z, b.width * topScaleX + .5, 1.2,
          b.depth * topScaleZ + .5, b.yaw, b.roofColor)
      })
      yield
      crowns.forEach((b, i) => put(caps, flat.length + i, b.x, b.y + b.height + b.height * .05, b.z,
        b.width * .48, b.height * .1, b.depth * .55, b.yaw, b.roofColor))
      // Service canopies, pillars and pumps share one box batch. Barn silos use
      // one cylinder batch. No per-building meshes or lights are introduced.
      if (services.length) {
        const accessories = new InstancedMesh(this.box, this.roofs, services.length * 9)
        services.forEach((b, i) => {
          const s = b.service!, c = Math.cos(s.yaw), sn = Math.sin(s.yaw)
          put(accessories, i * 9, s.x, s.y + 6.7, s.z, 25, .85, 17, s.yaw, 0xd2c8ac)
          for (let j = 0; j < 4; j++) {
            const dx = j % 2 ? 10 : -10, dz = j < 2 ? -6 : 6
            put(accessories, i * 9 + 1 + j, s.x + c * dx + sn * dz, s.y + 3.2,
              s.z - sn * dx + c * dz, .6, 6.4, .6, s.yaw, 0x59636b)
            const pumpX = j % 2 ? 5 : -5, pumpZ = j < 2 ? -3 : 3
            put(accessories, i * 9 + 5 + j, s.x + c * pumpX + sn * pumpZ, s.y + 1,
              s.z - sn * pumpX + c * pumpZ, 1.3, 2, .9, s.yaw, 0xc46e49)
          }
        })
        accessories.name = 'SettlementFuelStations'; accessories.computeBoundingSphere(); root.add(accessories)
      }
      if (barns.length) {
        const silos = new InstancedMesh(this.tower, this.roofs, barns.length)
        barns.forEach((b, i) => put(silos, i,
          b.x + Math.cos(b.yaw) * b.width * .27, b.y + b.height + 3,
          b.z - Math.sin(b.yaw) * b.width * .27, 5, 8, 5, b.yaw, 0xaaa998))
        silos.name = 'SettlementBarnSilos'; silos.computeBoundingSphere(); root.add(silos)
      }
      // Flat-roof hangars still get a broad shared canopy so their silhouette
      // reads as a civic or industrial hall instead of another plain box.
      yield
      flatHangars.forEach((b, i) => put(hangarCaps, i, b.x, b.y + b.height + .55, b.z,
        b.width * 1.12, Math.min(b.width, b.depth) * .22, b.depth * 1.08, b.yaw, b.roofColor))
      for (const mesh of [body, towerBodies, stepBodies, spires, domes, gables, caps, hangarCaps]) {
        if (!mesh.count) { mesh.dispose(); continue }
        mesh.computeBoundingSphere()
        // Roof silhouettes stay visible at distance too; only ground detail is culled.
        root.add(mesh)
      }
      this.bindFoundations(root, body, regular, plan)
      this.bindFoundations(root, towerBodies, towers, plan)
      this.bindFoundations(root, stepBodies, stepped, plan, 2, .68)
      if (plan.anchor && landmarkRoof) {
        // One modest rooftop antenna identifies a protected landmark. Never
        // suspend a hundreds-of-metres cone above an unrelated origin point.
        const height = plan.kind === 'city' ? 45 : 18
        const radius = plan.kind === 'city' ? 1.8 : 1
        const roofHeight = landmarkRoof.roof === 'pitched' ? Math.min(landmarkRoof.width, landmarkRoof.depth) * .3 : 1.2
        const beacon = new Mesh(this.anchorBeacon, plan.kind === 'city' ? this.cityBeacon : this.villageBeacon)
        beacon.name = 'SettlementAnchorBeacon'
        beacon.position.set(landmarkRoof.x - plan.x, highestRoof + roofHeight - plan.y + height * .5,
          landmarkRoof.z - plan.z)
        beacon.scale.set(radius, height, radius)
        beacon.renderOrder = 2
        detail.add(beacon)
      }
      yield
      const groundGeometry = settlementGroundGeometry(plan)
      if (groundGeometry) {
        const ground = new Mesh(groundGeometry, this.groundMaterial)
        ground.name = 'SettlementGround'
        detail.add(ground)
      }
      yield
      const lightPoints = settlementStreetLightPoints(plan)
      if (lightPoints.length) {
        const poles = new InstancedMesh(this.streetLampPole, this.streetLampPoleMaterial, lightPoints.length)
        const glows = new InstancedMesh(this.streetLampGlowGeometry, this.streetLampGlow, lightPoints.length)
        const lampTransform = new Object3D()
        lightPoints.forEach((point, i) => {
          lampTransform.position.set(point.x - plan.x, point.y - plan.y + 9, point.z - plan.z)
          lampTransform.scale.set(.8, 18, .8)
          lampTransform.rotation.set(0, point.yaw, 0)
          lampTransform.updateMatrix()
          poles.setMatrixAt(i, lampTransform.matrix)
          lampTransform.position.set(point.x - plan.x, point.y - plan.y + 18.2, point.z - plan.z)
          lampTransform.scale.set(2.8, 1.8, 2.8)
          lampTransform.updateMatrix()
          glows.setMatrixAt(i, lampTransform.matrix)
        })
        poles.instanceMatrix.needsUpdate = true
        glows.instanceMatrix.needsUpdate = true
        poles.computeBoundingSphere()
        glows.computeBoundingSphere()
        poles.name = 'SettlementStreetLightPoles'
        glows.name = 'SettlementStreetLightGlow'
        detail.add(poles, glows)
      }
      yield
      const waterfrontPoints = settlementWaterfrontPoints(plan)
      if (waterfrontPoints.length) {
        const decks = new InstancedMesh(this.dockDeck, this.dockDeckMaterial, waterfrontPoints.length)
        const posts = new InstancedMesh(this.dockPost, this.dockPostMaterial, waterfrontPoints.length * 2)
        const dockTransform = new Object3D()
        waterfrontPoints.forEach((point, i) => {
          dockTransform.position.set(point.x - plan.x, point.y - plan.y, point.z - plan.z)
          dockTransform.scale.set(point.width, 2.2, point.length)
          dockTransform.rotation.set(0, point.yaw, 0)
          dockTransform.updateMatrix()
          decks.setMatrixAt(i, dockTransform.matrix)
          const forwardX = Math.cos(Math.PI * .5 - point.yaw)
          const forwardZ = Math.sin(Math.PI * .5 - point.yaw)
          const sideX = -forwardZ, sideZ = forwardX
          const endX = point.x + forwardX * point.length * .28
          const endZ = point.z + forwardZ * point.length * .28
          for (const side of [-1, 1]) {
            const postIndex = i * 2 + (side > 0 ? 1 : 0)
            dockTransform.position.set(
              endX + sideX * point.width * .34 - plan.x,
              point.y - plan.y - 5.2,
              endZ + sideZ * point.width * .34 - plan.z,
            )
            dockTransform.scale.set(.7, 11, .7)
            dockTransform.rotation.set(0, 0, 0)
            dockTransform.updateMatrix()
            posts.setMatrixAt(postIndex, dockTransform.matrix)
          }
        })
        decks.instanceMatrix.needsUpdate = true
        posts.instanceMatrix.needsUpdate = true
        decks.computeBoundingSphere()
        posts.computeBoundingSphere()
        decks.name = 'SettlementWaterfrontDecks'
        posts.name = 'SettlementWaterfrontPosts'
        detail.add(decks, posts)
      }
      yield
      const localShoulders: SettlementRoad[] = plan.roads.map(road => ({
        width: road.width * 1.55,
        points: road.points.map(point => ({ ...point,
          y: point.structure === 'ground' ? (point.groundY ?? point.y - .45) + .3 : point.y - .08,
          leftX: point.leftX === undefined ? undefined : point.x + (point.leftX - point.x) * 1.55,
          leftZ: point.leftZ === undefined ? undefined : point.z + (point.leftZ - point.z) * 1.55,
          rightX: point.rightX === undefined ? undefined : point.x + (point.rightX - point.x) * 1.55,
          rightZ: point.rightZ === undefined ? undefined : point.z + (point.rightZ - point.z) * 1.55,
          leftY: point.structure === 'embankment' ? point.y - .08 : point.shoulderLeftY ?? (point.leftY ?? point.y) - .08,
          rightY: point.structure === 'embankment' ? point.y - .08 : point.shoulderRightY ?? (point.rightY ?? point.y) - .08 })),
      }))
      yield
      const shoulderGeometry = yield* createRoadGeometrySteps(localShoulders.flatMap(groundedRoadSpans), plan.x, plan.y, plan.z, .3, undefined, 1 / 1.55)
      if (shoulderGeometry) {
        const mesh = new Mesh(shoulderGeometry, this.gravelShoulder)
        mesh.name = 'SettlementRoadShoulders'
        detail.add(mesh)
      }
      yield
      const geometry = yield* createRoadGeometrySteps(plan.roads.flatMap(groundedRoadSpans), plan.x, plan.y, plan.z, .45)
      if (geometry) {
        const mesh = new Mesh(geometry, this.asphalt)
        mesh.name = 'SettlementRoads'
        detail.add(mesh)
      }
      yield
      const deckGeometry = yield* createRoadGeometrySteps(plan.roads.flatMap(bridgeSpans), plan.x, plan.y, plan.z)
      if (deckGeometry) {
        const decks = new Mesh(deckGeometry, this.bridgeDeck)
        decks.name = 'SettlementBridgeDecks'; detail.add(decks)
      }
      for (const bridge of [true, false]) {
        const structure = localRoadStructureGeometry(plan.roads, plan.x, plan.y, plan.z, bridge)
        if (!structure) continue
        const mesh = new Mesh(structure, bridge ? this.bridgeDeck : this.gravelShoulder)
        mesh.name = bridge ? 'SettlementBridgeSides' : 'SettlementRoadEmbankments'; detail.add(mesh)
      }
      yield
      const supports = plan.roads.flatMap(road => bridgeSupportPoints(road).map(point => ({ point, width: road.width })))
        .slice(0, MAX_ROAD_SUPPORTS)
      if (supports.length) {
        const piers = new InstancedMesh(this.tower, this.localPierMaterial, supports.length)
        supports.forEach(({ point, width }, i) => {
          const bed = (point.groundY ?? point.y - 6) - 3, height = Math.max(1, point.y - bed)
          put(piers, i, point.x, bed + height / 2, point.z,
            Math.max(1.2, width * .1), height, Math.max(1.2, width * .1), 0, 0x777a76)
        })
        piers.name = 'SettlementBridgePiers'; piers.computeBoundingSphere(); detail.add(piers)
      }
      // One batched centerline mesh keeps local streets readable from the chase
      // camera without creating a draw call per street segment.
      yield
      const centerlines: SettlementRoad[] = plan.roads.map(road => ({
        width: Math.min(1.35, road.width * .045),
        points: road.points.map(point => ({ ...point, y: point.y + .16 })),
      }))
      yield
      const markingGeometry = yield* createRoadGeometrySteps(
        (yield* dashedRoadSteps(centerlines, plan.kind === 'city' ? 28 : 18, plan.kind === 'city' ? 24 : 20)),
        plan.x, plan.y, plan.z,
        .61,
      )
      if (markingGeometry) {
        const mesh = new Mesh(markingGeometry, this.streetMark)
        mesh.name = 'SettlementRoadMarkings'
        detail.add(mesh)
      }
      yield
      root.traverse(object => {
        if (object instanceof Mesh) this.draper?.add(object.geometry, plan.x, plan.y, plan.z)
      })
      this.applyDetailQuality(detail)
      getCollisionIndex(plan)
      this.attachStatic(root)
      committed = true
      return { root, detail, plan }
    } finally {
      if (!committed) this.disposeAssemblyRoot(root)
    }
  }

  /** Extend only existing lower wall bodies into the streamed terrain. Roofs,
   * plans and collision stay fixed. Perimeter samples share the ordinary
   * drape vertex/time allowance; no foundation draws or instances are added. */
  private bindFoundations(root: Group, mesh: InstancedMesh, buildings: SettlementBuilding[],
    plan: SettlementPlan, stride = 1, heightScale = 1): void {
    if (!this.draper || !buildings.length) return
    const edgeSteps = 8, samples = edgeSteps * 4 + 1
    const geometry = new BufferGeometry(), positions: number[] = []
    for (const b of buildings) {
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw)
      for (let iz = -4; iz <= 4; iz++) for (let ix = -4; ix <= 4; ix++) {
        if (Math.abs(ix) !== 4 && Math.abs(iz) !== 4 && (ix || iz)) continue
        const x = ix * b.width / edgeSteps, z = iz * b.depth / edgeSteps
        positions.push(b.x - plan.x + c * x + s * z, NaN, b.z - plan.z - s * x + c * z)
      }
    }
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('groundOffset', new Float32BufferAttribute(new Float32Array(positions.length / 3), 1))
    mesh.userData.foundationSurface = geometry
    root.userData.foundationsPending = (root.userData.foundationsPending ?? 0) + 1
    let ready = false
    const matrix = new Matrix4()
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.draper.add(geometry, plan.x, plan.y, plan.z, () => {
      const p = geometry.getAttribute('position')
      let complete = true, changed = false
      buildings.forEach((b, i) => {
        let floor = b.y
        for (let j = 0; j < samples; j++) {
          const h = p.getY(i * samples + j) + plan.y
          if (!Number.isFinite(h)) { complete = false; return }
          floor = Math.min(floor, h - .3)
        }
        mesh.getMatrixAt(i * stride, matrix)
        // Retain the deepest published floor through LOD swaps. A finer tile
        // can bury the extra wall, but cannot expose a stale raised foundation.
        const previousFloor = matrix.elements[13]! + plan.y - matrix.elements[5]! * .5
        if (floor >= previousFloor - 1e-5) return
        const top = b.y + b.height * heightScale
        const height = Math.fround(top - floor), centre = Math.fround((top + floor) * .5 - plan.y)
        if (matrix.elements[5] !== height || matrix.elements[13] !== centre) {
          matrix.elements[5] = height; matrix.elements[13] = centre
          mesh.setMatrixAt(i * stride, matrix); changed = true
        }
      })
      if (changed) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere() }
      if (complete && !ready) { ready = true; root.userData.foundationsPending-- }
    })
  }

  private removeFoundation(mesh: InstancedMesh): void {
    const surface = mesh.userData.foundationSurface as BufferGeometry | undefined
    if (surface) { this.draper?.remove(surface); surface.dispose(); delete mesh.userData.foundationSurface }
  }

  /** Scene transforms stay fixed; draping updates surface attributes and lower
   * wall instance matrices. Explicit parent moves still invalidate world matrices. */

  private attachStatic(root: Group): void {
    root.traverse(object => { object.updateMatrix(); object.matrixAutoUpdate = false })
    this.root.add(root)
  }

  /** Cancellation must release private geometry without touching shared assets. */
  private disposeAssemblyRoot(root: Group): void {
    root.removeFromParent()
    root.traverse(object => {
      if (object instanceof InstancedMesh) { this.removeFoundation(object); object.dispose() }
      if (object instanceof Mesh && !this.isSharedGeometry(object.geometry)) {
        this.draper?.remove(object.geometry); object.geometry.dispose()
      }
    })
  }

  /** Shared settlement geometry stays owned by this system until dispose(). */
  private isSharedGeometry(geometry: Mesh['geometry']): boolean {
    return geometry === this.box
      || geometry === this.tower
      || geometry === this.spire
      || geometry === this.anchorBeacon
      || geometry === this.dome
      || geometry === this.streetLampPole
      || geometry === this.streetLampGlowGeometry
      || geometry === this.dockDeck
      || geometry === this.dockPost
      || geometry === this.roof
  }

  /**
   * A route belongs to nearby source cells, not to the building roots that
   * happened to survive the four-settlement instance budget. Both endpoints
   * can discover the same canonical edge without creating another job.
   */
  private scheduleLinks(plan: SettlementPlan, sourceKey: string): void {
    const source = this.protectedPlans.get(sourceKey) ?? plan
    if (this.worker) {
      if (this.checkedGraphs.has(sourceKey)) return
      const [cx, cz] = sourceKey.split(',').map(Number)
      this.checkedGraphs.add(sourceKey)
      this.graphQueue.set(sourceKey, { key: sourceKey, cx: cx!, cz: cz!, x: source.x, z: source.z, kind: source.kind })
      return
    }
    this.queueRoadLinks(buildableRegionalLinksForSettlement(source, this.resolveRoadNeighbour,
      [...this.protectedPlans.values()]), sourceKey)
  }

  private queueRoadLinks(links: readonly RegionalRoadLink[], sourceKey: string): void {
    for (const link of links) {
      const sources = this.roadSources.get(link.key) ?? new Set<string>()
      sources.add(sourceKey)
      this.roadSources.set(link.key, sources)
      if (this.checkedLinks.has(link.key)) continue
      const job: RoadJob = { key: link.key, from: link.from, to: link.to }
      this.checkedLinks.add(link.key)
      this.roadJobs.set(link.key, job)
      this.linkQueue.push(job)
    }
  }

  /** Drop an edge only after every nearby source cell that discovered it leaves. */
  private releaseLinksForCell(sourceKey: string): void {
    this.graphQueue.delete(sourceKey)
    this.checkedGraphs.delete(sourceKey)
    for (const [key, sources] of this.roadSources) {
      if (!sources.delete(sourceKey) || sources.size) continue
      this.roadSources.delete(key)
      this.checkedLinks.delete(key)
      this.roadJobs.delete(key)
      this.removeRoadQueueEntries(key)
      const connection = this.connections.get(key)
      if (connection) {
        this.removeRoad(connection)
        this.connections.delete(key)
      }
    }
  }

  /** Remove one released edge without allocating replacement road queues. */
  private removeRoadQueueEntries(key: string): void {
    for (let index = this.linkQueue.length - 1; index >= 0; index--) {
      if (this.linkQueue[index]!.key === key) this.linkQueue.splice(index, 1)
    }
    for (let index = this.readyRoads.length - 1; index >= 0; index--) {
      if (this.readyRoads[index]!.key === key) this.readyRoads.splice(index, 1)
    }
  }

  /** Keep cached road plans but release GPU meshes as the player flies away. */
  private pruneDistantRoads(x: number, z: number): void {
    // Avoid allocating a Map entry pair per road on every flight frame.
    for (const key of this.connections.keys()) {
      const connection = this.connections.get(key)!
      if (roadDistanceSquared(x, z, connection.road) <= ROAD_KEEP_RADIUS * ROAD_KEEP_RADIUS) continue
      this.connections.delete(key)
      this.removeRoad(connection)
      this.deferRoad({ key, from: connection.from, to: connection.to, road: connection.road })
    }
  }

  private deferRoad(road: ReadyRoad): void {
    if (!this.checkedLinks.has(road.key) || !this.roadSources.has(road.key) || this.connections.has(road.key)) return
    if (!this.readyRoads.some(candidate => candidate.key === road.key)) this.readyRoads.push(road)
  }

  /** Choose the closest visible-ready route rather than whichever worker reply arrived first. */
  private nearestReadyRoad(x: number, z: number): number {
    let write = 0
    for (let read = 0; read < this.readyRoads.length; read++) {
      const road = this.readyRoads[read]!
      if (!this.checkedLinks.has(road.key) || this.connections.has(road.key)) continue
      this.readyRoads[write++] = road
    }
    this.readyRoads.length = write
    let nearest = -1, nearestDistanceSquared = Infinity
    for (let i = 0; i < this.readyRoads.length; i++) {
      const distanceSquared = roadDistanceSquared(x, z, this.readyRoads[i]!.road)
      if (distanceSquared > ROAD_LOAD_RADIUS * ROAD_LOAD_RADIUS || distanceSquared >= nearestDistanceSquared) continue
      nearest = i
      nearestDistanceSquared = distanceSquared
    }
    return nearest
  }

  /** Consume the connector nearest to the aircraft without sorting the queue. */
  private takeNearestRoadJob(x: number, z: number): RoadJob | undefined {
    let nearestIndex = -1
    let nearestDistanceSquared = Infinity
    let nearestKey = ''
    for (let index = 0; index < this.linkQueue.length; index++) {
      const job = this.linkQueue[index]!
      const fromDx = job.from.x - x, fromDz = job.from.z - z
      const toDx = job.to.x - x, toDz = job.to.z - z
      const distanceSquared = Math.min(fromDx * fromDx + fromDz * fromDz, toDx * toDx + toDz * toDz)
      if (distanceSquared < nearestDistanceSquared || (distanceSquared === nearestDistanceSquared && (nearestKey === '' || job.key < nearestKey))) {
        nearestIndex = index
        nearestDistanceSquared = distanceSquared
        nearestKey = job.key
      }
    }
    if (nearestIndex < 0) return undefined
    const job = this.linkQueue[nearestIndex]!
    const last = this.linkQueue.pop()!
    if (nearestIndex < this.linkQueue.length) this.linkQueue[nearestIndex] = last
    return job
  }

  /** A fixed mesh budget prevents a dense road graph from growing frame cost. */
  private canLoadRoad(candidate: ReadyRoad, x: number, z: number, commit = true): boolean {
    if (this.connections.size < MAX_LOADED_REGIONAL_ROADS) return true
    const candidateDistanceSquared = roadDistanceSquared(x, z, candidate.road)
    let farthestKey = '', farthest: LoadedRoad | undefined, farthestDistanceSquared = -Infinity
    for (const [key, connection] of this.connections) {
      const distanceSquared = roadDistanceSquared(x, z, connection.road)
      if (distanceSquared > farthestDistanceSquared) {
        farthestKey = key
        farthest = connection
        farthestDistanceSquared = distanceSquared
      }
    }
    if (!farthest || candidateDistanceSquared >= farthestDistanceSquared) return false
    if (!commit) return true
    this.connections.delete(farthestKey)
    this.removeRoad(farthest)
    this.deferRoad({ key: farthestKey, from: farthest.from, to: farthest.to, road: farthest.road })
    return true
  }

  private buildRegionalRoad(road: SettlementRoad, from: RegionalRoadEndpoint, to: RegionalRoadEndpoint): LoadedRoad {
    const steps = this.buildRegionalRoadSteps(road, from, to)
    let result = steps.next()
    while (!result.done) result = steps.next()
    return result.value
  }

  private *buildRegionalRoadSteps(road: SettlementRoad, from: RegionalRoadEndpoint, to: RegionalRoadEndpoint): Generator<void, LoadedRoad> {
    const root = new Group()
    let committed = false
    try {
      root.name = `regional_road_${regionalRoadKey(from, to)}`
      const x = (from.x + to.x) / 2, z = (from.z + to.z) / 2
      root.position.set(x, 0, z)
      // A broad gravel shoulder keeps the connector legible through the flight
      // fog and separates it from pale grass or sand without another road pass.
      const shoulderRoad: SettlementRoad = {
        width: road.width * 1.55,
        points: road.points.map(point => ({ ...point,
          y: point.structure === 'ground' ? (point.groundY ?? point.y - .45) + .3 : point.y - .08,
          leftX: point.leftX === undefined ? undefined : point.x + (point.leftX - point.x) * 1.55,
          leftZ: point.leftZ === undefined ? undefined : point.z + (point.leftZ - point.z) * 1.55,
          rightX: point.rightX === undefined ? undefined : point.x + (point.rightX - point.x) * 1.55,
          rightZ: point.rightZ === undefined ? undefined : point.z + (point.rightZ - point.z) * 1.55,
          leftY: point.structure === 'embankment' ? point.y - .08 : point.shoulderLeftY ?? (point.leftY ?? point.y) - .08,
          rightY: point.structure === 'embankment' ? point.y - .08 : point.shoulderRightY ?? (point.rightY ?? point.y) - .08 })),
      }
      // Two outer bands frame the lane without a gravel cap over its asphalt.
      // Retain the profile and shared material; fit faces to terrain triangles.
      yield
      const shoulderGeometry = yield* createRoadGeometrySteps(groundedRoadSpans(shoulderRoad), x, 0, z, .3, undefined, 1 / 1.55, true)
      if (shoulderGeometry) {
        const shoulder = new Mesh(shoulderGeometry, this.gravelShoulder)
        shoulder.name = 'RegionalRoadShoulder'
        root.add(shoulder)
      }
      yield
      const geometry = yield* createRoadGeometrySteps(groundedRoadSpans(road), x, 0, z, .45, road, undefined, true)
      if (geometry) {
        const asphalt = new Mesh(geometry, this.highway)
        asphalt.name = 'RegionalRoadAsphalt'; root.add(asphalt)
      }
      yield
      const bridgeGeometry = yield* createRoadGeometrySteps(bridgeSpans(road), x, 0, z)
      if (bridgeGeometry) {
        const bridge = new Mesh(bridgeGeometry, this.bridgeDeck)
        bridge.name = 'RegionalBridgeDeck'
        root.add(bridge)
      }
      yield
      const bridgeSides = roadStructureGeometry(road, x, z, true)
      if (bridgeSides) {
        const sides = new Mesh(bridgeSides, this.bridgeDeck)
        sides.name = 'RegionalBridgeSides'; root.add(sides)
      }
      yield
      const embankmentGeometry = roadStructureGeometry(road, x, z, false)
      if (embankmentGeometry) {
        const embankment = new Mesh(embankmentGeometry, this.gravelShoulder)
        embankment.name = 'RegionalRoadEmbankment'; root.add(embankment)
      }
      yield
      const pierPoints = bridgeSupportPoints(road)
      if (pierPoints.length) {
        const piers = new InstancedMesh(this.tower, this.regionalPierMaterial, pierPoints.length)
        const transform = new Object3D()
        pierPoints.forEach((point, i) => {
          const bed = (point.groundY ?? sampleClimate(point.x, point.z, settlementRuntimeClimateScratch).height) - 3
          const height = Math.max(1, point.y - bed)
          transform.position.set(point.x - x, bed + height * .5, point.z - z)
          transform.scale.set(Math.max(1.2, road.width * .1), height, Math.max(1.2, road.width * .1))
          transform.rotation.set(0, 0, 0)
          transform.updateMatrix()
          piers.setMatrixAt(i, transform.matrix)
        })
        piers.instanceMatrix.needsUpdate = true
        piers.computeBoundingSphere()
        piers.name = 'RegionalBridgePiers'
        root.add(piers)
      }
      yield
      const centerline: SettlementRoad = { width: .35, points: road.points.map(point => ({ x: point.x, y: point.y + .12,
        z: point.z, bridge: point.bridge, structure: point.structure })) }
      const marking = yield* createRoadGeometrySteps((yield* dashedRoadSteps([centerline], 6, 7)), x, 0, z, .57, undefined, undefined, true)
      if (marking) root.add(new Mesh(marking, this.highwayMark))
      // Edge strips give long links a readable silhouette through haze while
      // staying as one batched mesh per connector.
      yield
      const edges: SettlementRoad[] = [
        { width: .3, points: road.points.map(point => ({ x: point.leftX ?? point.x, y: (point.leftY ?? point.y) + .12,
          z: point.leftZ ?? point.z, bridge: point.bridge, structure: point.structure })) },
        { width: .3, points: road.points.map(point => ({ x: point.rightX ?? point.x, y: (point.rightY ?? point.y) + .12,
          z: point.rightZ ?? point.z, bridge: point.bridge, structure: point.structure })) },
      ]
      yield
      const edgeGeometry = yield* createRoadGeometrySteps(edges, x, 0, z, .57, undefined, undefined, true)
      if (edgeGeometry) root.add(new Mesh(edgeGeometry, this.highwayEdge))
      yield
      root.traverse(object => {
        if (object instanceof Mesh) this.draper?.add(object.geometry, x, 0, z)
      })
      this.attachStatic(root)
      const buildings = roadObstacleBuildings([road])
      const collisionPlan: SettlementPlan = { id: root.name, x, y: 0, z, kind: 'village', biome: from.biome,
        radius: buildings.reduce((radius, b) => Math.max(radius, Math.hypot(b.x - x, b.z - z) + Math.hypot(b.width, b.depth)), 0),
        buildings, roads: [] }
      if (buildings.length) {
        getCollisionIndex(collisionPlan)
        this.roadCollisionPlans.push(collisionPlan)
      }
      committed = true
      return { root, from, to, road, collisionPlan }
    } finally {
      if (!committed) this.disposeAssemblyRoot(root)
    }
  }

  private removeRoad(road: LoadedRoad): void {
    const index = this.roadCollisionPlans.indexOf(road.collisionPlan)
    if (index >= 0) this.roadCollisionPlans.splice(index, 1)
    road.root.removeFromParent()
    road.root.traverse(object => {
      if (object instanceof InstancedMesh) { this.removeFoundation(object); object.dispose() }
      else if (object instanceof Mesh && !this.isSharedGeometry(object.geometry)) {
        this.draper?.remove(object.geometry); object.geometry.dispose()
      }
    })
  }

  private remove(settlement: LoadedSettlement): void {
    if (this.protectedAnchors.size) {
      this.protectedRetryPending = true
      this.protectedRetryCooldown = 0
    }
    settlement.root.removeFromParent()
    settlement.root.traverse(object => {
      if (object instanceof InstancedMesh) { this.removeFoundation(object); object.dispose() }
      else if (object instanceof Mesh && !this.isSharedGeometry(object.geometry)) {
        this.draper?.remove(object.geometry); object.geometry.dispose()
      }
    })
  }
}
