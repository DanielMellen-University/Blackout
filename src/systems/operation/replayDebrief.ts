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
