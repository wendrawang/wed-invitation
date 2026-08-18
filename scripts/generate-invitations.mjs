import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const valueAfter = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const inputPath = valueAfter("--input", "data/guests.txt");
const outputDirectory = valueAfter("--output", "generated");
const siteUrl = valueAfter("--site-url", "http://localhost:5173").replace(/\/$/, "");

const sqlQuote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const csvQuote = (value) => `"${String(value).replaceAll('"', '""')}"`;

let source;
try {
  source = await readFile(inputPath, "utf8");
} catch {
  console.error(`Tidak dapat membaca ${inputPath}. Salin data/guests.example.txt menjadi data/guests.txt terlebih dahulu.`);
  process.exit(1);
}

const guestNames = source
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));

if (guestNames.length === 0) {
  console.error("Daftar tamu kosong.");
  process.exit(1);
}

const createdAt = new Date().toISOString();
const records = guestNames.map((guestName) => ({
  id: randomUUID(),
  guestName: guestName.slice(0, 100),
  guestToken: randomBytes(24).toString("base64url"),
}));

const sql = [
  "-- Generated invitation records. Keep this file private.",
  "BEGIN TRANSACTION;",
  ...records.map(
    ({ id, guestName, guestToken }) =>
      `INSERT INTO invitations (id, guest_token, guest_name, party_size, created_at) VALUES (${sqlQuote(id)}, ${sqlQuote(guestToken)}, ${sqlQuote(guestName)}, 2, ${sqlQuote(createdAt)});`,
  ),
  "COMMIT;",
  "",
].join("\n");

const csv = [
  ["guest_name", "party_size", "invitation_url"],
  ...records.map(({ guestName, guestToken }) => [
    guestName,
    "2",
    `${siteUrl}/?invite=${guestToken}`,
  ]),
]
  .map((row) => row.map(csvQuote).join(","))
  .join("\n");

await mkdir(outputDirectory, { recursive: true });
await Promise.all([
  writeFile(path.join(outputDirectory, "invitations.sql"), sql, "utf8"),
  writeFile(path.join(outputDirectory, "invitation-links.csv"), `${csv}\n`, "utf8"),
]);

console.log(`Berhasil membuat ${records.length} undangan (masing-masing selalu untuk 2 orang).`);
console.log(`SQL D1 : ${path.join(outputDirectory, "invitations.sql")}`);
console.log(`Daftar link: ${path.join(outputDirectory, "invitation-links.csv")}`);
