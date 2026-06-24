/**
 * Blood Connect Platform — API Module
 * Author: Narendra Krishnan K S (AIML)
 * Handles all Google Apps Script API communication
 */

const API = (() => {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxY0sVDedD8vDoI9D4qsKEbz1JboIY4NLRUx6l-PllhlRm7vA8cy7Pc6BBdpqA5l8s/exec';

  let _cache = null;
  let _cacheTime = 0;
  const CACHE_TTL = 60 * 1000; // 1 minute

  /* ── XSS Sanitizer ─────────────────────────────────── */
  function sanitize(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .trim();
  }

  /* ── Fetch all requests ─────────────────────────────── */
  async function fetchRequests(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && _cache && (now - _cacheTime) < CACHE_TTL) {
      return _cache;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      // Plain GET — doGet() in Apps Script needs no parameters
      const res = await fetch(ENDPOINT, {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();

      // Parse: handle wrapped JSON or plain arrays
      let raw;
      try { raw = JSON.parse(text); }
      catch { throw new Error('Invalid JSON from API'); }

      // Normalize — API may return array or {data:[...]} object
      const rows = Array.isArray(raw) ? raw : (raw.data || raw.rows || []);

      const mapped = rows
        .filter(r => r && (r['Patient Name'] || r[1]))
        .map((r, idx) => normalizeRow(r, idx));

      // Filter: use each row's own expiryHours (default 120h)
      const active = mapped.filter(r => {
        const expiry = (r.expiryHours || 120) * 60 * 60 * 1000;
        return (Date.now() - new Date(r.timestamp).getTime()) < expiry || r.urgency === 'Critical';
      });
      active.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      _cache = active;
      _cacheTime = Date.now();
      return active;
    } catch (err) {
      clearTimeout(timeout);
      // Return cached even if stale on network error
      if (_cache) return _cache;
      console.error('[API] fetchRequests:', err);
      return [];
    }
  }

  /* ── Submit new request ─────────────────────────────── */
  async function submitRequest(data) {
    const payload = {
      timestamp:   new Date().toISOString(),
      patientName: sanitize(data.patientName),
      bloodGroup:  sanitize(data.bloodGroup),
      hospital:    sanitize(data.hospital),
      location:    sanitize(data.location),
      contact:     sanitize(data.contact),
      units:       parseInt(data.units) || 1,
      urgency:     sanitize(data.urgency),
      expiryHours: Math.min(170, Math.max(120, parseInt(data.expiryHours) || 120)),
      notes:       sanitize(data.notes || '')
    };

    // Duplicate detection (same name + blood group in last 2h)
    if (_cache) {
      const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
      const duplicate = _cache.find(r =>
        r.patientName.toLowerCase() === payload.patientName.toLowerCase() &&
        r.bloodGroup === payload.bloodGroup &&
        new Date(r.timestamp).getTime() > twoHoursAgo
      );
      if (duplicate) throw new Error('DUPLICATE: A similar request was submitted recently.');
    }

    try {
      // Build form body matching doPost(e) e.parameter field names exactly
      const form = new URLSearchParams();
      Object.entries(payload).forEach(([k, v]) => form.append(k, v));

      // mode: 'no-cors' is required — Apps Script redirects POST responses
      // which strips CORS headers. Response is opaque; we use optimistic cache.
      await fetch(ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        body: form
      });

      // Optimistically add to cache
      const newEntry = { ...payload, id: 'local_' + Date.now() };
      if (_cache) _cache.unshift(normalizeRow(newEntry));
      _cacheTime = Date.now();

      return { success: true };
    } catch (err) {
      throw err;
    }
  }

  /* ── Normalize a row object ─────────────────────────── */
  function normalizeRow(r, idx = 0) {
    // Handle both object-key and array-index formats
    // Note: sheet returns 'notes' (lowercase) and Contact as a number
    const ts = r['Timestamp'] || r.timestamp || r[0] || new Date().toISOString();
    return {
      id:          r.id || 'row_' + idx + '_' + Date.now(),
      timestamp:   ts,
      patientName: r['Patient Name'] || r.patientName || r[1] || 'Unknown',
      bloodGroup:  r['Blood Group']  || r.bloodGroup  || r[2] || 'O+',
      hospital:    r['Hospital']     || r.hospital    || r[3] || 'Not specified',
      location:    r['Location']     || r.location    || r[4] || 'Not specified',
      contact:     String(r['Contact'] || r.contact   || r[5] || ''),
      units:       parseInt(r['Units'] || r.units     || r[6]) || 1,
      urgency:     r['Urgency']      || r.urgency     || r[7] || 'Medium',
      expiryHours: parseInt(r['ExpiryHours'] || r.expiryHours || r[9]) || 120,
      notes:       r['Notes']  || r.notes  || r[8] || ''   // sheet uses lowercase 'notes'
    };
  }

  /* ── Invalidate cache ───────────────────────────────── */
  function invalidateCache() {
    _cache = null;
    _cacheTime = 0;
  }

  return { fetchRequests, submitRequest, invalidateCache, sanitize };
})();

window.BloodConnectAPI = API;
