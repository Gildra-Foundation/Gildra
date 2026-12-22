import test from 'node:test';
import assert from 'node:assert/strict';
import { formatHubTimer, keyCutoffs } from '../../components/wow/mythic/mythicHubTimers.ts';
import { dungeonRoutes, dungeonSlugs } from '../../lib/data/wow/mythic/dungeonRoutes.ts';

test('key durations retain minutes and two-digit seconds without decimal or clock coercion', () => {
  for (const [seconds, expected] of [[0,'00:00'],[5,'00:05'],[59,'00:59'],[60,'01:00'],[65,'01:05'],[1680,'28:00'],[1799,'29:59'],[6000,'100:00']]) {
    assert.equal(formatHubTimer(seconds), expected);
  }
});

test('invalid durations never print NaN, negative values, or fractional seconds', () => {
  for (const seconds of [NaN, Infinity, -Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(formatHubTimer(seconds), '—');
  }
});

test('upgrade cut-offs are 100, 80 and 60 percent of the timer, in whole seconds', () => {
  assert.deepEqual(keyCutoffs(1680), [{ chests: 1, seconds: 1680 }, { chests: 2, seconds: 1344 }, { chests: 3, seconds: 1008 }]);
  assert.deepEqual(keyCutoffs(1800).map(({ seconds }) => formatHubTimer(seconds)), ['30:00', '24:00', '18:00']);
  for (const slug of dungeonSlugs) for (const { seconds } of keyCutoffs(dungeonRoutes[slug].timerSeconds)) assert.match(formatHubTimer(seconds), /^\d{2}:\d{2}$/);
});

test('all eight hub durations use the same valid limits as their detail pages', () => {
  const before = JSON.stringify(dungeonSlugs);
  const sorted = [...dungeonSlugs].sort((a,b) => dungeonRoutes[a].timerSeconds - dungeonRoutes[b].timerSeconds);
  assert.equal(new Set(sorted).size, 8);
  for (let index = 0; index < sorted.length; index++) {
    const seconds = dungeonRoutes[sorted[index]].timerSeconds;
    assert.match(formatHubTimer(seconds), /^\d{2,}:\d{2}$/);
    assert(seconds > 0);
    if (index) assert(seconds >= dungeonRoutes[sorted[index-1]].timerSeconds);
  }
  assert.equal(JSON.stringify(dungeonSlugs), before);
});
