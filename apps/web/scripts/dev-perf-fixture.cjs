// Preloaded only by the isolated loopback Next process used for the timing check.
if (process.env.DEV_PERF_FIXTURE !== "1") throw Error("Dev benchmark only");
const fetchResource = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input.url ?? input);
  if (!url.hostname.endsWith(".api.blizzard.com")) return fetchResource(input, options);
  if (url.pathname !== "/profile/user/wow") return new Response(null, { status: 404 });
  await new Promise(resolve => setTimeout(resolve, 300));
  const characters = url.hostname.startsWith("eu.") ? Array.from({ length: 36 }, (_, i) => ({
    id: i + 1, name: "Sample" + i, level: 90, realm: { id: 1, slug: "sample", name: "Sample" },
    playable_class: { id: 1, name: "Warrior" }, playable_race: { id: 1, name: "Human" },
    faction: { type: "ALLIANCE", name: "Alliance" }, gender: { type: "MALE" },
    active_spec: { id: 72, name: "Fury" }, equipped_item_level: 250,
  })) : [];
  return Response.json({ wow_accounts: [{ id: 7, characters }] });
};
