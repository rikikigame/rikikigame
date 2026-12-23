/* ===================== 1.20.0 : musique et grelots de Noël (synthétisés, aucun fichier son) =====================
   Airs traditionnels, tous dans le domaine public : Vive le vent / Jingle Bells (1857), We Wish You a Merry Christmas, Deck the Halls, Douce nuit (1818).
   Boîte à musique, basse douce et grelots. Jouée avec le paquet Noël pendant la saison 'noel' ; en 'hiver', le jazz habituel revient (musicBeat). */
// mélodie : [note MIDI, durée en temps] ; chords : une basse d'accord par mesure ; pickup : temps joués avant la première mesure
var NOEL_G = [55,59,62], NOEL_C = [48,60,64], NOEL_D = [50,57,66], NOEL_A = [45,61,64], NOEL_EM = [52,59,67];
var NOEL_SONGS = (function(){
  var G = NOEL_G, C = NOEL_C, D = NOEL_D, A = NOEL_A, Em = NOEL_EM;
  var jb = [[71,1],[71,1],[71,2],[71,1],[71,1],[71,2],[71,1],[74,1],[67,1.5],[69,0.5],[71,4],[72,1],[72,1],[72,1.5],[72,0.5],[72,1],[71,1],[71,1],[71,0.5],[71,0.5]];
  var dh = [[74,1.5],[72,0.5],[71,1],[69,1],[67,1],[69,1],[71,1],[67,1]], dhEnd = [[69,0.5],[71,0.5],[72,0.5],[69,0.5],[71,1.5],[69,0.5],[67,1],[66,1],[67,2]], dhA = dh.concat(dhEnd);
  return [
    { id:'vive-le-vent', bpm:172, meter:4, pickup:0, chords:[G,G,G,G,C,G,A,D,G,G,G,G,C,G,D,G],
      notes: jb.concat([[71,1],[69,1],[69,1],[71,1],[69,2],[74,2]], jb, [[74,1],[74,1],[72,1],[69,1],[67,4]]) },
    { id:'we-wish-you', bpm:150, meter:3, pickup:1, chords:[G,C,A,D,G,Em,D,G,G,D,A,D,G,G,D,G],
      notes: [[62,1],[67,1],[67,0.5],[69,0.5],[67,0.5],[66,0.5],[64,1],[64,1],[64,1],[69,1],[69,0.5],[71,0.5],[69,0.5],[67,0.5],[66,1],[62,1],[62,1],[71,1],[71,0.5],[72,0.5],[71,0.5],[69,0.5],[67,1],[64,1],[62,0.5],[62,0.5],[64,1],[69,1],[66,1],[67,2],
        [62,1],[67,1],[67,1],[67,1],[66,2],[66,1],[67,1],[66,1],[64,1],[62,2],[69,1],[71,1],[69,1],[67,1],[74,1],[62,1],[62,0.5],[62,0.5],[64,1],[69,1],[66,1],[67,2]] },
    { id:'deck-the-halls', bpm:144, meter:4, pickup:0, chords:[G,G,D,G,G,G,D,G,D,G,A,D,G,G,C,G],
      notes: dhA.concat(dhA, [[69,1.5],[71,0.5],[72,1],[69,1],[71,1.5],[72,0.5],[74,1],[69,1],[71,0.5],[73,0.5],[74,1],[76,0.5],[78,0.5],[79,1],[78,1],[76,1],[74,2]], dh, [[76,0.5],[76,0.5],[76,0.5],[76,0.5],[74,1.5],[72,0.5],[71,1],[69,1],[67,2]]) },
    { id:'douce-nuit', bpm:92, meter:3, pickup:0, chords:[G,G,G,G,D,D,G,G,C,C,G,G,C,C,G,G,D,D,G,G,G,D,G,G],
      notes: [[74,1.5],[76,0.5],[74,1],[71,3],[74,1.5],[76,0.5],[74,1],[71,3],[81,2],[81,1],[78,3],[79,2],[79,1],[74,3],
        [76,2],[76,1],[79,1.5],[78,0.5],[76,1],[74,1.5],[76,0.5],[74,1],[71,3],[76,2],[76,1],[79,1.5],[78,0.5],[76,1],[74,1.5],[76,0.5],[74,1],[71,3],
        [81,2],[81,1],[84,1.5],[81,0.5],[78,1],[79,3],[83,3],[79,1],[74,1],[71,1],[74,1.5],[72,0.5],[69,1],[67,6]] }
  ];
})();
var NOEL_REST = 4; // temps de silence entre deux airs
var noelSong = 0, noelBeat = 0;
function noelSongBeats(s){ return s.notes.reduce(function(sum, n){ return sum + n[1]; }, 0); }
function noelMusicOn(){ return deckTheme==='noel' && SEASON==='noel'; }
function noelBpm(){ return NOEL_SONGS[noelSong].bpm; }
function noelMusicBox(t, m, vol){ // lamelle de boîte à musique : fondamentale et partiels brefs
  [[1, 1, 1.5], [4, 0.22, 0.5], [9.8, 0.05, 0.16]].forEach(function(p){
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = midiHz(m) * p[0];
    sndEnv(g.gain, t, vol * p[1], 0.004, p[2]); sndChain([o, g, musicBus]); o.start(t); o.stop(t + p[2] + 0.05);
  });
}
function noelJingle(t, vol, bus){ // un coup de grelots
  var g = audioCtx.createGain(); sndEnv(g.gain, t, vol, 0.004, 0.13); sndChain([sndNoise(t, 0.16), sndFilter('bandpass', 8200, 3), g, bus]);
  [5200, 6350, 7480].forEach(function(f){ var o = audioCtx.createOscillator(), og = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = f; sndEnv(og.gain, t, vol * 0.16, 0.003, 0.18); sndChain([o, og, bus]); o.start(t); o.stop(t + 0.25); });
}
function sfxSleighBells(t){ for(var i = 0; i < 3; i++) sleighBell(t + i * SLEIGH_TI_S, 0.09, sfxBus); } // quand on coupe
function musicBeatNoel(t){ // appelé à chaque temps : joue les notes qui commencent dans ce temps
  if(musicStep === 0){ noelSong = 0; noelBeat = 0; }
  if(noelBeat >= noelSongBeats(NOEL_SONGS[noelSong]) + NOEL_REST){ noelSong = (noelSong + 1) % NOEL_SONGS.length; noelBeat = 0; }
  var s = NOEL_SONGS[noelSong], beat = 60 / s.bpm, pos = 0, calm = s.id === 'douce-nuit';
  s.notes.forEach(function(n){
    if(pos >= noelBeat && pos < noelBeat + 1) noelMusicBox(t + (pos - noelBeat) * beat, n[0] + 12, 0.13);
    pos += n[1];
  });
  var inBar = noelBeat - s.pickup, chord = inBar >= 0 ? s.chords[Math.floor(inBar / s.meter)] : null, b = inBar % s.meter;
  if(chord){
    if(b === 0) musicBass(t, chord[0], beat * (s.meter - 0.4), 0.2);
    else if(calm || s.meter === 3 || b === 2) chord.slice(1).forEach(function(m){ noelMusicBox(t, m, 0.035); });
    if(!calm) noelJingle(t, b === 0 ? 0.05 : 0.03, musicBus);
  }
  noelBeat++; musicStep++;
}
/* ---- clochettes « ti-ti-ti » quand on coupe ---- */
var SLEIGH_TI_S = 0.19;
var SLEIGH_NOTE = 86; // ré aigu : dans la tonalité (sol) de tous les airs de Noël
function sleighBell(t, vol, bus){ // clochette ronde et douce : une note pure, un soupçon d'octave, attaque adoucie, aigus filtrés (pas de bruit ni de partiels métalliques)
  var lp = sndFilter('lowpass', 2600, 0.5); lp.connect(bus);
  [[1, 1, 0.34], [2, 0.12, 0.16]].forEach(function(p){
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = midiHz(SLEIGH_NOTE) * p[0];
    sndEnv(g.gain, t, vol * p[1], 0.012, p[2]); sndChain([o, g, lp]); o.start(t); o.stop(t + p[2] + 0.05);
  });
}
/* ---- 1.22.1 : grelots des rennes pendant la traversée du traîneau (au trot, de gauche à droite, plus forts au milieu) ----
   Chaque pas est une poignée de petits grains aigus, calculés une seule fois (4 variantes) puis rejoués : léger pour les téléphones. */
