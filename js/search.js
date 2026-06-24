/**
 * Blood Connect Platform — Search & Filter Module
 * Author: Narendra Krishnan K S (AIML)
 */

const Search = (() => {
  let _allRequests = [];
  let _filtered = [];
  let _currentPage = 1;
  const PER_PAGE = 9;

  /* ── Set data ───────────────────────────────────────── */
  function setData(data) {
    _allRequests = data;
    _filtered = [...data];
    _currentPage = 1;
  }

  /* ── Apply filters ──────────────────────────────────── */
  function applyFilters({ query = '', bloodGroup = '', urgency = '', location = '', sort = 'newest' }) {
    const q = query.toLowerCase().trim();

    _filtered = _allRequests.filter(r => {
      const matchQ = !q || [
        r.patientName, r.hospital, r.location, r.bloodGroup, r.urgency
      ].some(f => f.toLowerCase().includes(q));

      const matchBG = !bloodGroup || r.bloodGroup === bloodGroup;
      const matchU  = !urgency   || r.urgency.toLowerCase() === urgency.toLowerCase();
      const matchL  = !location  || r.location.toLowerCase().includes(location.toLowerCase());

      return matchQ && matchBG && matchU && matchL;
    });

    // Sort
    if (sort === 'newest') {
      _filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } else if (sort === 'oldest') {
      _filtered.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    } else if (sort === 'urgency') {
      const order = { 'Critical': 0, 'High': 1, 'Medium': 2, 'Low': 3 };
      _filtered.sort((a, b) => (order[a.urgency] ?? 4) - (order[b.urgency] ?? 4));
    } else if (sort === 'units') {
      _filtered.sort((a, b) => b.units - a.units);
    }

    _currentPage = 1;
    return getPage();
  }

  /* ── Pagination ─────────────────────────────────────── */
  function getPage(page = 1) {
    _currentPage = page;
    const start = (page - 1) * PER_PAGE;
    const end   = start + PER_PAGE;
    return {
      items: _filtered.slice(start, end),
      total: _filtered.length,
      page: _currentPage,
      totalPages: Math.ceil(_filtered.length / PER_PAGE),
      perPage: PER_PAGE
    };
  }

  function nextPage() { return getPage(_currentPage + 1); }
  function prevPage() { return getPage(_currentPage - 1); }
  function getCurrentPage() { return _currentPage; }
  function getTotalPages()  { return Math.ceil(_filtered.length / PER_PAGE); }
  function getStats() {
    const groups = {};
    const locs   = {};
    let emergencyCount = 0;

    _allRequests.forEach(r => {
      groups[r.bloodGroup] = (groups[r.bloodGroup] || 0) + 1;
      locs[r.location]     = (locs[r.location] || 0) + 1;
      if (r.urgency === 'Critical') emergencyCount++;
    });

    const sortedGroups = Object.entries(groups).sort((a, b) => b[1] - a[1]);
    const sortedLocs   = Object.entries(locs).sort((a, b) => b[1] - a[1]);

    return {
      total:     _allRequests.length,
      emergency: emergencyCount,
      topBloodGroup: sortedGroups[0]?.[0] || 'N/A',
      topLocation:   sortedLocs[0]?.[0] || 'N/A',
      bloodGroups:   sortedGroups.slice(0, 8),
      locations:     sortedLocs.slice(0, 5)
    };
  }

  return { setData, applyFilters, getPage, nextPage, prevPage,
           getCurrentPage, getTotalPages, getStats };
})();

window.BloodSearch = Search;
