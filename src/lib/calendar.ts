export interface CalendarEventInput {
  title: string;
  dateIso: string; // YYYY-MM-DD
  description?: string;
  url?: string | null;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toCompactDate(dateIso: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  if (!match) return null;
  return `${match[1]}${match[2]}${match[3]}`;
}

function addOneDayCompact(dateIso: string): string | null {
  const d = new Date(`${dateIso.trim()}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + 1);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export function isValidIsoDate(dateIso?: string | null): dateIso is string {
  if (!dateIso) return false;
  return toCompactDate(dateIso) !== null;
}

export function buildIcsContent(event: CalendarEventInput): string | null {
  const start = toCompactDate(event.dateIso);
  const end = addOneDayCompact(event.dateIso);
  if (!start || !end) return null;

  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const uid = `formsaathi-${start}-${Math.random().toString(36).slice(2, 10)}@formsaathi.app`;

  const descParts = [
    event.description?.trim(),
    event.url ? `Official Portal: ${event.url}` : undefined,
    "Reminder created via FormSaathi",
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FormSaathi//Scholarship Reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
    ...(event.url ? [`URL:${event.url}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-P2D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Reminder: ${event.title} is due in 2 days`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
}

export function downloadIcsFile(event: CalendarEventInput): boolean {
  const content = buildIcsContent(event);
  if (!content || typeof window === "undefined") return false;

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const slug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${slug || "formsaathi-reminder"}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
  return true;
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string | null {
  const start = toCompactDate(event.dateIso);
  const end = addOneDayCompact(event.dateIso);
  if (!start || !end) return null;

  const descParts = [
    event.description?.trim(),
    event.url ? `Official Portal: ${event.url}` : undefined,
    "Reminder created via FormSaathi",
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    details: descParts.join("\n"),
  });

  if (event.url) {
    params.set("location", event.url);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
