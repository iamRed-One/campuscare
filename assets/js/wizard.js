/* ==========================================================================
   Report form engine, shared by lost.html, found.html and safety.html.

   The form itself is plain HTML: one <section class="step"> per step, native
   radios and checkboxes, labelled fields. This script adds behaviour only:
   - progressive disclosure: [data-when="field"] or [data-when="field=value"]
   - smart prompts that change with the chosen category
   - the location picker, the simulated photo field and "use my location"
   - validation with plain-language messages next to each field
   - step navigation, the stepper, drafts, review and submission
   ========================================================================== */
(function () {
  var ui, D, store;
  var flow, F, form;
  var step = 0;               /* 0..3, "triage" or "matches" */
  var fromReview = false;
  var matchesSeen = false;
  var submitFailed = false;
  var sending = false;
  var lastRadio = {};         /* for optional chip groups that can be cleared */

  var REVIEW = 3;

  /* ---------- Reading and writing the form ---------- */

  function hiddenByCondition(el) { return !!el.closest("[data-when][hidden]"); }

  function collect() {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled || hiddenByCondition(el)) return;
      if (el.type === "radio") {
        if (el.checked) data[el.name] = el.value;
      } else if (el.type === "checkbox") {
        if (el.closest(".chips")) {
          data[el.name] = data[el.name] || [];
          if (el.checked) data[el.name].push(el.value);
        } else if (el.checked) {
          data[el.name] = true;
        }
      } else if (el.value.trim() !== "") {
        data[el.name] = el.value.trim();
      }
    });
    return data;
  }

  function restore(data) {
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || !(el.name in data)) return;
      var v = data[el.name];
      if (el.type === "radio") el.checked = el.value === v;
      else if (el.type === "checkbox") el.checked = Array.isArray(v) ? v.indexOf(el.value) > -1 : !!v;
      else el.value = v;
    });
    if (data.loc) setPlace(data.loc, true);
    renderAlso();
    if (data.also) data.also.forEach(function (v) {
      var cb = form.querySelector('input[name="also"][value="' + CSS.escape(v) + '"]');
      if (cb) cb.checked = true;
    });
    renderPhoto();
    refresh();
  }

  function hasData() {
    var d = collect();
    return Object.keys(d).some(function (k) {
      return Array.isArray(d[k]) ? d[k].length : k !== "anon";
    });
  }

  function value(name) { return collect()[name]; }

  /* Visible label for a chosen value, read from the form itself */
  function labelOf(name, v) {
    var input = form.querySelector('input[name="' + name + '"][value="' + CSS.escape(v) + '"]');
    if (!input) return v;
    var t = input.parentElement.querySelector(".choice__title");
    return t ? t.textContent : v;
  }

  /* ---------- Progressive disclosure and smart prompts ---------- */

  function refresh() {
    var data = collect();
    ui.$$("[data-when]", form).forEach(function (el) {
      var rule = el.getAttribute("data-when").split("=");
      var current = rule[0] === "photo" ? photoInput().value : formValue(rule[0]);
      el.hidden = rule.length === 1 ? !current : current !== rule[1];
    });
    renderHint(data);
  }

  /* Like collect() but ignores visibility, so nested rules resolve correctly */
  function formValue(name) {
    var els = form.querySelectorAll('[name="' + name + '"]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.type === "radio" || el.type === "checkbox") { if (el.checked) return el.value; }
      else if (el.value) return el.value;
    }
    return "";
  }

  function renderHint(data) {
    var box = form.querySelector("[data-hint-for]");
    if (!box) return;
    var cat = data.cat;
    if (flow === "safety") {
      var c = D.ISSUE_CATEGORIES[cat];
      box.innerHTML = c ? (
        (c.hint ? '<div class="notice ' + (c.warn ? "notice--warning" : "") + ' mt-3" role="note">' + ui.icon(c.warn ? "triangle-alert" : "lightbulb") + "<p>" + c.hint + "</p></div>" : "") +
        '<p class="team-line">' + ui.icon("users", "icon--sm") + "<span>This goes to: <strong>" + c.team + "</strong></span></p>"
      ) : "";
    } else {
      var item = D.ITEM_CATEGORIES[cat];
      box.innerHTML = item && item.hint && flow === "lost"
        ? '<div class="notice mt-3" role="note">' + ui.icon("lightbulb") + "<p>" + item.hint + "</p></div>" : "";
      var name = form.querySelector('[name="name"]');
      if (name && item) name.placeholder = item.placeholder;
    }
  }

  /* "Not sure exactly where?" chips list places other than the main one */
  function renderAlso() {
    var box = form.querySelector("[data-also]");
    if (!box) return;
    var picked = formValue("loc");
    var checked = ui.$$('input[name="also"]:checked', box).map(function (i) { return i.value; });
    box.innerHTML = D.LOCATIONS.filter(function (l) { return l !== picked; }).slice(0, 6).map(function (l) {
      return '<label class="chip"><input type="checkbox" name="also" value="' + ui.esc(l) + '"' + (checked.indexOf(l) > -1 ? " checked" : "") + "><span>" + ui.esc(l) + "</span></label>";
    }).join("");
  }

  /* ---------- Location picker (combobox) ---------- */

  var activeOption = -1;

  function pickerQuery() { return form.querySelector("#loc-query"); }

  function renderOptions() {
    var input = pickerQuery();
    var list = form.querySelector("#loc-list");
    if (!input || !list) return;
    var q = input.value.trim().toLowerCase();
    var places = q ? D.LOCATIONS.filter(function (l) { return l.toLowerCase().indexOf(q) > -1; }) : D.RECENT_LOCATIONS;
    var options = places.slice(0, 6).map(function (l) { return { value: l, label: ui.esc(l) }; });
    if (q && !options.length) options = [{ value: input.value.trim(), label: "Use “" + ui.esc(input.value.trim()) + "” as typed" }];
    activeOption = -1;
    input.removeAttribute("aria-activedescendant");
    list.innerHTML = (q ? "" : '<li class="listbox__caption" role="presentation">Recent places</li>') +
      options.map(function (o, i) {
        return '<li class="listbox__option" role="option" id="loc-opt-' + i + '" aria-selected="false" data-place="' + ui.esc(o.value) + '">' + ui.icon("map-pin") + "<span>" + o.label + "</span></li>";
      }).join("");
  }

  function moveActive(delta) {
    var opts = ui.$$(".listbox__option", form);
    if (!opts.length) return;
    activeOption = (activeOption + delta + opts.length) % opts.length;
    opts.forEach(function (o, i) { o.setAttribute("aria-selected", i === activeOption ? "true" : "false"); });
    pickerQuery().setAttribute("aria-activedescendant", opts[activeOption].id);
    opts[activeOption].scrollIntoView({ block: "nearest" });
  }

  function setPlace(place, silent) {
    var field = form.querySelector("[data-picker]");
    form.querySelector('[name="loc"]').value = place || "";
    field.querySelector("[data-picker-search]").hidden = !!place;
    var picked = field.querySelector("[data-picker-picked]");
    picked.hidden = !place;
    picked.querySelector(".picked__name").textContent = place || "";
    if (place) clearError("loc");
    if (!silent) { renderAlso(); refresh(); }
  }

  function clearPlace() {
    setPlace("");
    var floor = form.querySelectorAll('[name="floor"]');
    Array.prototype.forEach.call(floor, function (r) { r.checked = false; });
    var q = pickerQuery();
    q.value = "";
    renderOptions();
    refresh();
    q.focus();
  }

  /* ---------- Photo field ----------
     Real camera / file input. On phones "Take a photo" opens the camera; on
     laptops students upload or drag a file in. The photo is checked (type and
     10 MB limit), then shrunk to at most 1280 px so drafts and reports stay
     small enough to keep on the device. */

  var MAX_BYTES = 10 * 1024 * 1024;
  var MAX_SIDE = 1280;

  function photoInput() { return form.querySelector('[name="photo"]') || { value: "" }; }
  function photoData() { return form.querySelector('[name="photoData"]') || { value: "" }; }

  function renderPhoto() {
    var field = form.querySelector("[data-photo-field]");
    if (!field) return;
    var v = photoInput().value;
    field.querySelector("[data-photo-empty]").hidden = !!v;
    field.querySelector("[data-photo-filled]").hidden = !v;
    var img = field.querySelector("[data-photo-img]");
    if (v) {
      field.querySelector("[data-photo-name]").textContent = v;
      if (photoData().value) { img.src = photoData().value; img.alt = "Your photo: " + v; img.hidden = false; }
      else img.hidden = true;
    }
  }

  function mb(bytes) { return (bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0) + " MB"; }

  /* Decode the photo and redraw it smaller as a JPEG data URL */
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("decode")); };
      img.src = url;
    });
  }

  function addPhoto(file) {
    if (!file) return;
    /* Facilitator fault: treat the next photo as too large */
    if (CC.store.flags().bigPhoto) {
      CC.store.setFlag("bigPhoto", false);
      ui.renderTools();
      showError("photo", "That photo is 25 MB. The limit is 10 MB. Try a screenshot of it, or take a new photo.");
      return;
    }
    if (!/^image\//.test(file.type)) {
      showError("photo", "That file is not a photo. Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      showError("photo", "That photo is " + mb(file.size) + ". The limit is 10 MB. Try a screenshot of it, or take a new photo.");
      return;
    }
    var field = form.querySelector("[data-photo-field]");
    field.setAttribute("aria-busy", "true");
    shrink(file).then(function (data) {
      photoInput().value = file.name || "photo.jpg";
      photoData().value = data;
      clearError("photo");
      renderPhoto();
      refresh();
      ui.announce("Photo attached: " + photoInput().value);
    }).catch(function () {
      showError("photo", "We could not open that photo. Try a JPG or PNG, or take a screenshot of it.");
    }).then(function () { field.removeAttribute("aria-busy"); });
  }

  function bindPhoto() {
    var field = form.querySelector("[data-photo-field]");
    if (!field) return;
    field.addEventListener("change", function (e) {
      if (!e.target.matches("[data-photo-input]")) return;
      addPhoto(e.target.files && e.target.files[0]);
      e.target.value = "";   /* lets the same file be chosen again after Remove */
    });
    var drop = field.querySelector("[data-photo-drop]");
    ["dragenter", "dragover"].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add("is-dragging"); });
    });
    ["dragleave", "drop"].forEach(function (t) {
      drop.addEventListener(t, function () { drop.classList.remove("is-dragging"); });
    });
    drop.addEventListener("drop", function (e) {
      e.preventDefault();
      addPhoto(e.dataTransfer.files && e.dataTransfer.files[0]);
    });
  }

  function removePhoto() {
    photoInput().value = "";
    photoData().value = "";
    var ok = form.querySelector('[name="privOk"]');
    if (ok) ok.checked = false;
    clearError("privOk");
    renderPhoto();
    refresh();
  }

  /* ---------- Errors ---------- */

  function errorEl(name) { return form.querySelector('[data-error-for="' + name + '"]'); }

  function showError(name, msg) {
    var el = errorEl(name);
    if (el) el.innerHTML = ui.icon("triangle-alert") + "<span>" + msg + "</span>";
    markInvalid(name, true);
  }

  function clearError(name) {
    var el = errorEl(name);
    if (el) el.innerHTML = "";
    markInvalid(name, false);
  }

  function markInvalid(name, bad) {
    var targets = ui.$$('[data-field="' + name + '"], #f-' + name, form);
    if (name === "loc") targets.push(pickerQuery());
    targets.forEach(function (t) {
      if (!t) return;
      if (bad) t.setAttribute("aria-invalid", "true");
      else t.removeAttribute("aria-invalid");
    });
  }

  function clearAllErrors() {
    ui.$$("[data-error-for]", form).forEach(function (el) { clearError(el.getAttribute("data-error-for")); });
  }

  /* Validation rules per flow and step. Messages say what to do, not what went wrong. */
  function validate() {
    var d = collect(), e = {};
    if (step === 0) {
      if (!d.cat) e.cat = "Choose the type that fits best. Pick Other if none do.";
      if (flow !== "safety" && d.cat && !d.name) e.name = "Add a short description so staff can recognise it.";
    }
    if (step === 1) {
      if (!d.loc) e.loc = "Choose a place from the list, or type it and pick “use as typed”.";
      if (flow !== "safety" && !d.day) e.day = "Choose roughly when. “Earlier” is fine if you are not sure.";
      if (flow === "safety" && d.loc && !d.floor) e.floor = "Choose the floor so staff know where to go.";
    }
    if (step === 2) {
      if (flow === "found" && !d.now) e.now = "Tell us where the item is now so the owner knows where to collect it.";
      if (flow === "found" && d.now === "desk" && !d.desk) e.desk = "Choose which desk has it.";
      if (flow === "found" && d.photo && !d.privOk) e.privOk = "Please confirm personal details are covered, or remove the photo.";
      if (flow === "safety" && !d.impact) e.impact = "Choose how serious it is. This decides how fast it is handled.";
    }
    if (step === REVIEW && flow !== "safety" && d.phone && !/^[0-9+ ]{10,14}$/.test(d.phone)) {
      e.phone = "That number looks incomplete. Use 11 digits, like 08012345678, or leave it empty.";
    }
    clearAllErrors();
    Object.keys(e).forEach(function (k) { showError(k, e[k]); });
    return e;
  }

  function focusFirstError(errors) {
    var k = Object.keys(errors)[0];
    var target = k === "loc" ? pickerQuery()
      : form.querySelector('[name="' + k + '"]:not([type="hidden"])') || form.querySelector("#f-" + k);
    if (target) {
      target.scrollIntoView({ block: "center", behavior: "smooth" });
      target.focus({ preventScroll: true });
    }
    ui.announce("Please fix: " + errors[k]);
  }

  /* ---------- Steps ---------- */

  function sectionFor(s) { return form.querySelector('.step[data-step="' + s + '"]'); }

  function showStep(s, opts) {
    opts = opts || {};
    step = s;
    ui.$$(".step", form).forEach(function (sec) { sec.hidden = sec.getAttribute("data-step") !== String(s); });

    var inTriage = s === "triage";
    var inMatches = s === "matches";
    ui.$(".subbar").hidden = inTriage;
    ui.$(".actionbar").hidden = inTriage || inMatches;
    document.body.classList.toggle("has-actionbar", !inTriage && !inMatches);

    if (typeof s === "number") {
      if (s === REVIEW) renderReview();
      updateStepper(s);
      updateFooter();
    } else if (inMatches) {
      updateStepper(1);
    }

    window.scrollTo(0, 0);
    if (!opts.initial) {
      var h = sectionFor(s).querySelector("h2");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      if (typeof s === "number") ui.announce("Step " + (s + 1) + " of " + F.steps.length + ": " + F.steps[s]);
    }
  }

  function updateStepper(current) {
    ui.$$(".stepper__item").forEach(function (li, i) {
      li.classList.toggle("is-done", i < current);
      li.classList.toggle("is-current", i === current);
      if (i === current) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    var label = ui.$(".stepper");
    if (label) label.setAttribute("aria-label", "Step " + (current + 1) + " of " + F.steps.length + ": " + F.steps[current]);
  }

  function updateFooter() {
    var back = ui.$('[data-action="back"]');
    var next = ui.$('[data-action="next"]');
    back.textContent = step === 0 ? "Cancel" : "Back";
    next.disabled = sending;
    if (sending) next.innerHTML = '<span class="spinner" aria-hidden="true"></span>Sending…';
    else if (step === REVIEW) next.textContent = submitFailed ? "Try again" : "Submit report";
    else if (fromReview) next.textContent = "Save and back to review";
    else next.textContent = "Continue";
    var err = form.querySelector("[data-submit-error]");
    if (err) err.hidden = !submitFailed;
  }

  function saveDraft() {
    if (hasData()) store.saveDraft(flow, { data: collect(), step: step === "matches" ? 1 : step });
  }

  function next() {
    var errors = validate();
    if (Object.keys(errors).length) { focusFirstError(errors); return; }

    var cat = value("cat");
    var hasMatches = store.handedIn().some(function (x) { return x.cat === cat && !x.mine; });
    if (flow === "lost" && step === 1 && !matchesSeen && !fromReview && hasMatches) {
      saveDraft();
      renderMatches();
      showStep("matches");
      return;
    }
    if (fromReview && step < REVIEW) {
      fromReview = false;
      saveDraft();
      showStep(REVIEW);
      return;
    }
    if (step < REVIEW) {
      saveDraft();
      showStep(step + 1);
      return;
    }
    submit();
  }

  function back() {
    if (step === 0) {
      if (!hasData()) { location.href = "index.html"; return; }
      ui.dialog({
        title: "Leave this report?",
        body: "<p>You can keep it as a draft and finish later, or delete what you have entered.</p>",
        actions: [{ label: "Keep draft", value: "keep", kind: "primary" }, { label: "Delete it", value: "delete" }],
        extra: { label: "Stay and continue", value: "stay" }
      }).then(function (r) {
        if (!r || r.value === "stay") return;
        if (r.value === "keep") { saveDraft(); ui.flash("Draft saved. Continue any time from the home screen."); }
        else store.deleteDraft(flow);
        location.href = "index.html";
      });
      return;
    }
    submitFailed = false;
    clearAllErrors();
    showStep(step - 1);
  }

  function saveAndExit() {
    if (hasData()) {
      saveDraft();
      ui.flash("Draft saved. Continue any time from the home screen.");
    }
    location.href = "index.html";
  }

  /* ---------- Matches (lost path only) ---------- */

  function itemRow(x, meta) {
    return '<div class="item">' + ui.itemThumb(x) +
      '<div><span class="item__name">' + ui.esc(x.name) + '</span><span class="item__meta">' + meta + "</span></div></div>";
  }

  function renderMatches() {
    var d = collect();
    var list = store.handedIn().filter(function (x) { return x.cat === d.cat && !x.mine; })
      .sort(function (a, b) { return (b.loc === d.loc) - (a.loc === d.loc); });
    var sec = sectionFor("matches");
    sec.innerHTML =
      '<button type="button" class="btn btn--ghost btn--compact btn--back mb-3" data-action="change-where">' + ui.icon("chevron-left", "icon--sm") + "Change place or time</button>" +
      '<h2 class="title">' + list.length + " handed-in " + (list.length === 1 ? "item looks" : "items look") + " similar</h2>" +
      '<p class="lead">Before you finish, check if one of these is yours. It could save you a wait.</p>' +
      list.map(function (x) {
        return '<article class="card card--pad match-card">' + itemRow(x, "Found at " + ui.esc(x.loc) + " · " + x.when) +
          (x.loc === d.loc ? '<span class="tag tag--found">' + ui.icon("map-pin") + "Same place as yours</span>" : "") +
          '<div class="match-card__actions"><button type="button" class="btn" data-action="view-item" data-id="' + x.id + '">' + ui.icon("image") + "View photo and details</button>" +
          '<button type="button" class="btn btn--primary" data-action="claim" data-id="' + x.id + '">This might be mine</button></div></article>';
      }).join("") +
      '<button type="button" class="btn btn--lg btn--block mt-5" data-action="no-match">None of these are mine, continue</button>';
  }

  function claim(id) {
    var x = store.handedIn().find(function (f) { return f.id === id; });
    ui.dialog({
      title: "Claim this item?",
      body: "<p><strong>" + ui.esc(x.name) + "</strong> is held at <strong>" + ui.esc(x.desk) + "</strong>.</p>" +
        "<p>Bring your student ID. Staff will ask you a question only the owner can answer before handing it over.</p>",
      actions: [{ label: "Yes, start claim", value: "ok", kind: "primary" }, { label: "Go back", value: "stay" }]
    }).then(function (r) {
      if (!r || r.value !== "ok") return;
      var report = store.claim(x, { loc: collect().loc });
      store.deleteDraft("lost");
      location.href = "submitted.html?id=" + encodeURIComponent(report.id);
    });
  }

  /* ---------- Review ---------- */

  function section(title, editStep, rows) {
    var body = rows.filter(function (r) { return r[1]; }).map(function (r) {
      return "<dt>" + r[0] + "</dt><dd>" + (r[2] ? r[1] : ui.esc(r[1])) + "</dd>";
    }).join("");
    return '<section class="card review"><div class="review__head"><h2 class="review__title">' + title + "</h2>" +
      '<button type="button" class="btn btn--ghost btn--compact" data-action="edit" data-step="' + editStep + '" aria-label="Edit ' + title + '">' + ui.icon("pencil", "icon--sm") + "Edit</button></div>" +
      '<dl class="review__body">' + body + "</dl></section>";
  }

  function renderReview() {
    var d = collect();
    var out = "";
    /* Photo row shows the actual picture, so the student can check it before sending */
    var photo = d.photo
      ? (d.photoData ? '<img class="review__photo" src="' + d.photoData + '" alt="Your photo: ' + ui.esc(d.photo) + '">' : "") + ui.esc(d.photo)
      : "None";
    if (flow === "safety") {
      var c = D.ISSUE_CATEGORIES[d.cat];
      out += section("Issue", 0, [["Type", d.cat], ["Goes to", c && c.team]]);
      out += section("Location", 1, [["Building", d.loc], ["Floor", d.floor], ["Spot", [d.spot, d.room].filter(Boolean).join(", ")]]);
      out += section("Details", 2, [["Seriousness", d.impact && labelOf("impact", d.impact)], ["Description", d.desc], ["Photo", photo, true]]);
    } else {
      out += section("Item", 0, [["Type", d.cat], ["Description", d.name]]);
      out += section("Where and when", 1, [["Place", d.loc], ["Also visited", (d.also || []).join(", ")], ["When", [d.day, d.tod].filter(Boolean).join(", ")]]);
      if (flow === "lost") out += section("Details", 2, [["Owner detail", d.mark ? "Provided (kept private)" : "None"], ["Photo", photo, true]]);
      else out += section("Handover", 2, [["Item is now", d.now && labelOf("now", d.now)], ["Desk", d.desk], ["Photo", photo, true]]);
    }
    form.querySelector("[data-review]").innerHTML = out;
  }

  /* Reports are listed by a short title: the first line of the description, cut at a word */
  function shortTitle(text) {
    var line = String(text || "").split(/\n/)[0].trim();
    if (line.length <= 60) return line;
    return line.slice(0, 60).replace(/\s+\S*$/, "") + "…";
  }

  /* ---------- Submit ---------- */

  function submit() {
    sending = true;
    submitFailed = false;
    updateFooter();
    setTimeout(function () {
      sending = false;
      if (CC.store.flags().netFail) {
        submitFailed = true;
        saveDraft();
        updateFooter();
        window.scrollTo(0, 0);
        ui.announce("Submission failed. Your answers are saved on this device. Press Try again.");
        return;
      }
      var d = collect(), now = Date.now();
      var loc = flow === "safety"
        ? [d.loc, d.floor + (d.floor === "Outside the building" ? "" : " floor"), d.spot, d.room].filter(Boolean).join(", ")
        : d.loc;
      var report = store.add({
        id: store.nextId(F.prefix), type: flow,
        title: flow === "safety" ? d.cat + ": " + d.loc : shortTitle(d.name),
        cat: d.cat, loc: loc, anon: flow === "safety" && d.anon === "anon",
        status: 0, created: now,
        details: { desc: flow === "safety" ? d.desc : d.name, when: flow === "safety" ? null : [d.day, d.tod].filter(Boolean).join(", "), desk: flow === "found" ? (d.now === "desk" ? d.desk : "Still where it was found") : null, impact: d.impact && labelOf("impact", d.impact), photo: d.photoData || null, photoName: d.photo || null },
        history: [{ s: 0, t: now, note: flow === "found" ? "Item listed. The owner can now see it." : "Report received." }]
      });
      store.deleteDraft(flow);
      location.href = "submitted.html?id=" + encodeURIComponent(report.id);
    }, 900);
  }

  /* ---------- Events ---------- */

  function onClick(e) {
    var t = e.target.closest("[data-action], [data-place]");
    if (!t) return;
    if (t.hasAttribute("data-place")) { setPlace(t.getAttribute("data-place")); return; }
    var a = t.getAttribute("data-action");
    if (a === "next") next();
    else if (a === "back") back();
    else if (a === "save-exit") saveAndExit();
    else if (a === "edit") { fromReview = true; clearAllErrors(); showStep(+t.getAttribute("data-step")); }
    else if (a === "change-loc") clearPlace();
    else if (a === "remove-photo") removePhoto();
    else if (a === "change-where") showStep(1);
    else if (a === "no-match") { matchesSeen = true; showStep(2); }
    else if (a === "claim") claim(t.getAttribute("data-id"));
    else if (a === "view-item") {
      var id = t.getAttribute("data-id");
      ui.itemSheet(store.handedIn().find(function (f) { return f.id === id; }), { claimLabel: "This might be mine" })
        .then(function (r) { if (r && r.value === "claim") claim(id); });
    }
    else if (a === "triage-no") showStep(0);
    else if (a === "gps") useMyLocation(t);
  }

  function useMyLocation(btn) {
    var original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>Finding you…';
    setTimeout(function () {
      btn.disabled = false;
      btn.innerHTML = original;
      setPlace("Faculty of Computing");
      var g = form.querySelector('[name="floor"][value="Ground"]');
      if (g) g.checked = true;
      clearError("floor");
      refresh();
      ui.toast("Location set to Faculty of Computing, Ground floor. Change it if wrong.");
    }, 800);
  }

  function onChange(e) {
    var t = e.target;
    if (!t.name) return;
    clearError(t.name);
    if (t.name === "cat") clearError("name");
    if (t.type === "radio") lastRadio[t.name] = t.value;
    refresh();
  }

  /* Optional chip groups (marked data-deselect) can be cleared by tapping again */
  function onRadioClick(e) {
    var t = e.target;
    if (t.type !== "radio" || !t.closest("[data-deselect]")) return;
    if (t.getAttribute("data-was") === "1") {
      t.checked = false;
      t.setAttribute("data-was", "0");
      refresh();
    } else {
      ui.$$('input[name="' + t.name + '"]', form).forEach(function (r) { r.setAttribute("data-was", r === t ? "1" : "0"); });
    }
  }

  function onInput(e) {
    var t = e.target;
    if (t.id === "loc-query") { renderOptions(); return; }
    var c = form.querySelector('[data-count-for="' + t.name + '"]');
    if (c) c.textContent = t.value.length;
    if (t.name && t.getAttribute("aria-invalid")) clearError(t.name);
  }

  function onKeydown(e) {
    if (e.target.id !== "loc-query") return;
    if (e.key === "ArrowDown") { e.preventDefault(); moveActive(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveActive(-1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      var opts = ui.$$(".listbox__option", form);
      var pick = opts[activeOption] || opts[0];
      if (pick) setPlace(pick.getAttribute("data-place"));
    } else if (e.key === "Escape") {
      e.target.value = "";
      renderOptions();
    }
  }

  /* ---------- Start ---------- */

  function init() {
    ui = CC.ui; D = CC.data; store = CC.store;
    flow = document.body.getAttribute("data-flow");
    F = D.FLOWS[flow];
    form = document.getElementById("report-form");
    if (!form) return;

    form.addEventListener("submit", function (e) { e.preventDefault(); next(); });
    document.addEventListener("click", onClick);
    form.addEventListener("click", onRadioClick);
    form.addEventListener("change", onChange);
    form.addEventListener("input", onInput);
    form.addEventListener("keydown", onKeydown);

    renderOptions();
    renderAlso();
    bindPhoto();
    renderPhoto();

    var draft = ui.param("resume") ? store.getDraft(flow) : null;
    if (draft) {
      restore(draft.data);
      showStep(draft.step, { initial: true });
      ui.toast("Welcome back. Your draft is restored.");
    } else {
      refresh();
      var start = flow === "safety" && !ui.param("safe") ? "triage" : 0;
      showStep(start, { initial: true });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
