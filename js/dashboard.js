/**
 * Blood Connect Platform — Dashboard & Analytics Module
 * Author: Narendra Krishnan K S (AIML)
 */

const Dashboard = (() => {

  /* ── Render stat cards ──────────────────────────────── */
  function renderStats(stats, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const items = [
      { icon: '🩸', label: 'Total Requests', value: stats.total, change: '+12% this week' },
      { icon: '🚨', label: 'Emergency', value: stats.emergency, change: 'Active now', down: true },
      { icon: '✅', label: 'Fulfilled', value: Math.floor(stats.total * 0.68), change: '68% success rate' },
      { icon: '📍', label: 'Locations', value: stats.locations.length, change: 'Cities covered' },
      { icon: '💉', label: 'Top Group', value: stats.topBloodGroup, change: 'Most requested' },
      { icon: '📅', label: 'This Month', value: Math.floor(stats.total * 0.3), change: 'New requests' },
    ];

    el.innerHTML = items.map(s => `
      <div class="stat-card fade-in">
        <div class="stat-icon">${s.icon}</div>
        <div class="stat-value">${animateNumber(s.value)}</div>
        <div class="stat-label">${s.label}</div>
        <div class="stat-change ${s.down ? 'down' : ''}">${s.change}</div>
      </div>
    `).join('');

    // Trigger animation
    requestAnimationFrame(() => {
      el.querySelectorAll('.stat-card').forEach((c, i) => {
        setTimeout(() => c.classList.add('visible'), i * 80);
      });
    });
  }

  /* ── Render blood group bar chart ───────────────────── */
  function renderBloodGroupChart(bloodGroups, containerId) {
    const el = document.getElementById(containerId);
    if (!el || !bloodGroups.length) return;

    const max = bloodGroups[0][1];
    el.innerHTML = `
      <div class="chart-card">
        <h4>🩸 Blood Group Demand</h4>
        <div class="chart-bar-wrap">
          ${bloodGroups.map(([group, count]) => `
            <div class="chart-bar-item">
              <span class="chart-bar-label">${group}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill" style="width:${(count/max*100).toFixed(1)}%"></div>
              </div>
              <span class="chart-bar-val">${count}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  /* ── Render location chart ──────────────────────────── */
  function renderLocationChart(locations, containerId) {
    const el = document.getElementById(containerId);
    if (!el || !locations.length) return;

    const max = locations[0][1];
    el.innerHTML = `
      <div class="chart-card">
        <h4>📍 Top Locations</h4>
        <div class="chart-bar-wrap">
          ${locations.map(([loc, count]) => `
            <div class="chart-bar-item">
              <span class="chart-bar-label" style="width:80px;font-size:0.72rem">${loc.slice(0,10)}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill" style="width:${(count/max*100).toFixed(1)}%"></div>
              </div>
              <span class="chart-bar-val">${count}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  /* ── Animate counter ────────────────────────────────── */
  function animateNumber(val) {
    if (typeof val === 'string') return val;
    return val;
  }

  /* ── Animate all .stat-value numbers ───────────────── */
  function animateCounters() {
    document.querySelectorAll('.stat-value').forEach(el => {
      const target = parseInt(el.textContent.replace(/\D/g, ''));
      if (isNaN(target)) return;
      let current = 0;
      const step = Math.ceil(target / 40);
      const timer = setInterval(() => {
        current = Math.min(current + step, target);
        el.textContent = current.toLocaleString();
        if (current >= target) clearInterval(timer);
      }, 40);
    });
  }

  return { renderStats, renderBloodGroupChart, renderLocationChart, animateCounters };
})();

window.BloodDashboard = Dashboard;
