import "server-only";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { archiveLifetime, farmArchive } from "@/lib/wow/gearFarm/archive";

type Snapshot = { version: string; savedAt: number; [field: string]: unknown };

// Kept outside the expiring gear cache on the persistent application volume.
export function withDungeonStore<T>(owner: string, slug: string,
  work: (current: Snapshot | null, save: (snapshot: Snapshot) => void) => T): T {
  const root = process.env.GILDRA_AUCTION_STATE_DIR, secret = process.env.AUTH_SECRET;
  if (!root || !secret) throw Error("Storage unavailable");
  const directory = join(root, "dungeon-progress");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const scope = JSON.stringify(["forever-run-v1", owner, slug]);
  const key = createHmac("sha256", secret).update(scope).digest();
  const db = new DatabaseSync(join(directory, "progress.sqlite"));
  try {
    db.exec("PRAGMA busy_timeout=1000; CREATE TABLE IF NOT EXISTS progress(owner TEXT, slug TEXT, data BLOB NOT NULL, PRIMARY KEY(owner,slug)); BEGIN IMMEDIATE");
    const save = (snapshot: Snapshot) => {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const bytes = Buffer.concat([cipher.update(JSON.stringify(snapshot)), cipher.final()]);
      db.prepare("INSERT OR REPLACE INTO progress VALUES(?,?,?)").run(owner, slug, Buffer.concat([iv, cipher.getAuthTag(), bytes]));
    };
    const row = db.prepare("SELECT data FROM progress WHERE owner=? AND slug=?").get(owner, slug);
    let current: Snapshot | null = null;
    if (row) {
      const bytes = row.data as Uint8Array;
      const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0,12));
      cipher.setAuthTag(bytes.subarray(12,28));
      current = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString());
    } else {
      const previous = farmArchive(scope)?.read();
      if (previous?.savedAt > Date.now() - archiveLifetime) {
        save(previous);
        current = previous;
      }
    }
    const result = work(current, save);
    db.exec("COMMIT");
    return result;
  } finally { db.close(); }
}
