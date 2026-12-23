// Vérifie les airs de Noël (src/js/20b-musique-noel.js) : `node tests/test_musique_noel.mjs`
import fs from 'fs';
import vm from 'vm';
import assert from 'assert';

const src = fs.readFileSync(new URL('../src/js/20b-musique-noel.js', import.meta.url), 'utf8');
const ctx = { document: { addEventListener() {} } }; vm.createContext(ctx);
vm.runInContext(src + ';this.songs=NOEL_SONGS;this.beats=noelSongBeats', ctx);
for (const s of ctx.songs) {
  const n = ctx.beats(s);
  // les airs avec levée finissent un peu avant la dernière barre : on arrondit à la mesure
  assert.equal(Math.ceil((n - s.pickup) / s.meter), s.chords.length, `${s.id} : ${n} temps pour ${s.chords.length} mesures`);
  let pos = -s.pickup;
  for (const [note, dur] of s.notes) {
    assert.ok(note >= 60 && note <= 84 && dur > 0, `${s.id} : note ${note}`);
    if (dur <= s.meter) assert.ok(Math.floor(pos / s.meter) === Math.floor((pos + dur - 0.01) / s.meter), `${s.id} : une note déborde de la mesure au temps ${pos}`);
    pos += dur;
  }
}
console.log(ctx.songs.length + ' airs de Noël : durées et mesures OK');
