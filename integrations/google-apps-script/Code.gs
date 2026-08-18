/**
 * Optional Google Sheets mirror for Cloudflare D1.
 * D1 remains the source of truth; this script only makes the guest list easy
 * to view in Google Sheets.
 */
const SHEET_NAME = "RSVP";
const HEADERS = [
  "invitation_id",
  "guest_name",
  "party_size",
  "rsvp_status",
  "note",
  "rsvp_updated_at",
  "checked_in_at",
  "last_synced_at",
];

function jsonResponse_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeCell_(value) {
  const text = value == null ? "" : String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return jsonResponse_({ ok: true, service: "wedding-rsvp-sheet-mirror" });
}

function doPost(event) {
  try {
    const payload = JSON.parse(event.postData.contents || "{}");
    const expectedSecret = PropertiesService.getScriptProperties().getProperty("WEDDING_SHARED_SECRET");

    if (!expectedSecret || payload.sharedSecret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: "unauthorized" });
    }

    if (!payload.invitationId || !payload.guestName || Number(payload.partySize) !== 2) {
      return jsonResponse_({ ok: false, error: "invalid_payload" });
    }

    const sheet = getSheet_();
    const values = [
      safeCell_(payload.invitationId),
      safeCell_(payload.guestName),
      2,
      safeCell_(payload.rsvpStatus),
      safeCell_(payload.note),
      safeCell_(payload.rsvpUpdatedAt),
      safeCell_(payload.checkedInAt),
      new Date().toISOString(),
    ];

    const lastRow = sheet.getLastRow();
    let targetRow = lastRow + 1;
    if (lastRow > 1) {
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
      const foundIndex = ids.findIndex(function (row) {
        return row[0] === String(payload.invitationId);
      });
      if (foundIndex >= 0) targetRow = foundIndex + 2;
    }

    sheet.getRange(targetRow, 1, 1, values.length).setValues([values]);
    return jsonResponse_({ ok: true });
  } catch (error) {
    return jsonResponse_({ ok: false, error: String(error) });
  }
}
