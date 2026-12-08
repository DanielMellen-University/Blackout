import { signed, stageBriefLabels, type ReplayDebrief, type ReplayDebriefReport } from './replayDebrief'

const styles = `
:root {
  color-scheme: dark;
  font: 16px/1.5 system-ui, sans-serif;
  color: #eff4fb;
  background: #101722;
}
* { box-sizing: border-box; }
body { margin: 0; }
main { max-width: 72rem; margin: auto; padding: 2.5rem clamp(1rem, 4vw, 3rem); }
h1 { margin: 0 0 1.5rem; font-size: clamp(1.9rem, 5vw, 3rem); line-height: 1.12; }
h2 { margin: 0 0 .7rem; font-size: 1.15rem; }
p { margin: 0; }
.flights { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: 1rem; }
.flight, .stage-report { border: 1px solid #34445b; border-radius: .75rem; background: #182334; padding: 1.25rem; }
.source { color: #bfcde0; overflow-wrap: anywhere; font-family: ui-monospace, monospace; font-size: .85rem; }
dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .85rem 1rem; margin: 1.25rem 0; }
dt { color: #bfcde0; font-size: .85rem; }
dd { margin: .1rem 0 0; font-weight: 600; font-variant-numeric: tabular-nums; }
.verified { color: #9ce1c8; }
.mismatch { color: #ffca97; }
.stage-report { margin-top: 1rem; }
.totals { margin-bottom: .85rem; color: #cbd8ed; }
.table-scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; text-align: right; font-variant-numeric: tabular-nums; }
th, td { border-bottom: 1px solid #34445b; padding: .65rem .7rem; white-space: nowrap; }
th:first-child { text-align: left; }
thead th { color: #bfcde0; font-size: .85rem; font-weight: 600; }
tbody tr:last-child > * { border-bottom: 0; }
tbody tr:nth-child(2n) { background: #1c293c; }
`

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"']/g, character => entities[character]!)
}

function table(headers: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  return `<div class="table-scroll"><table>
<thead><tr>${headers.map(header => `<th scope="col">${escapeHtml(header)}</th>`).join('')}</tr></thead>
<tbody>${rows.map(([label, ...values]) => `<tr><th scope="row">${escapeHtml(label!)}</th>${values.map(value => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('\n')}</tbody>
</table></div>`
}

function flightCard(label: string, flight: ReplayDebrief): string {
  const [route, energy] = flight.decisionPath
  return `<article class="flight">
<h2>${label}</h2>
<p class="source">${escapeHtml(flight.source)}</p>
<dl>
  <div><dt>Score</dt><dd>${flight.score} points · ${escapeHtml(flight.medal)}</dd></div>
  <div><dt>Time</dt><dd>${flight.elapsedSec.toFixed(3)} s</dd></div>
  <div><dt>Seed</dt><dd>${flight.seed}</dd></div>
  <div><dt>Decisions</dt><dd>${escapeHtml(route)} then ${escapeHtml(energy)}</dd></div>
</dl>
<p class="${flight.matches ? 'verified' : 'mismatch'}">${flight.matches ? 'Score verified' : 'Score claim mismatch'} · ${escapeHtml(flight.phase)}</p>
</article>`
}

function time(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(3)} s`
}

export function formatReplayReportHtml(report: ReplayDebriefReport): string {
  const comparing = report.kind === 'comparison'
  const title = comparing ? 'Ridge relay comparison' : 'Ridge relay debrief'
  let flights: string
  let stages: string
  if (comparing) {
    const { baseline, candidate, score, elapsedSec, stages: differences } = report.comparison
    flights = flightCard('Baseline', baseline) + flightCard('Candidate', candidate)
    stages = `<p class="totals">Candidate minus baseline · ${signed(score)} points · ${signed(elapsedSec, 3)} s</p>` + table(
      ['Stage', 'Brief', 'Baseline points', 'Candidate points', 'Point difference', 'Baseline time', 'Candidate time', 'Time difference'],
      differences.map((stage, index) => {
        const first = baseline.stages[index]!
        const second = candidate.stages[index]!
        return [stage.id, stageBriefLabels[stage.brief], first.score ?? '—', second.score ?? '—', stage.score === null ? '—' : signed(stage.score),
          time(first.elapsedSec), time(second.elapsedSec), stage.elapsedSec === null ? '—' : `${signed(stage.elapsedSec, 3)} s`]
      }),
    )
  } else {
    flights = flightCard('Replay', report.flight)
    stages = table(['Stage', 'Points', 'Time'], report.flight.stages.map(stage => [
      stage.id, stage.score ?? 'Not reached', time(stage.elapsedSec),
    ]))
  }
  const scores = comparing ? report.comparison.stages : report.flight.stages
  const scoreFormat = comparing ? signed : String
  const components = table(['Stage', 'Time points', 'Flying points', 'Gate points', 'Discipline points'], scores.map(stage => {
    const breakdown = stage.scoreBreakdown
    return [stage.id, ...[breakdown?.time, breakdown?.flying, breakdown?.gates, breakdown?.discipline]
      .map(score => score === undefined ? '—' : scoreFormat(score))]
  }))
  const gates = comparing ? `<section class="stage-report"><h2>Gate differences</h2>
<p class="totals">Differences compare candidate to baseline for matching stage briefs.</p>${table(
    ['Gate', 'Closest distance difference', 'Stage time difference', 'Point difference'],
    report.comparison.stages.flatMap(stage => stage.gates.map(gate => [
      `${stage.id} ${gate.number}`, gate.distanceM === null ? '—' : `${signed(gate.distanceM, 1)} m`,
      gate.elapsedSec === null ? '—' : `${signed(gate.elapsedSec, 3)} s`, signed(gate.points),
    ])),
  )}</section>` : `<section class="stage-report"><h2>Gate approaches</h2>${table(
    ['Gate', 'Closest distance', 'Stage time', 'Radius', 'Points'],
    report.flight.stages.flatMap(stage => stage.gates.map(gate => [
      `${stage.id} ${gate.number}`, gate.distanceM === null ? '—' : `${gate.distanceM.toFixed(1)} m`,
      time(gate.elapsedSec), gate.withinCapture ? 'Within' : 'Outside', gate.points,
    ])),
  )}</section>`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${styles}</style>
</head>
<body><main>
<h1>${title}</h1>
<section aria-label="Replays" class="flights">${flights}</section>
<section class="stage-report"><h2>Stage results</h2>${stages}</section>
<section class="stage-report"><h2>${comparing ? 'Point differences by scoring component' : 'Points by scoring component'}</h2>${components}</section>
${gates}
</main></body>
</html>`
}
