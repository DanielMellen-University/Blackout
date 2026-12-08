import type { ReplayFileFailure } from './replayFile'
import { verifyOperationReplayFile, type OperationReplaySummary, type ReplayStageSummary } from './replayVerification'

interface DebriefStage extends Pick<ReplayStageSummary, 'id' | 'score'> {
  elapsedSec: number | null
}

export interface ReplayDebrief extends Pick<OperationReplaySummary, 'seed' | 'decisionPath' | 'score' | 'medal' | 'phase'> {
  source: string
  matches: boolean
  elapsedSec: number
  stages: DebriefStage[]
}

export function inspectOperationReplay(source: string, text: string): ReplayFileFailure | { ok: true; flight: ReplayDebrief } {
  const result = verifyOperationReplayFile(text)
  if (!result.ok) return result
  const { seed, decisionPath, score, medal, phase, stages } = result.summary
  const flightStages = stages.map(stage => ({
    id: stage.id,
    score: stage.score,
    elapsedSec: stage.score === null ? null : stage.elapsedSec,
  }))
  return {
    ok: true,
    flight: {
      source, seed, decisionPath, score, medal, phase, matches: result.matches,
      elapsedSec: flightStages.reduce((sum, stage) => sum + (stage.elapsedSec ?? 0), 0),
      stages: flightStages,
    },
  }
}

export function formatReplayDebrief(flight: ReplayDebrief): string {
  const [route, energy] = flight.decisionPath
  return [
    `Ridge relay debrief for ${JSON.stringify(flight.source)}`,
    `Seed ${flight.seed} · ${route} then ${energy} · ${flight.phase} · ${flight.matches ? 'score verified' : 'score claim mismatch'}`,
    `Total: ${flight.score} points (${flight.medal}), ${flight.elapsedSec.toFixed(3)} s`,
    ...flight.stages.map(stage => stage.elapsedSec === null
      ? `${stage.id}: not reached`
      : `${stage.id}: ${stage.score} points, ${stage.elapsedSec.toFixed(3)} s`),
  ].join('\n')
}

interface StageDifference {
  id: DebriefStage['id']
  score: number | null
  elapsedSec: number | null
}

export interface ReplayComparison {
  baseline: ReplayDebrief
  candidate: ReplayDebrief
  score: number
  elapsedSec: number
  stages: StageDifference[]
}

function difference(baseline: number | null, candidate: number | null): number | null {
  return baseline === null || candidate === null ? null : candidate - baseline
}

export function compareOperationReplays(baseline: ReplayDebrief, candidate: ReplayDebrief): ReplayComparison {
  return {
    baseline, candidate,
    score: candidate.score - baseline.score,
    elapsedSec: candidate.elapsedSec - baseline.elapsedSec,
    stages: baseline.stages.map((stage, index) => {
      const other = candidate.stages[index]!
      return {
        id: stage.id,
        score: difference(stage.score, other.score),
        elapsedSec: difference(stage.elapsedSec, other.elapsedSec),
      }
    }),
  }
}

export function signed(value: number, decimals = 0): string {
  const rounded = value.toFixed(decimals)
  return Number(rounded) === 0 ? (0).toFixed(decimals) : `${value > 0 ? '+' : ''}${rounded}`
}

export function formatReplayComparison(comparison: ReplayComparison): string {
  const { baseline, candidate } = comparison
  return [
    'Ridge relay comparison',
    `Baseline ${JSON.stringify(baseline.source)}: ${baseline.score} points (${baseline.medal}), ${baseline.elapsedSec.toFixed(3)} s`,
    `Candidate ${JSON.stringify(candidate.source)}: ${candidate.score} points (${candidate.medal}), ${candidate.elapsedSec.toFixed(3)} s`,
    `Candidate minus baseline: ${signed(comparison.score)} points, ${signed(comparison.elapsedSec, 3)} s`,
    ...comparison.stages.map(stage => stage.score === null || stage.elapsedSec === null
      ? `${stage.id}: not reached in both replays`
      : `${stage.id}: ${signed(stage.score)} points, ${signed(stage.elapsedSec, 3)} s`),
  ].join('\n')
}

export type ReplayDebriefReport =
  | { schemaVersion: 1; kind: 'inspection'; flight: ReplayDebrief }
  | { schemaVersion: 1; kind: 'comparison'; comparison: ReplayComparison }

export function createReplayDebriefReport(baseline: ReplayDebrief, candidate?: ReplayDebrief): ReplayDebriefReport {
  return candidate
    ? { schemaVersion: 1, kind: 'comparison', comparison: compareOperationReplays(baseline, candidate) }
    : { schemaVersion: 1, kind: 'inspection', flight: baseline }
}

export function formatReplayReport(report: ReplayDebriefReport): string {
  return report.kind === 'comparison' ? formatReplayComparison(report.comparison) : formatReplayDebrief(report.flight)
}
