/** How fast the frames are: the time each takes and the intervals while the view moves. */
export class FramePace {
  /** Frames drawn, and callbacks that drew nothing (the living layers' 30 fps gate). */
  frames = 0;
  idle = 0;
  private times: number[] = [];
  private intervals: number[] = [];

  /** A frame of a moving view, this long (ms) after the one before. */
  moved(interval: number) {
    this.intervals.push(interval);
    if (this.intervals.length > 600) this.intervals.shift();
  }

  /** Counts what a frame took (ms); every 40 frames tells whether they are too slow (then draw fewer pixels rather than drop frames). */
  slow(ms: number) {
    this.times.push(ms);
    if (this.times.length < 40) return false;
    const average = mean(this.times);
    this.times = [];
    return average > 14;
  }

  stats() {
    const sorted = [...this.intervals].sort((a, b) => a - b);
    const at = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
    return { frameMs: mean(this.times), intervalP50: at(0.5), intervalP95: at(0.95), samples: sorted.length, frames: this.frames, idleFrames: this.idle };
  }
}

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
