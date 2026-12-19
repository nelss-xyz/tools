(() => {
  'use strict';

  const COURSES = window.IGP_COURSES || [];

  // Grade point tables (Singapore GCE A-Level)
  const H2_PTS = { A: 20, B: 17.5, C: 15, D: 12.5, E: 10, S: 5, U: 0 };
  const H1_PTS = { A: 10, B: 8.75, C: 7.5, D: 6.25, E: 5, S: 2.5, U: 0 };
  const GP_BASELINE = 7.5;    // GP = C (7.5)
  const GP_PW_BASELINE = 15;  // GP = C (7.5) + PW = C (7.5)

  // Scale bounds for the horizontal visual spread bar
  const RP70_MIN = 45;
  const RP70_MAX = 70;
  const RP90_MIN = 60;
  const RP90_MAX = 90;
  const GPA_MIN = 3.10;
  const GPA_MAX = 4.00;

  function gradeProfileToRP90(profile) {
    if (!profile || !profile.includes('/')) return null;
    const [h2Str, h1Str] = profile.split('/');
    let sum = GP_PW_BASELINE;
    for (const ch of h2Str) sum += H2_PTS[ch] ?? 0;
    sum += H1_PTS[h1Str[0]] ?? 0;
    return sum;
  }

  function gradeProfileToRP70(profile) {
    if (!profile || !profile.includes('/')) return null;
    const [h2Str, h1Str] = profile.split('/');
    let h2Sum = 0;
    for (const ch of h2Str) h2Sum += H2_PTS[ch] ?? 0;
    const h1Pts = H1_PTS[h1Str[0]] ?? 0;
    const base70 = h2Sum + GP_BASELINE; // 3 H2 + assumed GP = C (7.5)
    const rebased70 = ((base70 + h1Pts) / 80) * 70;
    return Math.max(base70, rebased70);
  }

  function sortH2Grades(h2Grades) {
    const order = ['A', 'B', 'C', 'D', 'E', 'S', 'U'];
    return [...h2Grades].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join('');
  }

  // Enrich course objects with precomputed RP values (both 70-RP and legacy 90-RP)
  const ENRICHED = COURSES.map((c) => ({
    ...c,
    rp10: gradeProfileToRP90(c.aLevel10),
    rp90: gradeProfileToRP90(c.aLevel90),
    rp70_10: gradeProfileToRP70(c.aLevel10),
    rp70_90: gradeProfileToRP70(c.aLevel90),
  }));

  const STORAGE_KEY_COMPARE = 'sg-uni-guide:compareIds';

  function loadSavedCompareIds() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_COMPARE);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const validIds = new Set(ENRICHED.map((c) => c.id));
      return [...new Set(parsed.filter((id) => typeof id === 'string' && validIds.has(id)))];
    } catch {
      return [];
    }
  }

  function saveCompareIds() {
    try {
      window.localStorage.setItem(STORAGE_KEY_COMPARE, JSON.stringify(state.compareIds));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  // Application state
  const state = {
    activeSection: 'igp', // 'igp' | 'explainers'
    mode: 'alevel',       // 'alevel' | 'poly'
    alevelScale: '70',    // '70' | '90'
    h2: ['A', 'A', 'A'],
    h1: 'A',
    gp: 'A',
    polyGpa: 4.00,
    showPin: true,

    // IGP section filters
    igpUni: 'ALL',
    igpDiscipline: 'ALL',
    igpSearch: '',
    igpSort: 'alevel-desc',
    igpElig: 'all', // 'all' | 'strong' | 'reach' | 'stretch'

    // Explainers section filters
    expUni: 'ALL',
    expDiscipline: 'ALL',
    expSearch: '',

    // Comparison selection (persisted in localStorage)
    compareIds: loadSavedCompareIds(),
  };

  // DOM references
  const dom = {
    switcherBtns: document.querySelectorAll('.switcher-btn'),
    sectionIgp: document.getElementById('section-igp'),
    sectionExplainers: document.getElementById('section-explainers'),

    modeBtns: document.querySelectorAll('.mode-btn'),
    scaleBtns: document.querySelectorAll('.scale-btn'),
    alevelScaleNote: document.getElementById('alevel-scale-note'),
    alevelControls: document.getElementById('alevel-controls'),
    polyControls: document.getElementById('poly-controls'),
    gradeH21: document.getElementById('grade-h2-1'),
    gradeH22: document.getElementById('grade-h2-2'),
    gradeH23: document.getElementById('grade-h2-3'),
    gradeH11: document.getElementById('grade-h1-1'),
    gradeGp: document.getElementById('grade-gp'),
    alevelProfileLabel: document.getElementById('alevel-profile-label'),
    alevelProfileText: document.getElementById('alevel-profile-text'),
    readoutRp70: document.getElementById('readout-rp70'),
    alevelRp70Label: document.getElementById('alevel-rp70-label'),
    alevelRp70Text: document.getElementById('alevel-rp70-text'),
    readoutRp90: document.getElementById('readout-rp90'),
    alevelRp90Label: document.getElementById('alevel-rp90-label'),
    alevelRp90Text: document.getElementById('alevel-rp90-text'),

    polyGpaInput: document.getElementById('poly-gpa-input'),
    polyGpaSlider: document.getElementById('poly-gpa-slider'),
    polyGpaText: document.getElementById('poly-gpa-text'),
    polyPublishedCount: document.getElementById('poly-published-count'),

    eligBtns: document.querySelectorAll('.elig-btn'),
    eligBtnNa: document.getElementById('elig-btn-na'),
    countEligAll: document.getElementById('count-elig-all'),
    countEligStrong: document.getElementById('count-elig-strong'),
    countEligReach: document.getElementById('count-elig-reach'),
    countEligStretch: document.getElementById('count-elig-stretch'),
    countEligHolistic: document.getElementById('count-elig-holistic'),
    countEligNa: document.getElementById('count-elig-na'),
    toggleUserPin: document.getElementById('toggle-user-pin'),

    igpUniTabs: document.querySelectorAll('.uni-tab'),
    igpDiscipline: document.getElementById('igp-discipline'),
    igpSort: document.getElementById('igp-sort'),
    igpSearch: document.getElementById('igp-search'),
    igpResultsCount: document.getElementById('igp-results-count'),
    colSpreadHeader: document.getElementById('col-spread-header'),
    colSecondaryHeader: document.getElementById('col-secondary-header'),
    igpTbody: document.getElementById('igp-tbody'),
    igpEmpty: document.getElementById('igp-empty'),
    igpResetBtn: document.getElementById('igp-reset-btn'),

    expUniTabs: document.querySelectorAll('.exp-uni-tab'),
    expDiscipline: document.getElementById('exp-discipline'),
    expSearch: document.getElementById('exp-search'),
    expResultsCount: document.getElementById('exp-results-count'),
    explainersList: document.getElementById('explainers-list'),
    expEmpty: document.getElementById('exp-empty'),
    expResetBtn: document.getElementById('exp-reset-btn'),

    compareTray: document.getElementById('compare-tray'),
    compareTrayList: document.getElementById('compare-tray-list'),
    clearCompareBtn: document.getElementById('clear-compare-btn'),
    openCompareBtn: document.getElementById('open-compare-btn'),
    compareDialog: document.getElementById('compare-dialog'),
    compareDialogBody: document.getElementById('compare-dialog-body'),
    closeCompareBtn: document.getElementById('close-compare-btn'),
  };

  function getUserScores() {
    const h2Sorted = sortH2Grades(state.h2);
    const h2Sum = state.h2.reduce((acc, g) => acc + (H2_PTS[g] ?? 0), 0);
    const h1Pts = H1_PTS[state.h1] ?? 0;
    const gpPts = H1_PTS[state.gp] ?? 0;
    const pwPts = H1_PTS.A; // Assume PW = Pass / A (10 pts on 90-RP scale)

    // 90-RP UAS: 3 H2 + H1 content + GP + PW (assumed A = 10)
    const rp90 = h2Sum + h1Pts + gpPts + pwPts;

    // 70-RP UAS (PW = Pass): 3 H2 + GP, optionally rebasing H1 content if it improves the score
    const base70 = h2Sum + gpPts;
    const rebased70 = ((base70 + h1Pts) / 80) * 70;
    const h1Helps70 = rebased70 > base70 + 1e-9;
    const rp70 = Math.max(base70, rebased70);

    const profile70 = h1Helps70
      ? `${h2Sorted} / ${state.gp} (+H1 ${state.h1})`
      : `${h2Sorted} / ${state.gp}`;
    const profile90 = `${h2Sorted}/${state.h1} · GP ${state.gp}`;
    const equivRp90 = state.alevelScale === '70' ? (rp70 / 70) * 90 : rp90;

    return { profile70, profile90, rp90, rp70, equivRp90, h1Helps70, gpa: state.polyGpa };
  }

  function isHolistic(course) {
    return Boolean(course.igpType && course.igpType !== 'percentile');
  }

  function getMatchBand(course) {
    if (isHolistic(course)) return 'holistic';
    const { rp70, rp90, gpa } = getUserScores();
    if (state.mode === 'alevel') {
      if (state.alevelScale === '70') {
        if (rp70 >= course.rp70_10 - 1e-9) return 'strong';
        if (rp70 >= course.rp70_10 - 2.5 - 1e-9) return 'reach';
        return 'stretch';
      }
      if (rp90 >= course.rp10 - 1e-9) return 'strong';
      if (rp90 >= course.rp10 - 3.75 - 1e-9) return 'reach';
      return 'stretch';
    } else {
      if (course.poly10 === null) return 'na';
      if (gpa >= course.poly10 - 1e-9) return 'strong';
      if (gpa >= course.poly10 - 0.10 - 1e-9) return 'reach';
      return 'stretch';
    }
  }

  function statusLabel(band) {
    if (band === 'strong') return 'Meets 10th %ile';
    if (band === 'reach') return 'Within reach';
    if (band === 'stretch') return 'Above score';
    return 'Not published';
  }

  function clampPct(val, min, max) {
    return Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Populate discipline dropdowns and dynamic dataset counts
  function initDisciplines() {
    const disciplines = [...new Set(ENRICHED.map((c) => c.discipline))].sort();
    for (const d of disciplines) {
      const opt1 = document.createElement('option');
      opt1.value = d;
      opt1.textContent = d;
      dom.igpDiscipline.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = d;
      opt2.textContent = d;
      dom.expDiscipline.appendChild(opt2);
    }

    const polyCount = ENRICHED.filter((c) => c.poly10 !== null).length;
    dom.polyPublishedCount.textContent = `${polyCount} of ${ENRICHED.length} courses`;

    // Sync switcher & university tab counts dynamically from data
    document.querySelectorAll('.switcher-count').forEach((el) => {
      el.textContent = ENRICHED.length;
    });
    const uniCounts = ENRICHED.reduce((acc, c) => {
      acc[c.uni] = (acc[c.uni] || 0) + 1;
      return acc;
    }, {});
    const updateUniTabLabels = (tabs) => {
      tabs.forEach((btn) => {
        const u = btn.dataset.uni;
        if (u === 'ALL') btn.textContent = `All (${ENRICHED.length})`;
        else btn.textContent = `${u} (${uniCounts[u] || 0})`;
      });
    };
    updateUniTabLabels(dom.igpUniTabs);
    updateUniTabLabels(dom.expUniTabs);
  }

  function updateReadoutAndCounts() {
    const { profile70, profile90, rp90, rp70, gpa } = getUserScores();
    const is70 = state.alevelScale === '70';

    if (dom.alevelProfileLabel) {
      dom.alevelProfileLabel.textContent = is70 ? 'Core (3H2 / GP)' : 'Profile (3H2/H1 · GP)';
    }
    dom.alevelProfileText.textContent = is70 ? profile70 : profile90;
    dom.alevelRp70Text.textContent = `${rp70.toFixed(2)} / 70`;
    dom.alevelRp90Text.textContent = `${rp90.toFixed(2)} / 90`;
    dom.polyGpaText.textContent = `${gpa.toFixed(2)} / 4.00`;

    if (dom.alevelRp70Label) {
      dom.alevelRp70Label.textContent = is70 ? '70-RP (active)' : '70-RP (PW = Pass)';
    }
    if (dom.alevelRp90Label) {
      dom.alevelRp90Label.textContent = is70 ? '90-RP (PW = A)' : '90-RP (active, PW = A)';
    }
    if (dom.readoutRp70 && dom.readoutRp90) {
      dom.readoutRp70.classList.toggle('is-primary-readout', is70);
      dom.readoutRp70.classList.toggle('is-secondary-readout', !is70);
      dom.readoutRp90.classList.toggle('is-primary-readout', !is70);
      dom.readoutRp90.classList.toggle('is-secondary-readout', is70);
    }
    if (dom.alevelScaleNote) {
      dom.alevelScaleNote.textContent = is70
        ? 'Matching on 70-RP (3 H2 + GP; H1 content only counts if it raises your score, PW = Pass). AY2025/26 IGPs benchmarked at 3 H2 + GP = C.'
        : 'Matching on legacy 90-RP (3 H2 + H1 content + GP + PW = A). Published AY2025/26 IGPs assume GP = C and PW = C.';
    }

    let strong = 0;
    let reach = 0;
    let stretch = 0;
    let holistic = 0;
    let na = 0;
    for (const c of ENRICHED) {
      const b = getMatchBand(c);
      if (b === 'strong') strong++;
      else if (b === 'reach') reach++;
      else if (b === 'stretch') stretch++;
      else if (b === 'holistic') holistic++;
      else if (b === 'na') na++;
    }

    dom.countEligAll.textContent = ENRICHED.length;
    dom.countEligStrong.textContent = strong;
    dom.countEligReach.textContent = reach;
    dom.countEligStretch.textContent = stretch;
    if (dom.countEligHolistic) dom.countEligHolistic.textContent = holistic;
    if (dom.countEligNa) dom.countEligNa.textContent = na;
    if (dom.eligBtnNa) dom.eligBtnNa.hidden = state.mode !== 'poly' || na === 0;
  }

  function getFilteredIgpCourses() {
    const q = state.igpSearch.trim().toLowerCase();
    const list = ENRICHED.filter((c) => {
      if (state.igpUni !== 'ALL' && c.uni !== state.igpUni) return false;
      if (state.igpDiscipline !== 'ALL' && c.discipline !== state.igpDiscipline) return false;
      if (state.igpElig !== 'all') {
        const band = getMatchBand(c);
        if (band !== state.igpElig) return false;
      }
      if (q) {
        const subStr = (c.subMajors || []).join(' ');
        const hay = [c.name, c.degree, c.faculty, c.discipline, c.uni, c.note, subStr]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (state.igpSort) {
        case 'alevel-desc': {
          if (state.alevelScale === '70') {
            const ar70 = a.rp70_10 ?? -1;
            const br70 = b.rp70_10 ?? -1;
            return (
              (br70 - ar70) ||
              ((b.rp10 ?? -1) - (a.rp10 ?? -1)) ||
              ((b.rp70_90 ?? -1) - (a.rp70_90 ?? -1)) ||
              a.name.localeCompare(b.name)
            );
          }
          const ar = a.rp10 ?? -1;
          const br = b.rp10 ?? -1;
          return (br - ar) || ((b.rp90 ?? -1) - (a.rp90 ?? -1)) || a.name.localeCompare(b.name);
        }
        case 'alevel-asc': {
          if (state.alevelScale === '70') {
            const ar70 = a.rp70_10 ?? 999;
            const br70 = b.rp70_10 ?? 999;
            return (
              (ar70 - br70) ||
              ((a.rp10 ?? 999) - (b.rp10 ?? 999)) ||
              ((a.rp70_90 ?? 999) - (b.rp70_90 ?? 999)) ||
              a.name.localeCompare(b.name)
            );
          }
          const ar = a.rp10 ?? 999;
          const br = b.rp10 ?? 999;
          return (ar - br) || ((a.rp90 ?? 999) - (b.rp90 ?? 999)) || a.name.localeCompare(b.name);
        }
        case 'poly-desc': {
          const ap = a.poly10 ?? -1;
          const bp = b.poly10 ?? -1;
          return (bp - ap) || ((b.poly90 ?? -1) - (a.poly90 ?? -1)) || a.name.localeCompare(b.name);
        }
        case 'poly-asc': {
          const ap = a.poly10 ?? 99;
          const bp = b.poly10 ?? 99;
          return (ap - bp) || ((a.poly90 ?? 99) - (b.poly90 ?? 99)) || a.name.localeCompare(b.name);
        }
        case 'places-desc':
          return ((b.places ?? -1) - (a.places ?? -1)) || a.name.localeCompare(b.name);
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name) || a.uni.localeCompare(b.uni);
      }
    });

    return list;
  }

  function renderIgpTable() {
    updateReadoutAndCounts();
    const rows = getFilteredIgpCourses();
    const { rp70, rp90, equivRp90, gpa } = getUserScores();
    const is70 = state.alevelScale === '70';

    if (state.mode === 'alevel') {
      dom.colSpreadHeader.textContent = 'A-Level spread (10th to 90th)';
      dom.colSecondaryHeader.textContent = 'Poly GPA';
    } else {
      dom.colSpreadHeader.textContent = 'Poly GPA spread (10th to 90th)';
      dom.colSecondaryHeader.textContent = 'A-Level';
    }

    dom.igpResultsCount.textContent = `Showing ${rows.length} of ${ENRICHED.length} courses`;

    if (rows.length === 0) {
      dom.igpTbody.innerHTML = '';
      dom.igpEmpty.hidden = false;
      return;
    }

    dom.igpEmpty.hidden = true;

    const html = rows
      .map((c) => {
        const band = getMatchBand(c);
        const isChecked = state.compareIds.includes(c.id);
        const star = c.interview ? '*' : '';
        const q = state.igpSearch.trim().toLowerCase();
        let matchedSubHtml = '';
        if (q && Array.isArray(c.subMajors)) {
          const matchedSubs = c.subMajors.filter((m) => m.toLowerCase().includes(q));
          if (matchedSubs.length > 0 && !c.name.toLowerCase().includes(q)) {
            matchedSubHtml = `<span class="course-submatch">Includes: ${escapeHtml(matchedSubs.slice(0, 3).join(', '))}</span>`;
          }
        }

        let spreadHtml = '';
        let secondaryHtml = '';

        if (isHolistic(c)) {
          if (c.igpType === 'suss-band' && c.sussBands) {
            const b = c.sussBands;
            if (state.mode === 'alevel') {
              const inHigh = equivRp90 >= 60;
              const bandLabel = is70
                ? (inHigh ? 'UAS 60+ equiv.' : 'UAS <60 equiv.')
                : (inHigh ? 'UAS 60+' : 'UAS <60');
              const shortPct = inHigh ? b.uasHighShort : b.uasLowShort;
              const offerPct = inHigh ? b.uasHighOffer : b.uasLowOffer;
              const offerLine = `1st-choice post-assessment offer rate: ${escapeHtml(offerPct)}`;
              spreadHtml = `
                <div class="holistic-cell">
                  <span class="holistic-primary">Your band (${bandLabel}): ${escapeHtml(shortPct)} shortlisted</span>
                  <span class="holistic-sub">${offerLine}</span>
                </div>
              `;
              secondaryHtml = `<span class="secondary-metric is-na">Poly 3.00+: ${escapeHtml(b.polyHighShort)} short.</span>`;
            } else {
              const inHigh = gpa >= 3.0 - 1e-9;
              const bandLabel = inHigh ? 'Poly 3.00+' : 'Poly <3.00';
              const shortPct = inHigh ? b.polyHighShort : b.polyLowShort;
              const offerPct = inHigh ? b.polyHighOffer : b.polyLowOffer;
              const offerLine = `1st-choice post-assessment offer rate: ${escapeHtml(offerPct)}`;
              spreadHtml = `
                <div class="holistic-cell">
                  <span class="holistic-primary">Your band (${bandLabel}): ${escapeHtml(shortPct)} shortlisted</span>
                  <span class="holistic-sub">${offerLine}</span>
                </div>
              `;
              secondaryHtml = `<span class="secondary-metric is-na">UAS 60+: ${escapeHtml(b.uasHighShort)} short.</span>`;
            }
          } else if (c.igpType === 'sit-band' && c.sitBands) {
            const sb = c.sitBands;
            if (state.mode === 'alevel') {
              let bandLabel = '≤70';
              let pct = sb.uasLow;
              if (equivRp90 > 80) {
                bandLabel = '80.01–90';
                pct = sb.uasHigh;
              } else if (equivRp90 > 70) {
                bandLabel = '70.01–80';
                pct = sb.uasMid;
              }
              const bandPrefix = is70 ? 'Your 90-RP equiv. band' : 'Your 90-RP band';
              spreadHtml = `
                <div class="holistic-cell">
                  <span class="holistic-primary">${bandPrefix} (${bandLabel}): ${escapeHtml(pct)} offered</span>
                  <span class="holistic-sub">1st-choice cluster A-Level IGP (interview required)</span>
                </div>
              `;
              secondaryHtml = `<span class="secondary-metric is-na">Per-prog. (3.2 / 3.6)</span>`;
            } else {
              const polyBand = gpa >= 3.6 - 1e-9 ? '3.60–4.00' : gpa >= 3.2 - 1e-9 ? '3.20–3.59' : '<3.20';
              spreadHtml = `
                <div class="holistic-cell">
                  <span class="holistic-primary">Your Poly band (${polyBand}): Per-programme IGP</span>
                  <span class="holistic-sub">1st-choice offer % varies by degree on SIT’s IGP (interview required)</span>
                </div>
              `;
              secondaryHtml = `<span class="secondary-metric is-na">Cluster UAS (70–80: ${escapeHtml(sb.uasMid)})</span>`;
            }
          } else {
            spreadHtml = `
              <div class="holistic-cell">
                <span class="holistic-primary">${escapeHtml(c.holisticSummary || 'Holistic admissions')}</span>
                <span class="holistic-sub">${escapeHtml(c.holisticDetail || '')}</span>
              </div>
            `;
            secondaryHtml = `<span class="secondary-metric is-na">${c.igpType === 'portfolio' ? 'Portfolio / audition' : 'Holistic'}</span>`;
          }
        } else if (state.mode === 'alevel') {
          const rawLeft = is70
            ? clampPct(c.rp70_10, RP70_MIN, RP70_MAX)
            : clampPct(c.rp10, RP90_MIN, RP90_MAX);
          const rightPct = is70
            ? clampPct(c.rp70_90, RP70_MIN, RP70_MAX)
            : clampPct(c.rp90, RP90_MIN, RP90_MAX);
          const widthPct = Math.max(2.5, rightPct - rawLeft);
          const leftPct = Math.min(100 - widthPct, rawLeft);
          const pinPct = is70
            ? clampPct(rp70, RP70_MIN, RP70_MAX)
            : clampPct(rp90, RP90_MIN, RP90_MAX);
          const labelStr = c.aLevel10 === c.aLevel90 ? `${c.aLevel10}` : `${c.aLevel10} to ${c.aLevel90}`;

          spreadHtml = `
            <div class="spread-labels">
              <span class="spread-primary">${escapeHtml(labelStr)}</span>
              <span class="spread-status status-${band}">${statusLabel(band)}</span>
            </div>
            <div class="spread-track" aria-hidden="true">
              <div class="spread-range band-${band}" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
              ${state.showPin ? `<div class="user-score-pin" style="left:${pinPct.toFixed(1)}%"></div>` : ''}
            </div>
          `;

          secondaryHtml = c.poly10 !== null && c.poly90 !== null
            ? `<span class="secondary-metric">${c.poly10.toFixed(2)} – ${c.poly90.toFixed(2)}</span>`
            : `<span class="secondary-metric is-na" title="Sample too small">#</span>`;
        } else {
          if (c.poly10 !== null && c.poly90 !== null) {
            const rawLeft = clampPct(c.poly10, GPA_MIN, GPA_MAX);
            const rightPct = clampPct(c.poly90, GPA_MIN, GPA_MAX);
            const widthPct = Math.max(2.5, rightPct - rawLeft);
            const leftPct = Math.min(100 - widthPct, rawLeft);
            const pinPct = clampPct(gpa, GPA_MIN, GPA_MAX);

            spreadHtml = `
              <div class="spread-labels">
                <span class="spread-primary">${c.poly10.toFixed(2)} to ${c.poly90.toFixed(2)}</span>
                <span class="spread-status status-${band}">${statusLabel(band)}</span>
              </div>
              <div class="spread-track" aria-hidden="true">
                <div class="spread-range band-${band}" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
                ${state.showPin ? `<div class="user-score-pin" style="left:${pinPct.toFixed(1)}%"></div>` : ''}
              </div>
            `;
          } else {
            spreadHtml = `
              <div class="spread-labels">
                <span class="secondary-metric is-na">Sample too small (#)</span>
              </div>
            `;
          }

          secondaryHtml = `<span class="secondary-metric">${escapeHtml(c.aLevel10)}</span>`;
        }

        const placesDisplay = c.places !== null ? c.places.toLocaleString() : '—';

        return `
          <tr>
            <td class="col-compare">
              <input
                type="checkbox"
                class="compare-checkbox"
                data-compare-id="${c.id}"
                aria-label="Compare ${escapeHtml(c.uni)} ${escapeHtml(c.name)}"
                ${isChecked ? 'checked' : ''}
              >
            </td>
            <td>
              <button type="button" class="course-title-btn" data-jump-explainer="${c.id}">
                ${escapeHtml(c.name)}${star}
              </button>
              <span class="course-faculty">${escapeHtml(c.faculty)}</span>
              ${matchedSubHtml}
            </td>
            <td><span class="uni-badge uni-${c.uni}">${c.uni}</span></td>
            <td class="spread-cell">${spreadHtml}</td>
            <td>${secondaryHtml}</td>
            <td class="places-cell">${placesDisplay}</td>
            <td>
              <button type="button" class="row-explainer-btn" data-jump-explainer="${c.id}">
                Explainer
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    dom.igpTbody.innerHTML = html;
  }

  function renderExplainers(highlightId = null) {
    const q = state.expSearch.trim().toLowerCase();
    const list = ENRICHED.filter((c) => {
      if (state.expUni !== 'ALL' && c.uni !== state.expUni) return false;
      if (state.expDiscipline !== 'ALL' && c.discipline !== state.expDiscipline) return false;
      if (q) {
        const subStr = (c.subMajors || []).join(' ');
        const hay = [c.name, c.degree, c.faculty, c.discipline, c.uni, c.summary, c.careers, c.note, subStr]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    dom.expResultsCount.textContent = `Showing ${list.length} of ${ENRICHED.length} course explainers`;

    if (list.length === 0) {
      dom.explainersList.innerHTML = '';
      dom.expEmpty.hidden = false;
      return;
    }

    dom.expEmpty.hidden = true;

    // Group by University + Faculty
    const groups = new Map();
    for (const c of list) {
      const key = `${c.uni}::${c.faculty}`;
      if (!groups.has(key)) {
        groups.set(key, { uni: c.uni, faculty: c.faculty, items: [] });
      }
      groups.get(key).items.push(c);
    }

    const html = Array.from(groups.values())
      .map((grp) => {
        const itemsHtml = grp.items
          .map((c) => {
            const isHol = isHolistic(c);
            const polyStr = c.poly10 !== null && c.poly90 !== null
              ? `${c.poly10.toFixed(2)} – ${c.poly90.toFixed(2)}`
              : 'Sample too small (#)';
            const isCompared = state.compareIds.includes(c.id);
            const hl = highlightId === c.id ? 'is-highlighted' : '';
            let igpStripHtml = '';
            if (c.igpType === 'suss-band' && c.sussBands) {
              const b = c.sussBands;
              igpStripHtml = `<div class="exp-igp-strip">
                  <div class="exp-igp-stat">
                    <span>UAS 60+ (1st-choice)</span>
                    <strong>${escapeHtml(b.uasHighShort)} short. / ${escapeHtml(b.uasHighOffer)} off.</strong>
                  </div>
                  <div class="exp-igp-stat">
                    <span>Poly 3.00+ (1st-choice)</span>
                    <strong>${escapeHtml(b.polyHighShort)} short. / ${escapeHtml(b.polyHighOffer)} off.</strong>
                  </div>
                </div>`;
            } else if (c.igpType === 'sit-band' && c.sitBands) {
              const sb = c.sitBands;
              igpStripHtml = `<div class="exp-igp-strip">
                  <div class="exp-igp-stat">
                    <span>Cluster UAS (70–80 / 80–90)</span>
                    <strong>${escapeHtml(sb.uasMid)} / ${escapeHtml(sb.uasHigh)} offered</strong>
                  </div>
                  <div class="exp-igp-stat">
                    <span>Poly GPA</span>
                    <strong>Per-programme (3.2 / 3.6)</strong>
                  </div>
                </div>`;
            } else if (isHol) {
              igpStripHtml = `<div class="exp-igp-strip" style="grid-template-columns:1fr">
                  <div class="exp-igp-stat">
                    <span>Admissions profile</span>
                    <strong>${escapeHtml(c.holisticSummary || 'Holistic / aptitude-based')}</strong>
                  </div>
                </div>`;
            } else {
              igpStripHtml = `<div class="exp-igp-strip">
                  <div class="exp-igp-stat">
                    <span>A-Level 10th</span>
                    <strong>${escapeHtml(c.aLevel10)}</strong>
                  </div>
                  <div class="exp-igp-stat">
                    <span>Poly GPA</span>
                    <strong>${polyStr}</strong>
                  </div>
                </div>`;
            }
            return `
              <article class="explainer-item ${hl}" id="exp-${c.id}">
                <div class="exp-meta-col">
                  <h4>${escapeHtml(c.name)}${c.interview ? '*' : ''}</h4>
                  <p class="exp-degree">${escapeHtml(c.degree)}, ${escapeHtml(c.duration)}</p>
                  ${igpStripHtml}
                  <div class="exp-actions">
                    <button type="button" class="row-explainer-btn" data-jump-igp="${c.id}">
                      View in IGP table
                    </button>
                    <button type="button" class="row-explainer-btn" data-toggle-compare="${c.id}">
                      ${isCompared ? 'In compare' : 'Add to compare'}
                    </button>
                  </div>
                </div>
                <div class="exp-body-col">
                  <p class="exp-summary">${escapeHtml(c.summary)}</p>
                  ${
                    Array.isArray(c.subMajors) && c.subMajors.length > 0
                      ? `<div class="exp-submajors">
                          <span class="exp-submajors-label">Included majors / tracks</span>
                          <div class="exp-submajors-list">
                            ${c.subMajors.map((m) => `<span class="submajor-tag">${escapeHtml(m)}</span>`).join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  <p class="exp-detail-line"><strong>Typical careers:</strong> ${escapeHtml(c.careers)}</p>
                  ${
                    c.places !== null
                      ? `<p class="exp-detail-line"><strong>Intake (AY2025/2026):</strong> ${c.places.toLocaleString()} places</p>`
                      : `<p class="exp-detail-line"><strong>Grade profile note:</strong> ${escapeHtml(c.holisticDetail || 'Holistic / portfolio assessment')}</p>`
                  }
                  ${c.note ? `<span class="exp-note-tag">${escapeHtml(c.note)}</span>` : ''}
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <div class="explainer-group">
            <div class="explainer-group-header">
              <h3 class="explainer-group-title">
                <span class="uni-badge uni-${grp.uni}">${grp.uni}</span>
                ${escapeHtml(grp.faculty)}
              </h3>
              <span class="explainer-group-count">${grp.items.length} ${grp.items.length === 1 ? 'programme' : 'programmes'}</span>
            </div>
            ${itemsHtml}
          </div>
        `;
      })
      .join('');

    dom.explainersList.innerHTML = html;
  }

  function renderCompareTray() {
    dom.compareTray.hidden = false;
    const selected = state.compareIds
      .map((id) => ENRICHED.find((c) => c.id === id))
      .filter(Boolean);

    dom.clearCompareBtn.hidden = false;
    dom.clearCompareBtn.disabled = selected.length === 0;

    if (selected.length === 0) {
      dom.compareTrayList.innerHTML = `<span class="tray-empty-hint">Select 2+ courses to compare side by side</span>`;
      dom.openCompareBtn.disabled = true;
      dom.openCompareBtn.textContent = 'Compare';
      return;
    }

    dom.compareTrayList.innerHTML = selected
      .map(
        (c) => `
          <span class="tray-chip">
            ${escapeHtml(c.uni)} ${escapeHtml(c.name)}
            <button type="button" data-remove-compare="${c.id}" aria-label="Remove ${escapeHtml(c.uni)} ${escapeHtml(c.name)}">×</button>
          </span>
        `
      )
      .join('');

    dom.openCompareBtn.disabled = selected.length < 2;
    dom.openCompareBtn.textContent =
      selected.length < 2 ? 'Compare (1/2)' : `Compare (${selected.length})`;
  }

  function syncCompareControls() {
    const selectedSet = new Set(state.compareIds);
    dom.igpTbody.querySelectorAll('.compare-checkbox').forEach((cb) => {
      cb.checked = selectedSet.has(cb.dataset.compareId);
    });
    dom.explainersList.querySelectorAll('[data-toggle-compare]').forEach((btn) => {
      btn.textContent = selectedSet.has(btn.dataset.toggleCompare) ? 'In compare' : 'Add to compare';
    });
  }

  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      state.compareIds.push(id);
    }
    saveCompareIds();
    renderCompareTray();
    syncCompareControls();
  }

  function openCompareDialog() {
    const selected = state.compareIds
      .map((id) => ENRICHED.find((c) => c.id === id))
      .filter(Boolean);
    if (selected.length < 2) return;

    const renderCompareALevel = (c) => {
      if (c.igpType === 'suss-band' && c.sussBands) {
        const b = c.sussBands;
        return `UAS 60+ (1st-choice): <strong>${escapeHtml(b.uasHighShort)}</strong> shortlisted, <strong>${escapeHtml(b.uasHighOffer)}</strong> offered`;
      }
      if (c.igpType === 'sit-band' && c.sitBands) {
        const sb = c.sitBands;
        return `Cluster UAS (1st-choice offered): ≤70 (${escapeHtml(sb.uasLow)}), 70–80 (${escapeHtml(sb.uasMid)}), 80–90 (${escapeHtml(sb.uasHigh)})`;
      }
      if (isHolistic(c)) return escapeHtml(c.holisticSummary || 'Holistic');
      return `<strong>${escapeHtml(c.aLevel10)}</strong> to ${escapeHtml(c.aLevel90)}`;
    };

    const renderComparePoly = (c) => {
      if (c.igpType === 'suss-band' && c.sussBands) {
        const b = c.sussBands;
        return `Poly 3.00+ (1st-choice): <strong>${escapeHtml(b.polyHighShort)}</strong> shortlisted, <strong>${escapeHtml(b.polyHighOffer)}</strong> offered`;
      }
      if (c.igpType === 'sit-band') {
        return 'Per-programme banded IGP (&lt;3.20, 3.20–3.59, 3.60–4.00) — see SIT official IGP';
      }
      if (c.poly10 !== null && c.poly90 !== null) {
        return `<strong>${c.poly10.toFixed(2)}</strong> to ${c.poly90.toFixed(2)}`;
      }
      if (isHolistic(c)) return escapeHtml(c.holisticDetail || 'Holistic / portfolio assessment');
      return 'Sample too small (#)';
    };

    const rows = [
      { label: 'University', render: (c) => `<span class="uni-badge uni-${c.uni}">${c.uni}</span>` },
      { label: 'Faculty', render: (c) => escapeHtml(c.faculty) },
      { label: 'Degree & duration', render: (c) => `${escapeHtml(c.degree)}, ${escapeHtml(c.duration)}` },
      { label: 'A-Level / IGP', render: renderCompareALevel },
      { label: 'Poly GPA', render: renderComparePoly },
      { label: 'Cohort places', render: (c) => (c.places !== null ? c.places.toLocaleString() : '—') },
      { label: 'Admissions', render: (c) => (c.note ? escapeHtml(c.note) : c.interview ? 'Interview or assessment required.' : 'Direct academic / ABA admission.') },
      { label: 'What you study', render: (c) => escapeHtml(c.summary) },
      { label: 'Typical careers', render: (c) => escapeHtml(c.careers) },
    ];

    const headerCells = selected.map((c) => `<th scope="col">${escapeHtml(c.name)}</th>`).join('');
    const bodyRows = rows
      .map(
        (r) => `
          <tr>
            <th scope="row">${r.label}</th>
            ${selected.map((c) => `<td>${r.render(c)}</td>`).join('')}
          </tr>
        `
      )
      .join('');

    dom.compareDialogBody.innerHTML = `
      <table class="compare-grid-table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            ${headerCells}
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;

    dom.compareDialog.showModal();
  }

  function switchSection(sectionName, highlightId = null) {
    state.activeSection = sectionName;

    dom.switcherBtns.forEach((btn) => {
      const active = btn.dataset.section === sectionName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    dom.sectionIgp.hidden = sectionName !== 'igp';
    dom.sectionExplainers.hidden = sectionName !== 'explainers';

    if (sectionName === 'explainers') {
      renderExplainers(highlightId);
      if (highlightId) {
        requestAnimationFrame(() => {
          const el = document.getElementById(`exp-${highlightId}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    } else {
      renderIgpTable();
    }
  }

  // Event bindings
  function bindEvents() {
    // Top section switcher
    dom.switcherBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchSection(btn.dataset.section);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Qualification mode toggle
    dom.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        dom.modeBtns.forEach((b) => {
          const active = b.dataset.mode === state.mode;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        dom.alevelControls.hidden = state.mode !== 'alevel';
        dom.polyControls.hidden = state.mode !== 'poly';
        // Reset 'na' filter when switching back to A-Level mode (where all percentile courses have IGPs)
        if (state.mode === 'alevel' && state.igpElig === 'na') {
          state.igpElig = 'all';
          dom.eligBtns.forEach((b) => {
            const active = b.dataset.elig === 'all';
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
        }
        // Adjust default sort if user hasn't explicitly chosen alphabetical/places
        if (state.mode === 'poly' && state.igpSort.startsWith('alevel')) {
          state.igpSort = 'poly-desc';
          dom.igpSort.value = 'poly-desc';
        } else if (state.mode === 'alevel' && state.igpSort.startsWith('poly')) {
          state.igpSort = 'alevel-desc';
          dom.igpSort.value = 'alevel-desc';
        }
        renderIgpTable();
      });
    });

    // A-Level RP scale toggle (70-RP vs legacy 90-RP)
    dom.scaleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.alevelScale = btn.dataset.scale;
        dom.scaleBtns.forEach((b) => {
          const active = b.dataset.scale === state.alevelScale;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderIgpTable();
      });
    });

    // A-Level grade selects
    [dom.gradeH21, dom.gradeH22, dom.gradeH23].forEach((sel, idx) => {
      sel.addEventListener('change', () => {
        state.h2[idx] = sel.value;
        renderIgpTable();
      });
    });
    dom.gradeH11.addEventListener('change', () => {
      state.h1 = dom.gradeH11.value;
      renderIgpTable();
    });
    if (dom.gradeGp) {
      dom.gradeGp.addEventListener('change', () => {
        state.gp = dom.gradeGp.value;
        renderIgpTable();
      });
    }

    // Poly GPA input & slider sync
    dom.polyGpaSlider.addEventListener('input', () => {
      state.polyGpa = Math.round(parseFloat(dom.polyGpaSlider.value) * 100) / 100;
      dom.polyGpaInput.value = state.polyGpa.toFixed(2);
      renderIgpTable();
    });
    dom.polyGpaInput.addEventListener('input', () => {
      const parsed = parseFloat(dom.polyGpaInput.value);
      if (!Number.isNaN(parsed)) {
        const clamped = Math.max(2.5, Math.min(4.0, parsed));
        state.polyGpa = Math.round(clamped * 100) / 100;
        dom.polyGpaSlider.value = state.polyGpa.toFixed(2);
        renderIgpTable();
      }
    });
    dom.polyGpaInput.addEventListener('blur', () => {
      state.polyGpa = Math.round(Math.max(2.5, Math.min(4.0, state.polyGpa)) * 100) / 100;
      dom.polyGpaInput.value = state.polyGpa.toFixed(2);
      dom.polyGpaSlider.value = state.polyGpa.toFixed(2);
      renderIgpTable();
    });

    // Eligibility filter pills
    dom.eligBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.igpElig = btn.dataset.elig;
        dom.eligBtns.forEach((b) => {
          const active = b.dataset.elig === state.igpElig;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderIgpTable();
      });
    });

    dom.toggleUserPin.addEventListener('change', () => {
      state.showPin = dom.toggleUserPin.checked;
      renderIgpTable();
    });

    // IGP filters
    dom.igpUniTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.igpUni = btn.dataset.uni;
        dom.igpUniTabs.forEach((b) => {
          const active = b.dataset.uni === state.igpUni;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderIgpTable();
      });
    });
    dom.igpDiscipline.addEventListener('change', () => {
      state.igpDiscipline = dom.igpDiscipline.value;
      renderIgpTable();
    });
    dom.igpSort.addEventListener('change', () => {
      state.igpSort = dom.igpSort.value;
      renderIgpTable();
    });
    dom.igpSearch.addEventListener('input', () => {
      state.igpSearch = dom.igpSearch.value;
      renderIgpTable();
    });
    dom.igpResetBtn.addEventListener('click', () => {
      state.igpUni = 'ALL';
      state.igpDiscipline = 'ALL';
      state.igpSearch = '';
      state.igpElig = 'all';
      state.igpSort = state.mode === 'poly' ? 'poly-desc' : 'alevel-desc';
      dom.igpUniTabs.forEach((b) => {
        const active = b.dataset.uni === 'ALL';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      dom.eligBtns.forEach((b) => {
        const active = b.dataset.elig === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      dom.igpDiscipline.value = 'ALL';
      dom.igpSort.value = state.igpSort;
      dom.igpSearch.value = '';
      renderIgpTable();
    });

    // IGP table delegation (compare checkbox & jump to explainer)
    dom.igpTbody.addEventListener('change', (e) => {
      const cb = e.target.closest('.compare-checkbox');
      if (cb) toggleCompare(cb.dataset.compareId);
    });
    dom.igpTbody.addEventListener('click', (e) => {
      const jumpBtn = e.target.closest('[data-jump-explainer]');
      if (jumpBtn) {
        const id = jumpBtn.dataset.jumpExplainer;
        // Clear explainer filters so the target course is guaranteed visible
        state.expUni = 'ALL';
        state.expDiscipline = 'ALL';
        state.expSearch = '';
        dom.expUniTabs.forEach((b) => b.classList.toggle('is-active', b.dataset.uni === 'ALL'));
        dom.expDiscipline.value = 'ALL';
        dom.expSearch.value = '';
        switchSection('explainers', id);
      }
    });

    // Explainers filters
    dom.expUniTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.expUni = btn.dataset.uni;
        dom.expUniTabs.forEach((b) => {
          const active = b.dataset.uni === state.expUni;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderExplainers();
      });
    });
    dom.expDiscipline.addEventListener('change', () => {
      state.expDiscipline = dom.expDiscipline.value;
      renderExplainers();
    });
    dom.expSearch.addEventListener('input', () => {
      state.expSearch = dom.expSearch.value;
      renderExplainers();
    });
    dom.expResetBtn.addEventListener('click', () => {
      state.expUni = 'ALL';
      state.expDiscipline = 'ALL';
      state.expSearch = '';
      dom.expUniTabs.forEach((b) => {
        const active = b.dataset.uni === 'ALL';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      dom.expDiscipline.value = 'ALL';
      dom.expSearch.value = '';
      renderExplainers();
    });

    // Explainers list delegation (jump to IGP & add to compare)
    dom.explainersList.addEventListener('click', (e) => {
      const jumpIgp = e.target.closest('[data-jump-igp]');
      if (jumpIgp) {
        const course = ENRICHED.find((c) => c.id === jumpIgp.dataset.jumpIgp);
        if (course) {
          state.igpUni = course.uni;
          state.igpDiscipline = 'ALL';
          state.igpElig = 'all';
          state.igpSearch = course.name;
          dom.igpUniTabs.forEach((b) => b.classList.toggle('is-active', b.dataset.uni === course.uni));
          dom.eligBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.elig === 'all'));
          dom.igpDiscipline.value = 'ALL';
          dom.igpSearch.value = course.name;
          switchSection('igp');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const cmpBtn = e.target.closest('[data-toggle-compare]');
      if (cmpBtn) {
        toggleCompare(cmpBtn.dataset.toggleCompare);
      }
    });

    // Compare tray & modal
    dom.compareTrayList.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-compare]');
      if (rm) toggleCompare(rm.dataset.removeCompare);
    });
    dom.clearCompareBtn.addEventListener('click', () => {
      state.compareIds = [];
      saveCompareIds();
      renderCompareTray();
      syncCompareControls();
    });
    dom.openCompareBtn.addEventListener('click', openCompareDialog);
    dom.closeCompareBtn.addEventListener('click', () => dom.compareDialog.close());
    dom.compareDialog.addEventListener('click', (e) => {
      if (e.target === dom.compareDialog) dom.compareDialog.close();
    });
  }

  // Initialise
  initDisciplines();
  bindEvents();
  renderIgpTable();
  renderCompareTray();
})();