var SLEIGH_PASS_S = 13; // durée de la traversée (voir nlFly dans style.css)
var reinTimer = null, reinSteps = null, reinCount = 0;
function reinBuffers(){
  if(reinSteps && reinSteps.rate === audioCtx.sampleRate) return reinSteps;
  var rate = audioCtx.sampleRate, n = Math.floor(rate * 0.4); reinSteps = []; reinSteps.rate = rate;
  for(var v = 0; v < 4; v++){
    var buf = audioCtx.createBuffer(1, n, rate), d = buf.getChannelData(0), peak = 0, i, k;
    for(k = 0; k < 16; k++){
      var start = Math.floor(Math.random() * 0.055 * rate), f = 2900 + Math.random() * 2300, vol = 0.4 + Math.random() * 0.6, dec = 0.03 + Math.random() * 0.035, ph = Math.random() * 6.28;
      for(i = 0; start + i < n; i++){ var x = i / rate; d[start + i] += vol * Math.min(1, x / 0.004) * Math.exp(-x / dec) * (Math.sin(6.2832 * f * x + ph) + 0.04 * Math.sin(12.5664 * f * x)); }
    }
    for(i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    for(i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (rate * 0.03)) / peak; // même niveau pour chaque variante, fin sans clic
    reinSteps.push(buf);
  }
  return reinSteps;
}
function reinVolume(x){ return 0.025 + 0.075 * Math.sin(Math.PI * Math.max(0, Math.min(1, x))); } // x : avancement de la traversée, de 0 à 1
function reinStep(t, x, n, bus){ // un pas du trot ; un sur deux est plus léger
  var src = audioCtx.createBufferSource(), g = audioCtx.createGain(), nodes = [src, g], b = reinBuffers();
  src.buffer = b[Math.floor(Math.random() * b.length)]; g.gain.value = reinVolume(x) * (n % 2 ? 0.5 : 1);
  if(audioCtx.createStereoPanner){ var p = audioCtx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, x * 1.6 - 0.8)); nodes.push(p); }
  nodes.push(bus); sndChain(nodes); src.start(t); reinCount++;
}
function reinPass(){
  clearInterval(reinTimer);
  var began = Date.now(), next = 0, n = 0;
  reinTimer = setInterval(function(){
    var x = (Date.now() - began) / 1000 / SLEIGH_PASS_S;
    if(x >= 1 || !document.getElementById('noel-fx')){ clearInterval(reinTimer); return; }
    if(x < 0.1 || screen !== 'entry' || !sfxOn || document.hidden || !audioReady()){ next = 0; return; } // encore hors de l'écran, pas à l'accueil, ou bruitages coupés
    var now = audioCtx.currentTime, synced = musicTimer && noelMusicOn(), step = synced ? 30 / noelBpm() : 0.23;
    while(step > 0.34) step /= 2;
    if(next < now) next = synced ? Math.max(now + 0.03, musicNext) : now + 0.03; // calé sur le temps de la musique
    while(next < now + 0.5){ reinStep(next, x + (next - now) / SLEIGH_PASS_S, n++, sfxBus); next += step; }
  }, 200);
}
['animationstart', 'animationiteration'].forEach(function(n){ document.addEventListener(n, function(e){ if(e.animationName === 'nlFly') reinPass(); }); });
