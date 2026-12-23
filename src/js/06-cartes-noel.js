/* ===================== 1.20.0 : thème « Noël » puis « Hiver » (dessins SVG générés dans le code) =====================
   Un seul paquet (deckTheme === 'noel'), deux habillages selon la date (seasonAt, 01-constantes.js) :
   - Noël (1er décembre → 6 janvier) : rouge et vert sapin, neige, guirlande, sapins décorés, cadeaux, traîneau qui traverse le ciel ;
   - Hiver (7 janvier → fin février) : bleu nuit, neige et sapins enneigés, sans père Noël ni cadeaux.
   Mêmes personnages que le Café Jacquet : Albert en père Noël, Monique en bonnet rouge, Fredo en lutin.
   Chargé après 06-cartes-cafe.js (il réutilise cafeAlbert, cafeDame, cafeFredo, cafeUri, CAFE_SUIT_PATH). */
var NOEL_WINTER = SEASON === 'hiver';
var NOEL_NEON = { K:'', J:'', Q:'' }; // pas d'enseigne : la guirlande prend sa place

// ---- cartes ----
function noelHat(dy, base, shade, pom){ // bonnet : cône qui retombe à droite, bord en fourrure, pompon
  return '<g transform="translate(0 '+dy+')"><path d="M44 62C46 18 78-14 116-10c34 4 50 34 50 68-10-14-20-22-32-24l8 28z" fill="'+base+'"/>'
    + '<path d="M116-10c34 4 50 34 50 68-10-14-20-22-32-24-2-16-8-32-18-44z" fill="'+shade+'"/>'
    + '<circle cx="163" cy="62" r="13" fill="'+pom+'"/>'
    + '<rect x="36" y="48" width="124" height="24" rx="12" fill="#FFFFFF"/><path d="M44 66c30 5 78 5 108 0" stroke="#D5DEE8" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
}
var NOEL_BEARD = '<path fill-rule="evenodd" d="M50 112c4 14 14 20 26 18 10-2 16-6 24-6s14 4 24 6c12 2 22-4 26-18 8 40-14 84-50 90-36-6-58-50-50-90zM72 138c13 18 43 18 56 0z" fill="#FFFFFF"/>'
  + '<path d="M64 160c6 14 14 22 24 28M136 160c-6 14-14 22-24 28M100 164v28" stroke="#D5DEE8" stroke-width="3" fill="none" stroke-linecap="round"/>';
