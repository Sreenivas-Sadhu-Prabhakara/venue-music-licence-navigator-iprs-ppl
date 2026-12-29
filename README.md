# Venue Music-Licence Navigator (IPRS / PPL / Novex)

A free, single-page tool that helps a venue in India work out **which music licences it
needs**, estimate the tariff from rates it confirms, and draft the application letters.
Part of the **Open MSME** family of free, open-source tools for micro and small businesses
in India and the Philippines.

## What it does

Answer a few questions about your venue and the music you play. The tool then:

1. **Names the licences that apply** and shows the rule behind each one:
   - **IPRS** — for the musical work (the tune) and the lyrics;
   - a **sound-recording licence** — for the released track itself (PPL India is the
     registered copyright society for sound recordings);
   - **Novex / RMPL** — flagged as a **disputed** claim, never as "required".
2. **Estimates the tariff** — but invents no fee. You open each society's own tariff page
   (linked in the tool), read the rate for a venue of your kind, and enter it. The total is
   the tool's arithmetic on *your* figures and stays a **draft** until you confirm each rate.
3. **Drafts the application letters** — one per applicable society, clearly stamped as the
   tool's own working draft, not an official form.

Nothing is sent anywhere and nothing leaves your browser. There is no account and no server.

## Who it's for

Banquet halls, resorts and hotels, restaurants, cafes and bars, and event / wedding
organisers who play recorded or live music in public in India and keep getting notices from
music-licensing bodies without a clear picture of who to pay.

## The named rules it implements

Section numbers, the PPL registration date and the Novex/RMPL dispute are shown in the tool
as citations to verify — not as settled fact. No tariff amount is built in.

| What the tool relies on | Rule / fact | Source | As of |
|---|---|---|---|
| Public performance / communication of a work is the owner's right | Copyright Act, 1957, **s.14** | https://copyright.gov.in/ | accessed 2026-12-29 |
| Only a **registered copyright society** may issue licences | Copyright Act, 1957, **s.33** | https://copyright.gov.in/ | accessed 2026-12-29 |
| Playing a work in public without permission is infringement | Copyright Act, 1957, **s.51** | https://copyright.gov.in/ | accessed 2026-12-29 |
| IPRS is the registered society for musical + literary works | s.33 | https://ssrana.in/articles/music-licensing-in-india-ppl-iprs-novex-and-what-the-2025-26-rulings-mean-for-restaurants-hotels-and-venues/ | accessed 2026-12-29 |
| **PPL India registered as a copyright society for sound recordings on 11 June 2026** | s.33(3) | https://www.cyrilshroff.com/wp-content/uploads/2026/06/Client-Alert-PPL-re-registered-as-copyright-society-2.pdf | law-firm client alert, 19 June 2026 (single source) |
| Novex is **not** a registered society; courts divided on its right to license; RMPL status unclear | — (disputed) | https://ssrana.in/articles/music-licensing-in-india-ppl-iprs-novex-and-what-the-2025-26-rulings-mean-for-restaurants-hotels-and-venues/ | accessed 2026-12-29 |
| Current IPRS / PPL / Novex tariffs | **not reproduced here** — user enters from the official pages | iprs.org · pplindia.org/tariff · novex.in | — |

The PPL registration fact rests on a single law-firm source and a related rates dispute was
still before the Supreme Court when this was checked; the tool labels it accordingly. Confirm
the current position with each society (or a lawyer) before paying.

## Install and run

A static page — no build step, no dependencies, no network calls. Serve the folder:

```sh
python3 -m http.server 8385
```

Then open <http://localhost:8385/>. You can also open `index.html` directly.

Run the tests:

```sh
node --test
```

## Scope and accuracy — what it does NOT do

- It is **not legal advice and not a licence**, and it cannot make you compliant — only the
  societies grant a licence.
- It does **not** reproduce any tariff. Fees change and are set by the societies; you enter
  them yourself from the official pages, and the estimate is explicitly your own figures.
- It does **not** check which specific songs or recordings are in a society's repertoire. The
  "only our own works" answer is treated as something you must verify, not confirm.
- It cannot resolve the **Novex / RMPL** legal dispute or confirm RMPL's status; it only flags
  it so you ask the right question.
- The application letters are the tool's **own wording**, not prescribed forms. Check each
  society's current application process before sending.
- It covers **India** (Copyright Act, 1957) only.

MIT licensed.
