"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const MLN = require("../assets/navigator.js");

function byKey(verdicts, key) {
  return verdicts.find((v) => v.key === key);
}

/* Mislead 1: under-listing licences / a false "all clear".
   Any public music must flag IPRS; recorded music must also flag a sound-recording
   licence. A no-music answer must be an explained non-result, not a blank all-clear. */
test("recorded music flags both IPRS and a sound-recording licence", () => {
  const r = MLN.assess({ recorded: true, live: false, venueType: "restaurant" });
  assert.equal(r.musicPlayed, true);
  assert.equal(byKey(r.verdicts, "iprs").status, "needed");
  assert.equal(byKey(r.verdicts, "ppl").status, "needed");
});

test("live-only music flags IPRS but marks sound-recording licence not engaged, conditionally", () => {
  const r = MLN.assess({ recorded: false, live: true, venueType: "banquet" });
  assert.equal(byKey(r.verdicts, "iprs").status, "needed");
  const ppl = byKey(r.verdicts, "ppl");
  assert.equal(ppl.status, "conditional");
  // Must not read as a flat clearance: it has to warn what changes it.
  assert.match(ppl.caveat, /recording is played|backing tracks|DJ|TV/i);
});

test("no music is an explained non-result, never a reassuring empty verdict list", () => {
  const r = MLN.assess({ recorded: false, live: false });
  assert.equal(r.musicPlayed, false);
  assert.equal(r.verdicts.length, 0);
  assert.match(r.headline, /no recorded or live music/i);
  assert.match(r.detail, /engaged the moment you play music/i); // says WHY, not "you're fine"
  assert.doesNotMatch(r.headline + r.detail, /no licence needed|you are compliant|all clear/i);
});

/* Mislead 2: Novex presented as an established, required licence. */
test("Novex/RMPL is always marked disputed when recorded music plays, never 'needed'", () => {
  const r = MLN.assess({ recorded: true, live: true, venueType: "hotel" });
  const nx = byKey(r.verdicts, "novex");
  assert.equal(nx.status, "disputed");
  assert.notEqual(nx.status, "needed");
  assert.match(nx.registeredNote, /NOT a registered copyright society|disputed/i);
});

test("Novex is absent when no recordings are played (it only claims recordings)", () => {
  const r = MLN.assess({ recorded: false, live: true });
  assert.equal(byKey(r.verdicts, "novex"), undefined);
});

/* Mislead 3: inventing tariff amounts. No amount ships in the data; the estimate
   stays DRAFT until the user confirms every payable rate. */
test("no tariff amount is hardcoded anywhere in the society data", () => {
  const blob = JSON.stringify(MLN.SOCIETIES) + JSON.stringify(MLN.ACT);
  // No rupee/peso figure baked in; only URLs and section numbers.
  assert.doesNotMatch(blob, /[₹₱]\s?\d/);
});

test("estimate is DRAFT until every payable rate is confirmed", () => {
  const rows = [
    { key: "iprs", rateText: "25000", units: 1, confirmed: true },
    { key: "ppl", rateText: "18000", units: 1, confirmed: false },
  ];
  const e = MLN.estimate(rows);
  assert.equal(e.draft, true);
  assert.equal(e.totalPaise, (25000 + 18000) * 100);
  assert.ok(e.reasons.some((x) => /DRAFT|unconfirmed/i.test(x)));

  rows[1].confirmed = true;
  const e2 = MLN.estimate(rows);
  assert.equal(e2.draft, false);
  assert.equal(e2.reasons.length, 0);
});

test("a blank NEEDED licence is named and excluded, and keeps the total a draft", () => {
  const e = MLN.estimate([
    { key: "iprs", status: "needed", rateText: "25000", units: 1, confirmed: true },
    { key: "ppl", status: "needed", rateText: "", units: 1, confirmed: false },
  ]);
  assert.equal(e.totalPaise, 2500000); // only IPRS counted
  assert.equal(e.draft, true);
  assert.match(e.reasons.join(" "), /PPL India/); // names the missing needed licence
});

