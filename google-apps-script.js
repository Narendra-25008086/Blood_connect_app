const SHEET_ID = "1yV0feRi8-I__ia6qtsirbyZRpPMUkuUJUyqODI66mys";

/* =======================
   GET (Fetch all data)
   ─ Called by: api.js fetchRequests()
   ─ Returns: JSON array of row objects
======================= */
function doGet(e) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
  const data = sheet.getDataRange().getValues();

  if (data.length <= 1) {
    return jsonResponse([]);
  }

  const headers = data[0];
  const rows = data.slice(1);

  const result = rows
    .filter(row => row[0] !== '') // skip empty rows
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => {
        // Convert Date objects to ISO string so JSON is clean
        obj[h] = (row[i] instanceof Date) ? row[i].toISOString() : row[i];
      });
      return obj;
    });

  return jsonResponse(result);
}

/* =======================
   POST (Insert data)
   ─ Called by: api.js submitRequest()
   ─ Reads: e.parameter (URLSearchParams form body)
======================= */
function doPost(e) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
  const params = e.parameter || {};

  // Ensure header row exists on first run
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Timestamp', 'Patient Name', 'Blood Group', 'Hospital',
      'Location', 'Contact', 'Units', 'Urgency', 'Notes', 'ExpiryHours'
    ]);
  }

  sheet.appendRow([
    new Date(),                    // Timestamp
    params.patientName  || '',     // Patient Name
    params.bloodGroup   || '',     // Blood Group
    params.hospital     || '',     // Hospital
    params.location     || '',     // Location
    params.contact      || '',     // Contact
    params.units        || '',     // Units
    params.urgency      || '',     // Urgency
    params.notes        || '',     // Notes
    parseInt(params.expiryHours) || 120  // ExpiryHours
  ]);

  return jsonResponse({ success: true, message: "Data saved successfully" });
}

/* =======================
   Helper: JSON response
   ─ NOTE: Apps Script ContentService does NOT support
     setting custom CORS headers. CORS for GET works
     automatically when the app is deployed with
     "Who has access: Anyone". Make sure your deployment
     is set to:
       Execute as: Me
       Who has access: Anyone
======================= */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
