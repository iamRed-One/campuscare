/* ==========================================================================
   Store: the only module that reads or writes browser storage.
   - Reports and drafts persist in localStorage (survive a reload).
   - Facilitator flags persist in sessionStorage (cleared with the tab).
   Every change dispatches a "cc:change" event so open pages can re-render.
   ========================================================================== */
(function () {
  var KEY = "campuscare:v4";
  var FLAGS_KEY = "campuscare:flags";
  var HOUR = 3600e3;
  var state = null;

  function seed() {
    var now = Date.now();
    return [
      {
        id: "SAF-2033", type: "safety", title: "Lighting: Ibrahim Alfa Hall", cat: "Lighting",
        loc: "Ibrahim Alfa Hall, Ground floor, Corridor", anon: false, status: 2, created: now - 26 * HOUR,
        details: { desc: "Two corridor lights near the back exit are off. Very dark after 6pm.", impact: "Could cause injury" },
        history: [
          { s: 0, t: now - 26 * HOUR, note: "Report received." },
          { s: 1, t: now - 24 * HOUR, note: "Assigned to Electrical Maintenance." },
          { s: 2, t: now - 5 * HOUR, note: "Technician visited. Replacement tubes ordered, fitting expected tomorrow." }
        ]
      },
      {
        id: "LST-2019", type: "lost", title: "Calculator (Casio fx-991)", cat: "Other",
        loc: "Love Garden", anon: false, status: 3, created: now - 144 * HOUR, details: {}, rated: true,
        history: [
          { s: 0, t: now - 144 * HOUR, note: "Report received." },
          { s: 1, t: now - 142 * HOUR, note: "Assigned to Lost & Found desk." },
          { s: 2, t: now - 120 * HOUR, note: "Possible match found at Air Police post." },
          { s: 3, t: now - 96 * HOUR, note: "Item collected by owner. Report closed." }
        ]
      }
    ];
  }

  function load() {
    if (state) return state;
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Array.isArray(saved.reports)) {
        state = { reports: saved.reports, drafts: saved.drafts || {} };
        return state;
      }
    } catch (e) { /* storage blocked or corrupt: fall back to sample data */ }
    state = { reports: seed(), drafts: {} };
    return state;
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent("cc:change"));
  }

  function find(id) {
    return load().reports.find(function (r) { return r.id === id; }) || null;
  }

  function nextId(prefix) {
    var max = 2040;
    load().reports.forEach(function (r) {
      var n = parseInt(String(r.id).split("-")[1], 10);
      if (n > max) max = n;
    });
    return prefix + "-" + (max + 1);
  }

  function fillTeam(text, report) {
    return text.replace("{team}", CC.data.teamFor(report));
  }

  CC.store = {
    reports: function () { return load().reports; },
    find: find,
    nextId: nextId,

    add: function (report) {
      load().reports.unshift(report);
      persist();
      return report;
    },

    /* Apply a change to one report and save */
    update: function (id, change) {
      var r = find(id);
      if (!r) return null;
      change(r);
      persist();
      return r;
    },

    /* Reports linked to the signed-in student. Anonymous ones are only
       reachable by tracking code (heuristic review finding 2). */
    mine: function () {
      return load().reports.filter(function (r) { return !r.anon; });
    },

    unreadCount: function () {
      return load().reports.filter(function (r) { return r.fresh && !r.anon; }).length;
    },

    /* Items currently held: the sample hand-ins plus found items this student
       handed in through CampusCare (with their own photo). */
    handedIn: function () {
      var own = load().reports.filter(function (r) { return r.type === "found" && !r.withdrawn && r.status < 3; })
        .map(function (r) {
          var d = r.details || {};
          return { id: r.id, cat: r.cat, name: d.desc || r.title, loc: r.loc, when: d.when || CC.ui.ago(r.created),
                   desk: d.desk || "Not handed in yet", photo: d.photo || null, note: d.note || "", mine: true };
        });
      return own.concat(CC.data.HANDED_IN);
    },

    /* Start a claim for a handed-in item; returns the new lost report */
    claim: function (x, d) {
      d = d || {};
      var now = Date.now();
      return this.add({
        id: nextId("LST"), type: "lost", title: x.name, cat: x.cat, loc: d.loc || x.loc,
        anon: false, status: 1, claim: true, created: now, details: { desc: x.name, photo: null },
        history: [
          { s: 0, t: now, note: "Claim started for handed-in item " + x.id + "." },
          { s: 1, t: now, note: "Collect from " + x.desk + " with your student ID (Mon to Fri, 8am to 5pm)." }
        ]
      });
    },

    getDraft: function (flow) { return load().drafts[flow] || null; },
    drafts: function () { return load().drafts; },
    saveDraft: function (flow, draft) { load().drafts[flow] = draft; persist(); },
    deleteDraft: function (flow) { delete load().drafts[flow]; persist(); },
    restoreDraft: function (flow, draft) { load().drafts[flow] = draft; persist(); },

    /* Simulated staff action: move a report to its next status */
    advance: function (id) {
      var r = id ? find(id) : null;
      if (r && (r.status >= 3 || r.withdrawn)) return { error: "This report is already closed." };
      if (!r) r = load().reports.find(function (x) { return x.status < 3 && !x.withdrawn; }) || null;
      if (!r) return { error: "No active report to update." };
      r.status += 1;
      r.history.push({ s: r.status, t: Date.now(), note: fillTeam(CC.data.STAFF_NOTES[r.type][r.status], r) });
      if (!r.anon) r.fresh = true;
      persist();
      return { report: r };
    },

    nextStepText: function (report) {
      return fillTeam(CC.data.NEXT_STEP[report.type], report);
    },

    reset: function () {
      state = { reports: seed(), drafts: {} };
      try { sessionStorage.removeItem(FLAGS_KEY); } catch (e) {}
      persist();
    },

    /* Facilitator flags: simulate faults during usability tests */
    flags: function () {
      try { return JSON.parse(sessionStorage.getItem(FLAGS_KEY) || "{}"); } catch (e) { return {}; }
    },
    setFlag: function (name, value) {
      var f = CC.store.flags();
      f[name] = value;
      try { sessionStorage.setItem(FLAGS_KEY, JSON.stringify(f)); } catch (e) {}
    }
  };
})();