test("a blank DISPUTED row does not block a confirmed total", () => {
  const e = MLN.estimate([
    { key: "iprs", status: "needed", rateText: "25000", units: 1, confirmed: true },
    { key: "novex", status: "disputed", rateText: "", units: 1, confirmed: false },
  ]);
  assert.equal(e.draft, false); // Novex left blank is a legitimate choice
  assert.equal(e.totalPaise, 2500000);
});

test("estimate with no usable rate says so, instead of showing a reassuring zero", () => {
  const e = MLN.estimate([{ key: "iprs", rateText: "", units: 1, confirmed: false }]);
  assert.equal(e.anyPayable, false);
  assert.equal(e.draft, true);
  assert.match(e.reasons.join(" "), /no (usable )?rate/i);
});

/* Mislead 4: the drafted letter implying it is an official form. */
test("every drafted letter is stamped a working draft, not an official form", () => {
  ["iprs", "ppl", "novex"].forEach((k) => {
    const txt = MLN.draftLetter(k, { name: "Blue Orchid Banquets", venueType: "banquet", date: "2026-12-29" });
    assert.match(txt, /WORKING DRAFT/);
    assert.match(txt, /NOT an official application form/i);
  });
});

test("a disputed society's letter warns the claim is disputed", () => {
  const txt = MLN.draftLetter("novex", { name: "X", date: "2026-12-29" });
  assert.match(txt, /legally disputed/i);
});

/* Mislead 5: claiming compliance / bare yes-no. Every verdict cites its rule. */
test("every verdict carries at least one Copyright Act rule citation", () => {
  const r = MLN.assess({ recorded: true, live: true });
  for (const v of r.verdicts) {
    assert.ok(Array.isArray(v.rules) && v.rules.length >= 1);
    assert.ok(v.rules.every((x) => /s\.\d+/.test(x)));
  }
});

/* Mislead 6: money / comma / float errors. */
test("amounts parse to exact integer paise", () => {
  assert.equal(MLN.parseAmount("25000").paise, 2500000);
  assert.equal(MLN.parseAmount("1234.5").paise, 123450);
  assert.equal(MLN.parseAmount("0.01").paise, 1);
  assert.equal(MLN.parseAmount("₹ 500").paise, 50000);
});

test("well-formed thousands separators parse; malformed are refused", () => {
  assert.equal(MLN.parseAmount("1,00,000").paise, 10000000);   // Indian grouping
  assert.equal(MLN.parseAmount("100,000").paise, 10000000);    // international grouping
  assert.equal(MLN.parseAmount("12,34,567.89").paise, 123456789);
  // A decimal comma and a misplaced group must be rejected, not silently mangled.
  assert.equal(MLN.parseAmount("80,50").error, "format");      // not 8050 and not 805000
  assert.equal(MLN.parseAmount("1,5").error, "format");
  assert.equal(MLN.parseAmount("1,0000").error, "format");
  assert.equal(MLN.parseAmount("abc").error, "format");
});

test("blank amount is reported as blank, not as zero", () => {
  assert.equal(MLN.parseAmount("").empty, true);
  assert.equal(MLN.parseAmount("   ").empty, true);
});

test("rate x units is exact in paise (no float drift)", () => {
  const e = MLN.estimate([{ key: "ppl", rateText: "333.33", units: 3, confirmed: true }]);
  assert.equal(e.lines[0].amountPaise, 33333 * 3); // 99999 paise = ₹999.99, exact
  assert.equal(e.totalPaise, 99999);
});

test("formatMoney renders paise as rupees with two decimals", () => {
  assert.equal(MLN.formatMoney(10000000), "₹1,00,000.00"); // 1,00,00,000 paise = ₹1 lakh
  assert.equal(MLN.formatMoney(2500000), "₹25,000.00");
  assert.equal(MLN.formatMoney(1), "₹0.01");
});