function noelDress(svg, extra){ return svg.replace('</svg></g>', extra + '</svg></g>'); } // ajoute le déguisement dans le portrait (repère 200 × 240)
function noelArt(card){
  var s = card.suit, red = NOEL_WINTER ? ['#2F6FB5','#235489'] : ['#D0202E','#9E1420'], green = NOEL_WINTER ? ['#5B7FA6','#456384'] : ['#1F8A4C','#156237'];
  if(card.rank==='K') return cafeUri(noelDress(cafeAlbert(s), (NOEL_WINTER ? '' : NOEL_BEARD) + noelHat(0, red[0], red[1], '#FFFFFF')));
  if(card.rank==='Q') return cafeUri(noelDress(cafeDame(s), noelHat(-2, red[0], red[1], '#FFFFFF')));
  if(card.rank==='J') return cafeUri(noelDress(cafeFredo(s), noelHat(-4, green[0], green[1], NOEL_WINTER ? '#FFFFFF' : '#E8B83A')));
  return s+card.rank==='SA' ? cafeUri(noelAceSpade()) : null;
}
function noelFlake(x, y, r, color, w){
  var d = ''; for(var i=0;i<6;i++) d += '<path transform="rotate('+(i*60)+')" d="M0 0V-10M0-6l-3-3M0-6l3-3"/>';
  return '<g transform="translate('+x+' '+y+') scale('+(r/10)+')" stroke="'+color+'" stroke-width="'+(w||1.6)+'" stroke-linecap="round" fill="none">'+d+'</g>';
}
function noelWall(){ // mur de briques et guirlande lumineuse
  var c = NOEL_WINTER ? ['#24508C','#163258'] : ['#8E1B28','#5A0E18'], bulbs = ['#FFD35A','#5BD48A','#7CC4FF','#FF7A6E'], h = '';
  for(var i=0;i<7;i++) h += '<circle cx="'+(35+i*11.6)+'" cy="'+(i%2 ? 35 : 31)+'" r="2.3" fill="'+bulbs[i%4]+'"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 196"><defs><pattern id="nlW" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="'+c[0]+'"/><path d="M0 0.8H40M0 10H40M0 19.2H40M10 0V10M30 10V20" stroke="'+c[1]+'" stroke-width="1.6"/></pattern></defs>'
    + '<rect width="140" height="196" fill="#FBF7F0"/><rect x="30" y="22" width="80" height="152" rx="16" fill="url(#nlW)"/>'
    + '<path d="M30 28q12 8 23 3t23 2 34-3" stroke="#12351F" stroke-width="1.4" fill="none"/>'+h+'</svg>';
}
function noelBack(){ // dos : flocons sur fond rouge (ou bleu), double filet doré ; « Rikiki » est posé par le CSS
  var c = NOEL_WINTER ? ['#1F4F8F','#12305C'] : ['#B51A28','#7C0F1A'], f = '';
  [[30,30,10],[70,22,7],[110,34,10],[22,72,7],[118,76,7],[24,126,8],[116,124,8],[34,166,10],[72,174,7],[108,164,10]].forEach(function(p){ f += noelFlake(p[0], p[1], p[2], '#FFFFFF', 1.4); });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 196"><defs><radialGradient id="nlB"><stop offset="0" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[1]+'"/></radialGradient></defs>'
    + '<rect width="140" height="196" fill="url(#nlB)"/><rect x="6" y="6" width="128" height="184" rx="8" fill="none" stroke="#E8C66A" stroke-width="1.6"/><rect x="10" y="10" width="120" height="176" rx="6" fill="none" stroke="#E8C66A" stroke-width="0.6"/><g opacity="0.8">'+f+'</g></svg>';
}
function noelAceSpade(){ // as de pique : un grand pique décoré comme un sapin
  var c = NOEL_WINTER ? ['#0F2444','#2E6CB0','#CFE6FF'] : ['#4A0A14','#1C7A43','#E8C66A'], b = '';
  [[56,96,'#FFD35A'],[84,82,'#E5485C'],[70,112,'#7CC4FF'],[46,116,'#E5485C'],[95,108,'#FFD35A'],[62,72,'#E5485C'],[78,58,'#FFD35A']].forEach(function(p){ b += '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="'+(NOEL_WINTER ? '#EAF5FF' : p[2])+'"/>'; });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 196"><rect width="140" height="196" fill="'+c[0]+'"/><rect x="6" y="6" width="128" height="184" rx="9" fill="none" stroke="#E8C66A" stroke-width="1.4"/>'
    + noelFlake(30, 58, 6, '#FFFFFF') + noelFlake(110, 58, 6, '#FFFFFF') + noelFlake(26, 142, 5, '#FFFFFF') + noelFlake(114, 142, 5, '#FFFFFF')
    + '<path transform="translate(14 38) scale(1.12)" d="'+CAFE_SUIT_PATH.S+'" fill="'+c[1]+'" stroke="#E8C66A" stroke-width="2"/>'
    + '<path d="M48 82q22 14 46 0M34 102q36 18 74 0" stroke="'+c[2]+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>'+b
    + '<path transform="translate(70 40)" d="M0-13 3.6-4 13-4 5.6 2 8.4 11 0 5.6-8.4 11-5.6 2-13-4-3.6-4z" fill="#FFD35A" stroke="#8A5A12" stroke-width="1"/>'
    + '<text x="66" y="172" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="800" font-size="6.2" letter-spacing="0" fill="#E8C66A">QUI COUPE GAGNE</text></svg>';
}

