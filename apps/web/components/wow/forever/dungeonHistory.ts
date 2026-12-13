export type Finish = [started: number, finished: number];
export type Run = { done: number[]; started?: number; finished?: number; history?: Finish[] };

export function historyOf(run: Run): Finish[] {
  const valid = Array.isArray(run.history) ? run.history.filter(pair =>
    Array.isArray(pair) && pair.length === 2 && pair.every(Number.isSafeInteger) && pair[0] > 0 && pair[1] >= pair[0]) : [];
  if (run.started && run.finished && run.finished >= run.started && !valid.some(([start]) => start === run.started))
    return [...valid, [run.started, run.finished]];
  return valid;
}

export function record(run: Run, done: number[], total: number, now: number): Run {
  const started = run.started ?? now;
  const history = historyOf(run).filter(([start]) => start !== started);
  if (done.length < total) return { started, done, history };
  const finished = Math.max(started, now);
  history.push([started, finished]);
  return { started, finished, done, history };
}

export function duration([start, end]: Finish) {
  const seconds = Math.floor((end - start) / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function bestTime(history: Finish[]) {
  return history.reduce((a,b) => a[1] - a[0] <= b[1] - b[0] ? a : b);
}
