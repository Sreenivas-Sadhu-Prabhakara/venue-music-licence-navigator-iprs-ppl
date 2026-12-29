/* Venue Music-Licence Navigator — DOM wiring. All logic is in navigator.js.
   Sizes come from CSS classes only (a strict CSP blocks inline style= set via
   innerHTML), and no network call is made. */
(function () {
  "use strict";
  var M = window.MLN;

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === "class") n.className = props[k];
      else if (k === "text") n.textContent = props[k];
      else if (k === "html") n.textContent = props[k]; // never raw HTML
      else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function $(id) { return document.getElementById(id); }

  var q = {
    venueType: $("venueType"), recorded: $("recorded"), live: $("live"), ownOnly: $("ownOnly")
  };
  var verdictsBox = $("verdicts"), headBox = $("verdict-head");
  var estimateBox = $("estimate");
  var lettersBox = $("letters");
  var totalMain = $("total-main"), totalSub = $("total-sub");

  function answers() {
    return {
      venueType: q.venueType.value,
      recorded: q.recorded.checked,
      live: q.live.checked,
      ownOnly: q.ownOnly.checked
    };
  }

  var assessment = null;

  function renderVerdicts() {
    assessment = M.assess(answers());
    verdictsBox.textContent = "";
    headBox.textContent = assessment.musicPlayed ? assessment.detail : "";

    if (!assessment.musicPlayed) {
      verdictsBox.appendChild(el("div", { class: "empty" }, [
        el("b", { text: assessment.headline }), el("br"), assessment.detail
      ]));
      return;
    }

    assessment.verdicts.forEach(function (v) {
      var card = el("div", { class: "verdict " + v.status });
      card.appendChild(el("div", { class: "vhead" }, [
        el("span", { class: "vname" }, [v.society, el("small", { text: v.full + " · covers " + v.covers })]),
        el("span", { class: "badge", text: v.label })
      ]));
      card.appendChild(el("p", { text: v.because }));
      if (v.caveat) card.appendChild(el("p", { class: "caveat", text: v.caveat }));

      var rules = el("ul", { class: "rules" });
      v.rules.forEach(function (r) { rules.appendChild(el("li", { text: M.ACT.name + ", " + r })); });
      card.appendChild(rules);

      var src = el("p", { class: "src" }, [
        "Tariff: ", el("a", { href: v.tariff, target: "_blank", rel: "noopener", text: v.tariffLabel }),
        "  ·  source: ", el("a", { href: v.source, target: "_blank", rel: "noopener", text: "reference" }),
        " (" + v.sourceDate + ")"
      ]);
      card.appendChild(src);
      verdictsBox.appendChild(card);
    });
  }

  // Build an editable estimate row per applicable licence.
  function renderEstimate() {
    estimateBox.textContent = "";
    if (!assessment || !assessment.musicPlayed) {
      estimateBox.appendChild(el("div", { class: "empty", text: "No music played, so there is no licence tariff to estimate." }));
      updateTotal();
      return;
    }
    var rows = M.tariffRows(assessment);
    rows.forEach(function (v) {
      var row = el("div", { class: "erow", "data-key": v.key, "data-status": v.status });

      var top = el("div", { class: "etop" }, [
        el("span", { class: "ename" }, [v.society, " — ", el("a", { href: v.tariff, target: "_blank", rel: "noopener", text: v.tariffLabel })]),
        el("span", { class: "badge", text: v.label })
      ]);
      row.appendChild(top);

      var rateId = "rate-" + v.key, unitId = "units-" + v.key, confId = "conf-" + v.key;
      var grid = el("div", { class: "egrid" });

      var fRate = el("div", { class: "field" }, [
        el("label", { for: rateId, text: "Rate from " + v.tariffLabel + " (₹)" }),
        el("div", { class: "inp" }, [el("input", { type: "text", id: rateId, inputmode: "decimal", autocomplete: "off", placeholder: "e.g. 25000" })])
      ]);
      var fUnits = el("div", { class: "field" }, [
        el("label", { for: unitId, text: "Units (days / events, or 1)" }),
        el("div", { class: "inp" }, [el("input", { type: "number", id: unitId, min: "1", step: "1", inputmode: "numeric", value: "1" })])
      ]);
      grid.appendChild(fRate); grid.appendChild(fUnits);
      row.appendChild(grid);

      row.appendChild(el("div", { class: "etop" }, [
        el("span", { class: "muted", text: "Amount" }),
        el("span", { class: "amount", id: "amt-" + v.key, text: "—" })
      ]));

      var msg = el("div", { class: "msg", id: "msg-" + v.key });
      row.appendChild(msg);

      var conf = el("label", { class: "conf" }, [
        el("input", { type: "checkbox", id: confId }),
        el("span", { text: "I confirmed this rate on " + v.society + "'s current tariff page today." })
      ]);
      row.appendChild(conf);

      estimateBox.appendChild(row);

      row.querySelector("#" + rateId).addEventListener("input", updateTotal);
      row.querySelector("#" + unitId).addEventListener("input", updateTotal);
      row.querySelector("#" + confId).addEventListener("change", updateTotal);
    });
    updateTotal();
  }

  function readRows() {
    return [].slice.call(estimateBox.querySelectorAll(".erow")).map(function (row) {
      var key = row.getAttribute("data-key");
      return {
        key: key,
        status: row.getAttribute("data-status"),
        rateText: (row.querySelector("#rate-" + key) || {}).value || "",
        units: (row.querySelector("#units-" + key) || {}).value || "1",
        confirmed: !!(row.querySelector("#conf-" + key) || {}).checked
      };
    });
  }

  function updateTotal() {
    if (!assessment || !assessment.musicPlayed) {
      totalMain.textContent = "—";
      totalSub.textContent = "No music is played here, so there is no tariff to estimate.";
      return;
    }
    var e = M.estimate(readRows());
    // per-row amount + message
    e.lines.forEach(function (ln) {
      var amt = $("amt-" + ln.key), msg = $("msg-" + ln.key);
      if (amt) amt.textContent = ln.state === "ok" ? M.formatMoney(ln.amountPaise) : "—";
      if (msg) {
        msg.textContent = ln.message || "";
        msg.className = "msg" + (ln.state === "error" ? " bad" : "");
      }
    });
    totalMain.textContent = e.anyPayable ? M.formatMoney(e.totalPaise) : "—";
    if (e.draft) {
      totalSub.textContent = "DRAFT — " + (e.reasons.join(" ") || "confirm every rate against the current tariff.");
    } else {
      totalSub.textContent = "Total of the rates you confirmed. Still your figures, not a quote from the societies.";
    }
  }

  // Letters are generated on demand; "today" is taken at the click (not page load).
  function renderLetters() {
    lettersBox.textContent = "";
    if (!assessment || !assessment.musicPlayed) {
      lettersBox.appendChild(el("div", { class: "empty", text: "No music is played here, so there is no society to apply to. Tick the music you play above first." }));
      return;
    }
    var venue = {
      venueType: q.venueType.value,
      name: ($("v-name").value || "").trim(),
      address: ($("v-address").value || "").trim(),
      contact: ($("v-contact").value || "").trim(),
      date: new Date().toISOString().slice(0, 10)
    };
    M.tariffRows(assessment).forEach(function (v) {
      var txt = M.draftLetter(v.key, venue);
      var block = el("div", { class: "letter" });
      block.appendChild(el("h3", { text: "To " + v.society }));
      var pre = el("pre", { tabindex: "0" });
      pre.textContent = txt;
      block.appendChild(pre);
      var copy = el("button", { class: "btn ghost", type: "button", text: "Copy this letter" });
      copy.addEventListener("click", function () {
        var ta = el("textarea");
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy this letter"; }, 1500); } catch (e) {}
        document.body.removeChild(ta);
      });
      block.appendChild(el("div", { class: "btnrow" }, [copy]));
      lettersBox.appendChild(block);
    });
  }

  // Changing the questionnaire invalidates the estimate rates and the letters:
  // rebuild the dependent sections so a stale figure can never carry over.
  function onAnswersChanged() {
    renderVerdicts();
    renderEstimate();
    lettersBox.textContent = "";
  }

  [q.venueType, q.recorded, q.live, q.ownOnly].forEach(function (n) {
    n.addEventListener(n.tagName === "SELECT" ? "change" : "change", onAnswersChanged);
  });
  $("draft").addEventListener("click", renderLetters);
  $("print").addEventListener("click", function () { window.print(); });

  onAnswersChanged();
})();
