import type { ReplayFileFailure } from './replayFile'
import { analyzeOperationReplayFile, type OperationReplaySummary, type ReplayStageSummary } from './replayVerification'
import { measureGateApproach } from './score'

interface ScoreBreakdown {
  time: number
  flying: number
  gates: number
  discipline: number
}

interface DebriefGate {
  number: number
  distanceM: number | null
  elapsedSec: number | null
  withinCapture: boolean
  points: number
}

interface DebriefStage extends Pick<ReplayStageSummary, 'id' | 'score'> {
  elapsedSec: number | null
  scoreBreakdown: ScoreBreakdown | null
  gates: DebriefGate[]
}

export interface ReplayDebrief extends Pick<OperationReplaySummary, 'seed' | 'decisionPath' | 'score' | 'medal' | 'phase'> {
  source: string
  matches: boolean
  elapsedSec: number
  stages: DebriefStage[]
}

export function inspectOperationReplay(source: string, text: string): ReplayFileFailure | { ok: true; flight: ReplayDebrief } {
  const analysis = analyzeOperationReplayFile(text)
  if (!analysis.ok) return analysis
  const { attempt, transcript, verification } = analysis
  const { seed, decisionPath, score, medal, phase, stages } = verification.summary
  const flightStages = stages.map(stage => {
    const result = attempt.stages[stage.id]
    const samples = transcript.samples[stage.id]
    const startSec = samples[0]!.t
    const gates = result ? stage.gates.map((gate, index) => {
      const approach = measureGateApproach(gate, samples)
      return {
        number: index + 1,
        distanceM: approach?.distanceM ?? null,
        elapsedSec: approach ? approach.sampleTimeSec - startSec : null,
        withinCapture: approach?.withinCapture ?? false,
        points: result.passed ? approach?.points ?? 0 : 0,
      }
    }) : []
    return {
      id: stage.id,
      score: stage.score,
      elapsedSec: result?.elapsedSec ?? null,
      gates,
      scoreBreakdown: result ? {
        time: result.timeScore,
        flying: result.flyingScore,
        gates: result.gateScore,
        discipline: result.disciplineScore,
      } : null,
    }
  })
  return {
    ok: true,
    flight: {
      source, seed, decisionPath, score, medal, phase, matches: verification.matches,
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
    ...flight.stages.flatMap(stage => stage.elapsedSec === null || stage.scoreBreakdown === null
      ? [`${stage.id}: not reached`]
      : [
          `${stage.id}: ${stage.score} points, ${stage.elapsedSec.toFixed(3)} s`,
          `  ${formatScoreBreakdown(stage.scoreBreakdown, String)}`,
          ...stage.gates.map(formatDebriefGate),
        ]),
  ].join('\n')
}

function formatDebriefGate(gate: DebriefGate): string {
  if (gate.distanceM === null || gate.elapsedSec === null) return `  Gate ${gate.number}: no measurable approach`
  const proximity = gate.withinCapture ? 'within scoring radius' : 'outside scoring radius'
  return `  Gate ${gate.number}: ${gate.distanceM.toFixed(1)} m at ${gate.elapsedSec.toFixed(3)} s, ${gate.points} points (${proximity})`
}

type StageBriefMatch = 'same' | 'different-seed' | 'different-route' | 'different-energy'

export const stageBriefLabels: Record<StageBriefMatch, string> = {
  same: 'Same brief',
  'different-seed': 'Different seed',
  'different-route': 'Different route',
  'different-energy': 'Different energy choice',
}

interface GateDifference {
  number: number
  distanceM: number | null
  elapsedSec: number | null
  points: number
}

interface StageDifference {
  id: DebriefStage['id']
  brief: StageBriefMatch
  score: number | null
  elapsedSec: number | null
  scoreBreakdown: ScoreBreakdown | null
  gates: GateDifference[]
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

function compareStageBrief(baseline: ReplayDebrief, candidate: ReplayDebrief, id: DebriefStage['id']): StageBriefMatch {
  if (baseline.seed !== candidate.seed) return 'different-seed'
  if (id === 'transit' && baseline.decisionPath[0] !== candidate.decisionPath[0]) return 'different-route'
  if (id === 'egress' && baseline.decisionPath[1] !== candidate.decisionPath[1]) return 'different-energy'
  return 'same'
}

function compareGateApproaches(baseline: DebriefGate[], candidate: DebriefGate[]): GateDifference[] {
  return baseline.flatMap((gate, index) => {
    const other = candidate[index]
    if (!other) return []
    return [{
      number: gate.number,
      distanceM: difference(gate.distanceM, other.distanceM),
      elapsedSec: difference(gate.elapsedSec, other.elapsedSec),
      points: other.points - gate.points,
    }]
  })
}

export function compareOperationReplays(baseline: ReplayDebrief, candidate: ReplayDebrief): ReplayComparison {
  return {
    baseline, candidate,
    score: candidate.score - baseline.score,
    elapsedSec: candidate.elapsedSec - baseline.elapsedSec,
    stages: baseline.stages.map((stage, index) => {
      const other = candidate.stages[index]!
      const brief = compareStageBrief(baseline, candidate, stage.id)
      return {
        id: stage.id,
        brief,
        gates: brief === 'same' ? compareGateApproaches(stage.gates, other.gates) : [],
        score: difference(stage.score, other.score),
        elapsedSec: difference(stage.elapsedSec, other.elapsedSec),
        scoreBreakdown: scoreBreakdownDifference(stage.scoreBreakdown, other.scoreBreakdown),
      }
    }),
  }
}

function scoreBreakdownDifference(baseline: ScoreBreakdown | null, candidate: ScoreBreakdown | null): ScoreBreakdown | null {
  if (!baseline || !candidate) return null
  return {
    time: candidate.time - baseline.time,
    flying: candidate.flying - baseline.flying,
    gates: candidate.gates - baseline.gates,
    discipline: candidate.discipline - baseline.discipline,
  }
}

function formatScoreBreakdown(scores: ScoreBreakdown, format: (value: number) => string): string {
  return `Time ${format(scores.time)} · Flying ${format(scores.flying)} · Gates ${format(scores.gates)} · Discipline ${format(scores.discipline)}`
}

export function signed(value: number, decimals = 0): string {
  const rounded = value.toFixed(decimals)
  return Number(rounded) === 0 ? (0).toFixed(decimals) : `${value > 0 ? '+' : ''}${rounded}`
}

function formatGateDifference(gate: GateDifference): string {
  const distance = gate.distanceM === null ? '—' : `${signed(gate.distanceM, 1)} m`
  const time = gate.elapsedSec === null ? '—' : `${signed(gate.elapsedSec, 3)} s`
  return `  Gate ${gate.number}: ${distance} closest distance, ${time}, ${signed(gate.points)} points`
}

export function formatReplayComparison(comparison: ReplayComparison): string {
  const { baseline, candidate } = comparison
  return [
    'Ridge relay comparison',
    `Baseline ${JSON.stringify(baseline.source)} · seed ${baseline.seed} · ${baseline.decisionPath.join(' then ')}: ${baseline.score} points (${baseline.medal}), ${baseline.elapsedSec.toFixed(3)} s`,
    `Candidate ${JSON.stringify(candidate.source)} · seed ${candidate.seed} · ${candidate.decisionPath.join(' then ')}: ${candidate.score} points (${candidate.medal}), ${candidate.elapsedSec.toFixed(3)} s`,
    `Candidate minus baseline: ${signed(comparison.score)} points, ${signed(comparison.elapsedSec, 3)} s`,
    ...comparison.stages.flatMap(stage => stage.score === null || stage.elapsedSec === null || stage.scoreBreakdown === null
      ? [`${stage.id}: not reached in both replays`]
      : [
          `${stage.id}: ${signed(stage.score)} points, ${signed(stage.elapsedSec, 3)} s${stage.brief === 'same' ? '' : ` · ${stageBriefLabels[stage.brief]}`}`,
          `  ${formatScoreBreakdown(stage.scoreBreakdown, signed)}`,
          ...stage.gates.map(formatGateDifference),
        ]),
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
