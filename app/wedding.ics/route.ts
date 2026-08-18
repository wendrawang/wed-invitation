import { weddingConfig, weddingDerived } from "../wedding.config";

const escapeIcsText = (value: string) =>
  value
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");

const foldIcsLine = (line: string) => {
  const chunks: string[] = [];
  let remaining = line;

  while (remaining.length > 73) {
    chunks.push(remaining.slice(0, 73));
    remaining = ` ${remaining.slice(73)}`;
  }

  chunks.push(remaining);
  return chunks.join("\r\n");
};

const addOneDay = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + 1));
  return date.toISOString().slice(0, 10).replaceAll("-", "");
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function GET() {
  const { event } = weddingConfig;
  const coupleName = weddingDerived.coupleName;
  const summary = `Pernikahan ${coupleName}`;
  const location = `${event.venue.name}, ${event.venue.address}`;
  const description = `${event.blessing.label} dan ${event.reception.label.toLowerCase()} pernikahan ${coupleName} di ${event.venue.name}. ${event.blessing.time}.`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${coupleName}//Wedding Invitation//ID`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${weddingDerived.date.compact}-${slugify(coupleName)}@wedding-invitation`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${weddingDerived.date.compact}`,
    `DTEND;VALUE=DATE:${addOneDay(event.date)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `GEO:${event.venue.coordinates.latitude};${event.venue.coordinates.longitude}`,
    `URL:${event.venue.websiteUrl}`,
    "STATUS:CONFIRMED",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Besok: ${summary} di ${event.venue.name}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const calendar = `${lines.map(foldIcsLine).join("\r\n")}\r\n`;

  return new Response(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slugify(coupleName)}-wedding.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
