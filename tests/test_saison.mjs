// Tests du calendrier des saisons (seasonAt, src/js/01-constantes.js) : `node tests/test_saison.mjs`
import fs from 'fs';
import vm from 'vm';
import assert from 'assert';

const src = fs.readFileSync(new URL('../src/js/01-constantes.js', import.meta.url), 'utf8');
const code = src.match(/function seasonAt[\s\S]*?\n\}/)[0];
const ctx = {}; vm.createContext(ctx); vm.runInContext(code + ';this.f=seasonAt', ctx);
const cas = [
  ['2026-11-30T23:59:00+01:00', ''], ['2026-12-01T00:00:00+01:00', 'noel'], ['2026-12-25T12:00:00+01:00', 'noel'],
  ['2027-01-06T23:59:00+01:00', 'noel'], ['2027-01-07T00:00:00+01:00', 'hiver'], ['2027-02-28T23:59:00+01:00', 'hiver'],
  ['2027-03-01T00:00:00+01:00', ''], ['2027-07-14T12:00:00+02:00', ''], ['2027-12-10T12:00:00+01:00', 'noel'], ['2028-02-29T12:00:00+01:00', 'hiver']
];
cas.forEach(([d, attendu]) => assert.equal(ctx.f(Date.parse(d)), attendu, d));
console.log('saisons : ' + cas.length + ' vérifications OK');

// La crèche (noelCalendar, src/js/06-cartes-noel.js) : Jésus le 25 à minuit, rois mages de plus en plus près, arrivés le 6 janvier
const noel = fs.readFileSync(new URL('../src/js/06-cartes-noel.js', import.meta.url), 'utf8').match(/function noelCalendar[\s\S]*?\n\}/)[0];
vm.runInContext(noel + ';this.c=noelCalendar', ctx);
const jour = (d) => ctx.c(Date.parse(d + '+01:00'));
assert.equal(jour('2026-12-24T23:59:59').born, false); assert.equal(jour('2026-12-25T00:00:00').born, true); assert.equal(jour('2027-01-01T12:00:00').born, true);
assert.equal(jour('2027-12-10T12:00:00').born, false); assert.equal(jour('2026-12-01T00:00:00').way, 0); assert.equal(jour('2027-01-06T12:00:00').way, 1);
let avant = -1;
for (let t = Date.parse('2026-12-01T12:00:00+01:00'); t <= Date.parse('2027-01-06T12:00:00+01:00'); t += 86400000) { const w = ctx.c(t).way; assert.ok(w > avant && w <= 1, new Date(t).toISOString()); avant = w; }
console.log('crèche : calendrier OK');