// ---- décor ----
function noelGift(x, y, w, h, color, ribbon){ // cadeau posé : (x, y) = coin bas gauche
  return '<g transform="translate('+x+' '+(y-h)+')"><rect width="'+w+'" height="'+h+'" rx="3" fill="'+color+'"/><rect x="'+(w*0.42)+'" width="'+(w*0.16)+'" height="'+h+'" fill="'+ribbon+'"/><rect x="-3" y="0" width="'+(w+6)+'" height="'+(h*0.22)+'" rx="3" fill="'+color+'"/><rect x="-3" y="0" width="'+(w+6)+'" height="'+(h*0.22)+'" rx="3" fill="#000" opacity="0.12"/><rect x="'+(w*0.42)+'" width="'+(w*0.16)+'" height="'+(h*0.22)+'" fill="'+ribbon+'"/>'
    + '<path d="M'+(w/2)+' 0c-4-14-20-14-16-4 2 4 10 4 16 4 6 0 14 0 16-4 4-10-12-10-16 4z" fill="none" stroke="'+ribbon+'" stroke-width="3.4" stroke-linejoin="round"/></g>';
}
function noelFir(x, y, s, deco){ // sapin enneigé : (x, y) = pied du tronc, s = échelle
  var g = NOEL_WINTER ? '#1D4A5C' : '#17603A', d = NOEL_WINTER ? '#163A4A' : '#0F4629', b = '';
  if(deco){
    [[-14,-104,'#FF5A5F'],[10,-96,'#FFD35A'],[-26,-66,'#FFD35A'],[2,-60,'#7CC4FF'],[26,-64,'#FF5A5F'],[-38,-26,'#7CC4FF'],[-10,-22,'#FF5A5F'],[18,-28,'#FFD35A'],[42,-24,'#FF5A5F']].forEach(function(p, i){ b += '<circle class="nl-b'+(i%2)+'" cx="'+p[0]+'" cy="'+p[1]+'" r="4.6" fill="'+p[2]+'"/>'; });
    b += '<path transform="translate(0 -146)" d="M0-13 3.6-4 13-4 5.6 2 8.4 11 0 5.6-8.4 11-5.6 2-13-4-3.6-4z" fill="#FFD35A"/>';
  }
  return '<g transform="translate('+x+' '+y+') scale('+s+')"><rect x="-7" y="-14" width="14" height="16" fill="#5A3A22"/>'
    + '<path d="M0-78 58-10Q0 4-58-10z" fill="'+d+'"/><path d="M0-112 44-50Q0-36-44-50z" fill="'+g+'"/><path d="M0-142 30-88Q0-76-30-88z" fill="'+g+'"/>'
    + '<path d="M0-142 16-113Q8-106 0-112-8-104-16-113zM-44-50-32-67Q-22-52-12-62-4-50 6-60 20-50 32-67L44-50Q0-36-44-50zM-58-10-44-26Q-30-10-16-20 0-6 16-20 30-10 44-26L58-10Q0 4-58-10z" fill="#FFFFFF" opacity="0.92"/>'+b+'</g>';
}
function noelSceneSvg(){ // paysage du bas de l'écran
  var on = !NOEL_WINTER, h = '<path d="M0 190Q200 110 430 170T860 150 1200 180V300H0z" fill="'+(on ? '#C9D6E6' : '#8FB2D6')+'"/>';
  h += noelFir(120, 200, 0.9) + noelFir(300, 178, 0.6) + noelFir(905, 172, 0.6) + noelFir(1080, 190, 0.95);
  h += '<path d="M0 230Q260 170 600 220T1200 214V300H0z" fill="#EDF4FB"/>';
  h += noelFir(470, 236, 1.15, on) + noelFir(735, 238, 1.3, on) + noelFir(210, 236, 1.1, on) + noelFir(985, 238, 1.15, on);
  h += '<path d="M0 262Q300 226 620 254T1200 248V300H0z" fill="#FFFFFF"/>';
  if(on) h += noelGift(536, 268, 40, 34, '#D0202E', '#FFD35A') + noelGift(584, 272, 30, 24, '#2F6FB5', '#FFFFFF') + noelGift(622, 270, 46, 42, '#1F8A4C', '#FFD35A') + noelGift(250, 268, 36, 30, '#1F8A4C', '#FFFFFF') + noelGift(294, 270, 28, 24, '#D0202E', '#FFFFFF') + noelGift(890, 268, 40, 34, '#D0202E', '#FFFFFF') + noelGift(940, 270, 28, 22, '#E8B83A', '#D0202E');
  return '<svg class="nl-scene" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">'+h+'</svg>';
}
function noelDeer(x, y, red){
  return '<g transform="translate('+x+' '+y+')"><g stroke="#6B4022" stroke-width="3.4" stroke-linecap="round" fill="none"><path class="nl-leg" d="M8 20-4 32M12 20 6 35"/><path class="nl-leg b" d="M34 20 46 30M30 20 38 34"/></g>'
    + '<ellipse cx="21" cy="14" rx="18" ry="9" fill="#9A6236"/><path d="M32 12 42-6 50-2 40 18z" fill="#9A6236"/><ellipse cx="50" cy="-6" rx="9" ry="5.6" fill="#A86E40"/>'
    + '<path d="M44-10C40-20 42-24 38-28M42-18 48-25M47-11C48-20 54-22 54-28M50-19 58-21" stroke="#E2C79A" stroke-width="2" fill="none" stroke-linecap="round"/>'
    + '<circle cx="50" cy="-8" r="1.3" fill="#1B120C"/><circle cx="59" cy="-6" r="'+(red ? 3.4 : 2)+'" fill="'+(red ? '#FF3B3B' : '#2A1B12')+'"/><path d="M35 4 43 9" stroke="#D0202E" stroke-width="3.4"/><path d="M3 10-2 5" stroke="#F3E7D3" stroke-width="4" stroke-linecap="round"/></g>';
}
function noelSleighSvg(){ // père Noël et ses trois rennes, vers la droite
  return '<svg viewBox="0 0 360 110"><path d="M96 62Q180 40 330 54" stroke="#E8C66A" stroke-width="1.8" fill="none"/>'
    + noelDeer(140, 50) + noelDeer(210, 46) + noelDeer(282, 48, true)
    // sac de cadeaux, père Noël, traîneau
    + '<path d="M8 62C0 36 14 20 30 22c18 2 24 22 18 42z" fill="#8A5A2E"/><path d="M22 24c4 4 12 4 16 0" stroke="#E8C66A" stroke-width="3" fill="none"/>' + noelGift(8, 28, 14, 12, '#2F6FB5', '#FFD35A')
    + '<path d="M50 72c-2-24 6-34 18-34s20 12 18 34z" fill="#D0202E"/><path d="M76 48 98 58" stroke="#D0202E" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="59" r="4.4" fill="#FFFFFF"/><rect x="50" y="60" width="36" height="5" fill="#1B120C"/>'
    + '<circle cx="70" cy="28" r="10" fill="#F0BE9C"/><path d="M60 28c0 14 6 20 12 20s10-8 9-17c-4 4-8 2-10 0-4 2-8 0-11-3z" fill="#FFFFFF"/><circle cx="74" cy="26" r="1.3" fill="#1B120C"/>'
    + '<path d="M59 22C60 8 72 4 80 10 70 10 82 18 82 22z" fill="#D0202E"/><path d="M62 10C54 8 48 12 46 18" stroke="#D0202E" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="45" cy="20" r="4" fill="#FFFFFF"/><rect x="57" y="19" width="27" height="6" rx="3" fill="#FFFFFF"/>'
    + '<path d="M4 58C2 84 18 90 40 90h48c18 0 24-14 20-30-6 10-14 12-24 12H40C24 72 14 70 4 58z" fill="#B51A28" stroke="#E8C66A" stroke-width="2.4"/>'
    + '<path d="M30 90v10M84 90v10M10 100h96c12 0 16-8 12-16" stroke="#E8C66A" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>';
}
function noelLightsUri(odd){ // guirlande du haut : deux calques (une ampoule sur deux) qui clignotent en alternance
  var cols = odd ? ['#5BD48A','#FF7A6E'] : ['#FFD35A','#7CC4FF'], x = odd ? [75, 175] : [25, 125], y = 17;
  return cafeUri('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40" viewBox="0 0 200 40">'+(odd ? '' : '<path d="M0 4Q50 26 100 4T200 4" transform="translate(0 0)" stroke="#0D2B1A" stroke-width="2.4" fill="none"/>')
    + x.map(function(cx, i){ return '<g><circle cx="'+cx+'" cy="'+y+'" r="11" fill="'+cols[i]+'" opacity="0.25"/><ellipse cx="'+cx+'" cy="'+y+'" rx="4.6" ry="6.4" fill="'+cols[i]+'"/></g>'; }).join('')+'</svg>');
}
function noelCapUri(){ // neige posée sur le haut des tuiles
  return cafeUri('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="16" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 0H160V6C150 6 150 11 142 11S132 7 122 7 112 15 102 15 92 7 82 7 72 10 62 10 54 6 44 6 34 13 24 13 12 6 0 6z" fill="#FFFFFF"/></svg>');
}
var NOEL_FLAKES = 26;
function noelFx(on){ // #noel-bg : paysage, derrière le jeu ; #noel-fx : neige et traîneau, devant l'accueil mais derrière la table en partie (CSS)
  var bg = document.getElementById('noel-bg'), fx = document.getElementById('noel-fx');
  if(!on){ if(bg) bg.remove(); if(fx) fx.remove(); return; }
  if(bg || !document.body) return;
  var h = '<div id="noel-bg" aria-hidden="true">'+(NOEL_WINTER ? '' : '<i class="nl-lights a"></i><i class="nl-lights b"></i>')+noelSceneSvg()+'</div><div id="noel-fx" aria-hidden="true">';
  for(var k=0;k<NOEL_FLAKES;k++){ // position et vitesse fixes (pas de hasard) : 37 et 100 sont premiers entre eux, les flocons se répartissent
    var size = 3 + (k*7)%6, dur = 9 + (k*5)%12;
    h += '<i class="nl-snow'+(k%6===0 ? ' star' : '')+'" style="left:'+((k*37)%100)+'vw;--s:'+size+'px;--dx:'+(((k*13)%14)-7)+'vw;animation-duration:'+dur+'s;animation-delay:-'+((k*3.7)%dur).toFixed(1)+'s;"></i>';
  }
  if(!NOEL_WINTER) h += '<i class="nl-sleigh"><b>'+noelSleighSvg()+'</b></i>'
    + [['#D0202E','#FFD35A'],['#1F8A4C','#FFFFFF'],['#2F6FB5','#FFD35A']].map(function(c, i){ return '<i class="nl-gift g'+i+'"><svg viewBox="-6 -20 52 58">'+noelGift(0, 36, 40, 34, c[0], c[1])+'</svg></i>'; }).join('');
  document.body.insertAdjacentHTML('beforeend', h+'</div>');
}
function noelVars(r){ // images utilisées par le CSS (une seule fois)
  r.setAttribute('data-season', NOEL_WINTER ? 'hiver' : 'noel');
  r.style.setProperty('--noel-back', 'url("'+cafeUri(noelBack())+'")'); r.style.setProperty('--noel-cap', 'url("'+noelCapUri()+'")');
  r.style.setProperty('--noel-lights-a', 'url("'+noelLightsUri(false)+'")'); r.style.setProperty('--noel-lights-b', 'url("'+noelLightsUri(true)+'")');
  r.style.setProperty('--noel-flake', 'url("'+cafeUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+noelFlake(12, 12, 10, '#FFFFFF', 2)+'</svg>')+'")');
}
if(deckTheme==='noel') applyDeckTheme(); // les dessins n'étaient pas encore définis au premier appel
