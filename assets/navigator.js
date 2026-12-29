/* Venue Music-Licence Navigator (IPRS / PPL / Novex) — Open MSME.
   Pure logic, rule data and letter templates live HERE, in one file.
   No network, no hardcoded tariff amounts. Money in integer paise. */
(function (root) {
  "use strict";

  /* ---- One place for the law, the societies, the sources and the letters ----
     Section numbers and the PPL registration date are annotated with a source
     and a date. They are shown in the UI as citations, not as settled fact the
     user can skip verifying. No tariff amount lives here — those are the user's
     to enter from each society's own page. */

  var ACT = {
    name: "Copyright Act, 1957 (India)",
    s14: "s.14 — copyright includes the owner's exclusive right to perform the work in public and to communicate it to the public",
    s33: "s.33 — the business of issuing licences in copyright works may be carried on only by a registered copyright society",
    s51: "s.51 — communicating or performing a work in public without the owner's or a licensed society's permission is infringement",
    source: "https://copyright.gov.in/",
    sourceDate: "accessed 2026-12-29",
    explainer: "https://ssrana.in/articles/music-licensing-in-india-ppl-iprs-novex-and-what-the-2025-26-rulings-mean-for-restaurants-hotels-and-venues/"
  };

  var SOCIETIES = {
    iprs: {
      key: "iprs",
      name: "IPRS",
      full: "Indian Performing Right Society Ltd (IPRS)",
      covers: "the musical work (the tune) and the literary work (the lyrics)",
      registered: true,
      registeredNote: "IPRS is the registered copyright society (s.33) for musical and literary works.",
      tariff: "https://www.iprs.org/",
      tariffLabel: "iprs.org",
      source: ACT.explainer,
      sourceDate: "accessed 2026-12-29"
    },
    ppl: {
      key: "ppl",
      name: "PPL India",
      full: "Phonographic Performance Ltd (PPL India)",
      covers: "the sound recordings in its repertoire (the released tracks themselves)",
      registered: true,
      registeredNote: "PPL India was registered as a copyright society for sound recordings (s.33(3)) on 11 June 2026, so a demand can no longer be refused on the ground that PPL is unregistered. A related rates dispute was still before the Supreme Court when this was checked.",
      tariff: "https://www.pplindia.org/tariff",
      tariffLabel: "pplindia.org/tariff",
      source: "https://www.cyrilshroff.com/wp-content/uploads/2026/06/Client-Alert-PPL-re-registered-as-copyright-society-2.pdf",
      sourceDate: "law-firm client alert, 19 June 2026 (single source — verify on PPL's own site)"
    },
    novex: {
      key: "novex",
      name: "Novex / RMPL",
      full: "Novex Communications and RMPL (further sound-recording claimants)",
      covers: "sound recordings of certain labels they say they control",
      registered: false,
      disputed: true,
      registeredNote: "Novex is NOT a registered copyright society; courts have divided on whether it may license on an owner/assignee basis. RMPL's status is unclear (sources describe it both as a private company and as a society). Treat any demand as DISPUTED and verify whether the specific tracks you play are in a repertoire they can lawfully license before paying.",
      tariff: "https://www.novex.in/",
      tariffLabel: "novex.in",
      source: ACT.explainer,
      sourceDate: "accessed 2026-12-29"
    }
  };

  var VENUE_TYPES = {
    banquet: "banquet hall / function venue",
    hotel: "hotel or resort",
    restaurant: "restaurant, cafe or bar",
    event: "event / wedding held at a venue",
    retail: "shop or retail space",
    other: "venue"
  };

  /* ---- Money: integer paise, exact. Commas accepted only as well-formed
     thousands separators (Indian 1,00,000 or international 100,000). ---- */

  // Returns { paise } on success or { error, typed } on a malformed figure.
  // Empty string -> { empty: true } (the caller decides what a blank means).
  function parseAmount(raw) {
    if (raw == null) return { empty: true };
    var s = String(raw).trim().replace(/^[₹₱]\s*/, "");
    if (s === "") return { empty: true };
    var intl = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;      // 100,000 or 1,234,567.89
    var indian = /^\d{1,2}(,\d{2})*,\d{3}(\.\d{1,2})?$/; // 1,00,000 or 12,34,567.89
    var plain = /^\d+(\.\d{1,2})?$/;                   // 100000 or 1234.5
    if (!(plain.test(s) || intl.test(s) || indian.test(s))) {
      return { error: "format", typed: String(raw) };
    }
    var clean = s.replace(/,/g, "");
    var parts = clean.split(".");
    var rupees = parseInt(parts[0], 10);
    var frac = parts[1] ? (parts[1] + "00").slice(0, 2) : "00";
    return { paise: rupees * 100 + parseInt(frac, 10) };
  }

  var FMT = {
    INR: new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  };
  function formatMoney(paise) {
    if (typeof paise !== "number" || !isFinite(paise)) return "—";
    var neg = paise < 0;
    var abs = Math.abs(Math.round(paise));
    var txt = "₹" + FMT.INR.format(abs / 100);
    return neg ? "-" + txt : txt;
  }

  /* ---- The licence decision. answers:
     { recorded:boolean, live:boolean, ownOnly:boolean, venueType:string } ---- */

  function assess(answers) {
    var a = answers || {};
    var recorded = !!a.recorded;
    var live = !!a.live;
    var ownOnly = !!a.ownOnly;
    var musicPlayed = recorded || live;
    var verdicts = [];

    // No music at all: an explained non-result, never a reassuring "all clear".
    if (!musicPlayed) {
      return {
        musicPlayed: false,
        verdicts: [],
        headline: "You told us no recorded or live music is played in public here.",
        detail: "Under " + ACT.name + ", " + ACT.s14 + ". A music licence is engaged the moment you play music in public — recorded or live. This answer says that does not happen, so no society licence is identified. If music is ever played (a playlist, a TV, a DJ, a live singer), re-run this.",
        note: null
      };
    }

    // IPRS — the underlying works, engaged by any public music (recorded or live).
    verdicts.push(verdict("iprs",
      ownOnly ? "verify" : "needed",
      "You play music in public" + (recorded && live ? " (recorded and live)" : recorded ? " (recorded)" : " (live)") +
        ". That communicates the underlying musical work and lyrics to the public, which engages IPRS.",
      ownOnly
        ? "You said only your own original compositions are used. If that is genuinely true and none of the works are in IPRS's repertoire, an IPRS licence may not apply — but this tool cannot check repertoire. Confirm with IPRS before relying on this."
        : null,
      [ACT.s14, ACT.s33]));

    // Sound-recording licence — engaged only when recordings are PLAYED.
    if (recorded) {
      verdicts.push(verdict("ppl",
        ownOnly ? "verify" : "needed",
        "You play released sound recordings in public (background music, playlists, a DJ, or relayed TV/radio). The recording itself is a separate copyright from the song, so it needs a separate licence.",
        ownOnly
          ? "You said only your own recordings are played. If none of the recordings are in PPL's (or another society's) repertoire a licence may not apply — verify the specific tracks; this tool cannot."
          : null,
        [ACT.s14, ACT.s33]));

      // Novex / RMPL — always shown as DISPUTED when recordings are played, never "required".
      verdicts.push(verdict("novex",
        "disputed",
        "Novex and RMPL separately claim to license the sound recordings of certain labels. If you play tracks from those labels they may demand a fee IN ADDITION to PPL.",
        SOCIETIES.novex.registeredNote,
        [ACT.s33]));
    } else {
      // Live-only: a sound-recording licence is not engaged by live performance
      // alone. State this as a condition, not a flat "you are clear".
      verdicts.push(verdict("ppl",
        "conditional",
        "You told us no recorded tracks are played — only live performance. A sound-recording licence (PPL / Novex / RMPL) is NOT engaged by live performance on its own.",
        "This changes the moment any recording is played: backing tracks, interval music, a DJ, or a TV/radio relay. Then a sound-recording licence is engaged — re-run this with 'recorded music' ticked.",
        [ACT.s14]));
    }

    return {
      musicPlayed: true,
      verdicts: verdicts,
      headline: "Music played in public engages more than one copyright, so more than one licence can apply.",
      detail: "This is guidance, not a legal opinion, and it does not make you licensed or compliant — only the societies grant a licence. Every row below shows the rule it rests on. Verify each society's current position and tariff before you pay.",
      note: null
    };
  }

  function verdict(key, status, because, caveat, rules) {
    var s = SOCIETIES[key];
    return {
      key: key,
      society: s.name,
      full: s.full,
      covers: s.covers,
      status: status, // needed | verify | disputed | conditional
      label: STATUS_LABEL[status],
      because: because,
      caveat: caveat,
      registeredNote: s.registeredNote,
      rules: rules,
      tariff: s.tariff,
      tariffLabel: s.tariffLabel,
      source: s.source,
      sourceDate: s.sourceDate
    };
  }

  var STATUS_LABEL = {
    needed: "Licence needed",
    verify: "Verify — may apply",
    disputed: "Disputed claim",
    conditional: "Not engaged (as answered)"
  };

  // Which verdicts carry a payable tariff row: needed/verify (not disputed/conditional,
  // though a disputed row can still be included by the user who chooses to).
  function tariffRows(assessment) {
    return assessment.verdicts.filter(function (v) {
      return v.status === "needed" || v.status === "verify" || v.status === "disputed";
    });
  }

  /* ---- Tariff estimate. rows: [{ key, rateText, units, confirmed }].
     Nothing is asserted as "the fee": the figure is the tool's arithmetic on
     numbers the user entered from the official pages, and it stays DRAFT until
     every applicable rate is confirmed against the current tariff. ---- */

  function estimate(rows) {
    var lines = [];
    var totalPaise = 0;
    var reasons = [];
    var anyPayable = false;
    var hasError = false;
    var unconfirmedPayable = false;
    var neededBlank = [];

    (rows || []).forEach(function (r) {
      var society = SOCIETIES[r.key] ? SOCIETIES[r.key].name : r.key;
      var units = Math.max(1, Math.floor(Number(r.units) || 1));
      var parsed = parseAmount(r.rateText);
      var line = { key: r.key, society: society, units: units, confirmed: !!r.confirmed, status: r.status };

      if (parsed.empty) {
        line.state = "blank";
        line.message = "No rate entered — look it up on " + (SOCIETIES[r.key] ? SOCIETIES[r.key].tariffLabel : "the society's page") + ".";
        // A blank row is simply not in the total. Only call it out when it is a
        // licence the venue actually needs (a disputed/optional blank is fine).
        if (r.status === "needed" || r.status === "verify") neededBlank.push(society);
      } else if (parsed.error) {
        line.state = "error";
        hasError = true;
        line.message = 'Could not read "' + parsed.typed + '" as an amount. Use digits with a plain decimal point, e.g. 25000 or 25,000.00.';
      } else {
        anyPayable = true;
        line.ratePaise = parsed.paise;
        line.amountPaise = parsed.paise * units;
        line.state = "ok";
        totalPaise += line.amountPaise;
        if (!r.confirmed) unconfirmedPayable = true;
      }
      lines.push(line);
    });

    if (!anyPayable) reasons.push("No usable rate has been entered yet, so there is no estimate to show.");
    if (hasError) reasons.push("A rate could not be read — fix the highlighted figure before trusting the total.");
    if (unconfirmedPayable) reasons.push("Some rates are not yet confirmed against the society's current tariff. The total is a DRAFT working figure, not a quote.");
    if (neededBlank.length) reasons.push("Needed licence(s) with no rate entered yet, so NOT included in this total: " + neededBlank.join(", ") + ".");

    // "Not a draft" only when every needed rate is present, readable and confirmed.
    var draft = !(anyPayable && !hasError && !unconfirmedPayable && neededBlank.length === 0);

    return {
      lines: lines,
      totalPaise: totalPaise,
      anyPayable: anyPayable,
      draft: draft,
      reasons: reasons
    };
  }

  /* ---- Application letters. ONE template. Clearly the tool's own draft, not a
     prescribed form. date is captured by the caller at the moment of drafting. ---- */

  function draftLetter(key, venue) {
    var s = SOCIETIES[key];
    var v = venue || {};
    var typeLabel = VENUE_TYPES[v.venueType] || VENUE_TYPES.other;
    var name = v.name || "[your venue's name]";
    var address = v.address || "[venue address]";
    var contact = v.contact || "[name, phone, email]";
    var date = v.date || "[date]";

    var L = [];
    L.push("[WORKING DRAFT — this is NOT an official application form.]");
    L.push("Check " + s.name + "'s current application process and form on " + s.tariffLabel + " before sending. The wording below is this tool's own, not a prescribed layout.");
    if (s.disputed) {
      L.push("[" + s.name + "'s right to license is legally disputed — send this only if you have decided to engage with their claim.]");
    }
    L.push("");
    L.push("Date: " + date);
    L.push("");
    L.push("To: The Licensing Department");
    L.push(s.full);
    L.push("");
    L.push("Subject: Enquiry and application for a public-performance music licence");
    L.push("");
    L.push("Dear Sir/Madam,");
    L.push("");
    L.push("We operate " + name + ", a " + typeLabel + ", located at " + address + ".");
    L.push("Music is played at this venue in the course of business, which we understand communicates protected works to the public under the Copyright Act, 1957.");
    L.push("We wish to obtain the appropriate licence from " + s.name + " covering " + s.covers + ".");
    L.push("Please confirm the current applicable tariff for a venue of this kind, the period covered, and the documents and declarations you require.");
    L.push("");
    L.push("Contact: " + contact);
    L.push("");
    L.push("Yours faithfully,");
    L.push(name);
    return L.join("\n");
  }

  var API = {
    ACT: ACT,
    SOCIETIES: SOCIETIES,
    VENUE_TYPES: VENUE_TYPES,
    STATUS_LABEL: STATUS_LABEL,
    parseAmount: parseAmount,
    formatMoney: formatMoney,
    assess: assess,
    tariffRows: tariffRows,
    estimate: estimate,
    draftLetter: draftLetter
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  root.MLN = API;
})(typeof window !== "undefined" ? window : globalThis);
