import test from 'node:test';
import assert from 'node:assert';
import { sortVideo } from './classify.mjs';
const events = [['pro-worlds', 'pro worlds,pro world championship'], ['us-womens', "uswdgc,women's disc golf championship"], ['throw-pink', 'throw pink'], ['usdgc', 'usdgc,united states disc golf championship'], ['mvp-open', 'mvp open'], ['otb-open', 'otb open']]
  .map(([slug, m]) => ({ slug, name: slug, match: m.split(',') }));
const is = (title, want) => { const c = sortVideo({ title }, events, '2026'); assert.deepEqual(c && [c.slug, c.division, c.round, c.kind], want, title); };
test('titles are sorted into event, division, round and kind', () => {
  is('Round 4 | FPO | 2026 PDGA Pro World Championships', ['pro-worlds', 'FPO', 4, 'Full round']);
  is('2026 USDGC | MPO FINALB9 | A, B, C, D | Jomez Disc Golf', ['usdgc', 'MPO', 'Final', 'Back 9']);
  is("Round 1 Highlights | 2026 Throw Pink Women's Disc Golf Championship", ['throw-pink', 'FPO', 1, 'Highlights']);
  is("Final Round | 2026 United States Women's Disc Golf Championship", ['us-womens', 'FPO', 'Final', 'Full round']);
  is('Round 1 | MPO | 2026 MVP Open x OTB', ['mvp-open', 'MPO', 1, 'Full round']);
  is('2026 PDGA Masters Disc Golf World Championships | FINALB9 | A, B, C | FP40', ['pdga-masters-disc-golf-world-championships', 'FP40', 'Final', 'Back 9']);
  is('ARP | 2026 PLAYA LUCIA OPEN | R1:F9 | A : B : C : D | MPO FEAT. CARD', ['playa-lucia-open', 'MPO', 1, 'Front 9']);
  is('2026 Doubles Championship @ The Preserve |FPOFINALB9| A/B, C/D', ['doubles-championship-the-preserve', 'FPO', 'Final', 'Back 9']);
  is('2026 PDGA Amateur Disc Golf World Championships | FINALF9 | A, B | FA1', ['pdga-amateur-disc-golf-world-championships', 'FA1', 'Final', 'Front 9']);
  is("A player storms the podium with -13 final round | 2026 USDGC", null);
  is('Uli at Winthrop! | 2026 USDGC | Jomez Practice Round F9', null);
  is('The BEST Disc Golf Rollers of 2026', null);
  is('2025 Philadelphia Disc Golf Open | FINALB9 | A, B', null);
});
