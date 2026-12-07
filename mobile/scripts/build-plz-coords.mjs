// Builds assets/data/plz-coords.json (postal code → [lat, lng]) from the backend's places data.
// Run from mobile/: pnpm build:plz-coords
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SOURCE = "../backend/data/places-de.tsv";
const TARGET_DIR = "assets/data";
const TARGET = `${TARGET_DIR}/plz-coords.json`;

const [header, ...rows] = readFileSync(SOURCE, "utf-8").trim().split("\n");
const col = Object.fromEntries(header.split("\t").map((name, i) => [name, i]));

// Several places can share a postal code: keep the largest one's position
const best = new Map();
for (const row of rows) {
	const fields = row.split("\t");
	const postalCode = fields[col.postal_code];
	if (!postalCode) continue;
	const size = Number(fields[col.size]);
	if ((best.get(postalCode)?.size ?? -1) < size) {
		best.set(postalCode, { lat: Number(fields[col.lat]), lng: Number(fields[col.lng]), size });
	}
}

// One entry per line, sorted, 3 decimals (~100 m): small, readable diffs, already Prettier-formatted
const lines = [...best]
	.sort(([a], [b]) => a.localeCompare(b))
	.map(([plz, { lat, lng }]) => `\t"${plz}": [${+lat.toFixed(3)}, ${+lng.toFixed(3)}]`);

mkdirSync(TARGET_DIR, { recursive: true });
writeFileSync(TARGET, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${best.size} postal codes → ${TARGET}`);
