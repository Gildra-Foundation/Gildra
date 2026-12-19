import { createHash } from "node:crypto";
const { foreverSearch } = await import(process.cwd() + '/lib/forever/database/server.ts');
const { getBattleNetCharacters } = await import(process.cwd() + '/lib/wow/battleNetCharacters.ts');
const groups = {
    browse: [{}, { page: '9' }, { page: '9999999' }, { type: 'spell' }, { type: 'npc' }, { type: 'recipe' }, { type: 'quest' }],
    popular: [{ q: 'sword' }, { q: 'меч' }, { q: 'fire', type: 'spell' }, { q: 'огн', type: 'spell' }, { minLevel: '30', maxLevel: '60', quality: '3' }, { q: 'staff', minLevel: '10' }, { related: 'spell:16814' }],
    distinct: Array.from({ length: 260 }, (_, i) => ({ q: 'o' + i, type: i % 2 ? 'item' : 'spell' }))
};
for (const [group, queries] of Object.entries(groups)) {
    const hash = createHash('sha256');
    for (const q of queries)
        hash.update(JSON.stringify(await foreverSearch(q)));
    const times = [];
    for (let i = 0; i < 600; i++) {
        const start = performance.now();
        await foreverSearch(queries[i % queries.length]);
        times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    console.log(group, hash.digest('hex').slice(0, 20), times[300], times[570], times.reduce((a, b) => a + b, 0));
}
let calls = 0;
globalThis.fetch = async () => { calls++; await new Promise(r => setTimeout(r, 25)); return Response.json({ wow_accounts: [] }); };
for (const n of [1, 8, 32]) {
    calls = 0;
    const start = performance.now();
    await Promise.all(Array.from({ length: n }, () => getBattleNetCharacters("synthetic-" + n, 'ru')));
    console.log('Concurrent', n, calls, performance.now() - start);
}
