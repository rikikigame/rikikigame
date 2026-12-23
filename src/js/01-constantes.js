/* ===================== constants ===================== */
// Heure commune à tous les appareils : en ligne, on corrige l'horloge du téléphone avec celle du serveur Firebase
var prefillCode = '';
// Versionnage sémantique (https://semver.org) : MAJEUR.MINEUR.CORRECTIF
//   MAJEUR   = changement qui casse la compatibilité (données, règles Firebase à recoller avant, anciens clients inutilisables)
//   MINEUR   = nouvelle fonction qui ne casse rien
//   CORRECTIF= correction de bug
// Les anciens numéros entiers (v1 à v79) valent 0.N.0 : toute version 1.x.x est donc « plus récente ».
var APP_VERSION = '1.21.0';
// 1.11.0 : le Mini casino (Casino de Fredo) est d'abord CACHÉ : il n'apparaît qu'avec le lien secret rikikigame.com/#casino (mémorisé sur l'appareil ; #casino-off le recache).
// Pour le montrer à tout le monde : passer CASINO_PUBLIC à true et republier. Un ami peut rejoindre une partie de casino avec le code sans le lien secret.
var CASINO_PUBLIC = true; // 1.12.0 : le casino est ouvert à tout le monde (mettre false pour le recacher : lien secret #casino)
function casinoVisibleWith(hash, stored, isPublic){
  if(isPublic) return { show: true, store: null };
  if(/(^|[#&])casino-off($|&)/.test(hash || '')) return { show: false, store: '0' };
  if(/(^|[#&])casino($|&)/.test(hash || '')) return { show: true, store: '1' };
  return { show: stored === '1', store: null };
}
function casinoVisible(){
  try{
    var r = casinoVisibleWith(location.hash, localStorage.getItem('rikiki_casino'), CASINO_PUBLIC);
    if(r.store !== null) localStorage.setItem('rikiki_casino', r.store);
    return r.show;
  }catch(e){ return CASINO_PUBLIC; }
}
// 1.20.0 : habillage de saison, automatique chaque année (heure de Bruxelles, UTC+1 en hiver) : 'noel' du 1er décembre au 6 janvier, 'hiver' du 7 janvier à fin février, '' sinon
function seasonAt(ms){
  var d = new Date(ms + 3600000), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  if(m === 12 || (m === 1 && day <= 6)) return 'noel';
  return m <= 2 ? 'hiver' : '';
}
var SEASON = seasonAt(Date.now());
function parseVersion(s){
  s = String(s==null ? '' : s).trim();
  var m = s.match(/^(\d+)\.(\d+)\.(\d+)/);
  if(m) return [+m[1], +m[2], +m[3]];
  var n = parseInt(s, 10);
  return isNaN(n) ? [0, 0, 0] : [0, n, 0];
}
function versionIsNewer(a, b){ // vrai si la version a est strictement plus récente que b
  var x = parseVersion(a), y = parseVersion(b);
  for(var i=0; i<3; i++){ if(x[i] !== y[i]) return x[i] > y[i]; }
  return false;
}
// 1.7.1 : vrai si un joueur tourne sur une version plus ANCIENNE que la mienne (avant, la comparaison se faisait avec Number(), qui échoue sur « 1.7.0 » : tout le monde était signalé).
function playerIsBehind(v){ return versionIsNewer(APP_VERSION, v); }
// 1.8.0 : vrai si cet appareil n'a AUCUNE trace d'une visite précédente (calculé tout au début, avant que le jeu n'écrive quoi que ce soit).
// Sert à ne pas imposer la visite « Nouveautés » aux nouveaux joueurs et à leur proposer la vue table d'office.
var DEVICE_IS_NEW = (function(){
  try{ return !['rikiki_fb_uid','rikiki_fb_name','rikiki_last','rikiki_news_seen','rikiki_profile','rikiki_deck','rikiki_consent','rikiki_tips_seen','rikiki_autoplay','rikiki_sfx','rikiki_table_view'].some(function(k){ return localStorage.getItem(k) !== null; }); }catch(e){ return false; }
})();
var serverOffset = 0;
function nowMs(){ return Date.now() + serverOffset; }
// Moment où CET appareil a vu la fin d'un pli : les pauses (pli affiché, entracte entre manches)
// se chronomètrent à partir de là, quelle que soit l'heure du téléphone qui a joué la carte.
var seenTimes = {};
function lastTrickAt(g){
  if(!g || !g.lastTrick || !g.lastTrick.at) return 0;
  var k = (g.code||'')+'|'+g.dealSeed+'|'+g.lastTrick.at+'|'+g.lastTrick.winnerId;
  if(!(k in seenTimes)){
    // l'heure annoncée si elle est plausible (déjà passée, moins de 3 s), sinon l'instant où on la voit
    var now = nowMs(), stated = g.lastTrick.at;
    seenTimes[k] = (stated <= now && now - stated < 3000) ? stated : now;
  }
  return seenTimes[k];
}
var SUITS = ['S','H','D','C'];
var SUIT_SYMBOL = {S:'♠',H:'♥',D:'♦',C:'♣'};
var SUIT_NAME = {S:'Pique',H:'Cœur',D:'Carreau',C:'Trèfle'};
var RED_SUITS = {H:true, D:true};
// ordre d'affichage de la main : rouge / noir / rouge / noir (cœur, trèfle, carreau, pique) pour ne pas confondre les couleurs
// (ne pas toucher à SUITS : l'ordre du paquet sert à refaire et vérifier les donnes)
var HAND_SUIT_ORDER = ['H','C','D','S'];
// v42 : quand une couleur manque, on réordonne les couleurs présentes pour alterner rouge / noir dès que possible
// (ex. cœur, carreau, pique → cœur, pique, carreau) ; à égalité, l'ordre cœur, trèfle, carreau, pique
function handSuitOrder(cards){
  var present = HAND_SUIT_ORDER.filter(function(s){ return cards.some(function(c){ return c.suit===s; }); });
  var best = present, bestScore = -1;
  (function perm(done, rest){
    if(!rest.length){
      var sc = 0; for(var i=1;i<done.length;i++) if(!!RED_SUITS[done[i]] !== !!RED_SUITS[done[i-1]]) sc++;
      if(sc > bestScore){ bestScore = sc; best = done; } // les permutations arrivent dans l'ordre préféré : la 1re meilleure gagne
      return;
    }
    rest.forEach(function(s, i){ perm(done.concat([s]), rest.slice(0,i).concat(rest.slice(i+1))); });
  })([], present);
  return best;
}
var RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
var RANK_VALUE = {}; RANKS.forEach(function(r,i){ RANK_VALUE[r]=i+2; });
var MAX_PLAYERS = 8, MIN_PLAYERS = 2, BJ_MAX_PLAYERS = 5; // 1.11.2 : le blackjack est limité à 5 joueurs (la table en arc de cercle n'en contient pas plus)
function maxPlayersOf(g){ return (g && g.kind === 'blackjack') ? BJ_MAX_PLAYERS : MAX_PLAYERS; }
function seatAngles(n){
  var arr=[]; var step=360/n;
  for(var i=0;i<n;i++){ arr.push(90 - i*step); }
  return arr;
}

