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
