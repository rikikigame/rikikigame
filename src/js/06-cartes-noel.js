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
// 1.22.0 : la crèche suit le calendrier (heure belge, comme seasonAt). Jésus arrive le 25 décembre ; les rois mages, au loin en décembre, avancent chaque jour après Noël et arrivent le 6 janvier (way = 1)
function noelCalendar(ms){
  var d = new Date(ms + 3600000), day = d.getUTCDate(), since = d.getUTCMonth() === 0 ? day + 7 : day - 24; // jours depuis le 24 décembre
  return { born: since >= 1, way: since < 1 ? 0.1 * (day - 1) / 23 : Math.min(1, 0.1 + 0.9 * since / 13) };
}
function noelKing(x, robe, cape, skin, beard, gift){ // un roi mage sur son chameau, vers la gauche ; (x, 0) = sol, dessin de 58 x 74
  return '<g transform="translate('+x+' 0)"><path d="M-14-26V0M-7-26V0M12-26V0M19-26V0" stroke="#B98546" stroke-width="4" stroke-linecap="round"/><path d="M23-34 27-20" stroke="#B98546" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M-17-24C-20-38-10-40-4-46 2-53 8-50 12-43 20-42 25-36 23-24z" fill="#D2A05C"/><path d="M-13-28C-22-24-24-36-24-48" stroke="#D2A05C" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-21-54C-25-57-36-54-36-49S-27-45-21-47z" fill="#D2A05C"/><circle cx="-27" cy="-51" r="1.3" fill="#1B120C"/><path d="M-33-47-24-46" stroke="'+cape+'" stroke-width="1.8"/>'
    + '<path d="M-7-28 13-28 15-41-5-45z" fill="'+cape+'"/><path d="M-6-36C-6-54-2-60 4-60S15-52 15-34z" fill="'+robe+'"/><path d="M6-59C15-58 20-44 20-32L11-34z" fill="'+cape+'"/><path d="M0-50-10-46" stroke="'+robe+'" stroke-width="5" stroke-linecap="round"/><rect x="-16" y="-51" width="7" height="7" rx="1.4" fill="'+gift+'"/>'
    + '<circle cx="3" cy="-65" r="6.4" fill="'+skin+'"/>'+(beard ? '<path d="M-3-64C-3-57 0-56 3-56S9-58 9-64C6-61 0-61-3-64z" fill="'+beard+'"/>' : '')+'<circle cx="0" cy="-66" r="1" fill="#1B120C"/><path d="M-4-69-5-77-1-73 3-79 7-73 11-77 10-69z" fill="#FFD35A"/></g>';
}
function noelKings(way){ // de la colline (loin, petits) jusqu'à droite de la crèche
  var x = 714 + 62 * way, y = 196 + 90 * way, k = 0.42 + 0.42 * way;
  return '<g class="nl-kings" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+k.toFixed(3)+')">'+noelKing(62, '#2C7A6B', '#E0A030', '#8A5636', '', '#F3E7D3')+noelKing(0, '#7A3FA0', '#C9A6E4', '#EDBE9B', '#F4F1EA', '#E8C66A')+noelKing(-62, '#B51A28', '#F0C75A', '#D9A077', '#4A2C18', '#FFD35A')+'</g>';
}
function noelCreche(x, y, s, born){ // 1.22.0 : la crèche (accueil, en décembre) ; (x, y) = milieu du sol, dessin de 240 x 190
  var skin = '#EDBE9B', o = '';
  // étoile, puis étable : fond éclairé, poutres, paille, toit enneigé
  o += '<circle cx="0" cy="-172" r="26" fill="#FFE9A8" opacity="0.28"/><path transform="translate(0 -172)" d="M0-17 4.6-5 17-5 7.2 2.8 11 15 0 7.6-11 15-7.2 2.8-17-5-4.6-5z" fill="#FFD35A"/>';
  o += '<path d="M-98 0V-88L0-140 98-88V0z" fill="#4A2C18"/><path d="M-90-4V-84L0-131 90-84V-4z" fill="#7A4A26"/><ellipse cx="0" cy="-60" rx="82" ry="55" fill="#FFCB6B" opacity="0.42"/><ellipse cx="0" cy="-43" rx="46" ry="38" fill="#FFE6A6" opacity="0.5"/>';
  o += '<path d="M-90-84H90" stroke="#4A2C18" stroke-width="6"/><path d="M-60-84 0-126 60-84M0-126V-84" stroke="#4A2C18" stroke-width="4.5" fill="none"/>';
  // bœuf, derrière la mangeoire
  o += '<g transform="translate(-40 0) scale(1.2)"><path d="M88-2V-36Q88-48 74-48H54Q44-48 44-36V-2h8V-22H80V-2z" fill="#A4622F"/><path d="M36-68Q46-74 57-68L60-48Q54-36 46-36T33-48z" fill="#B26E38"/><path d="M36-66C28-68 26-74 28-79M57-66C65-68 67-74 65-79" stroke="#F1E3C6" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34-62 25-58 34-55zM59-62 68-58 59-55z" fill="#8F5226"/><ellipse cx="46" cy="-42" rx="10" ry="7" fill="#EBC9A8"/><circle cx="42" cy="-42" r="1.5" fill="#5A3A22"/><circle cx="50" cy="-42" r="1.5" fill="#5A3A22"/><circle cx="40" cy="-56" r="2" fill="#1B120C"/><circle cx="53" cy="-56" r="2" fill="#1B120C"/></g>';
  // Joseph debout (bâton, barbe courte), Marie à genoux (voile bleu)
  o += '<g class="nl-joseph"><path d="M84-76V0" stroke="#5A3A22" stroke-width="3.2" stroke-linecap="round"/><path d="M84-76c0-9-11-9-11-2" stroke="#5A3A22" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M46 0C46-28 51-49 62-49S78-28 79 0z" fill="#3F7D5A"/><path d="M53-46C47-28 47-14 48 0H59C56-18 58-34 64-48z" fill="#E9D3A4"/><path d="M50-19 78-17" stroke="#C99A4A" stroke-width="2.6"/><path d="M69-39 82-32" stroke="#3F7D5A" stroke-width="7" stroke-linecap="round"/><circle cx="83" cy="-32" r="3.6" fill="'+skin+'"/>'
    + '<circle cx="61" cy="-62" r="16" fill="none" stroke="#FFE08A" stroke-width="2"/><path d="M50-60C46-78 56-76 62-76S78-76 72-58z" fill="#6B4022"/><circle cx="61" cy="-60" r="10.4" fill="'+skin+'"/><path d="M50.6-59C50.6-51 55-47.6 61-47.6S71.4-51 71.4-59C70-54 66-53.4 61-53.4S52-54 50.6-59z" fill="#8A5A34"/><path d="M50-61C49-74 56-74 61-74S73-74 72-61C70-67 66-69 60-69 55-69 52-67 50-61z" fill="#6B4022"/>'
    + '<path d="M55-61q2 1.7 4 0M63-61q2 1.7 4 0" stroke="#1B120C" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M58.6-56q2.4 1.8 4.8 0" stroke="#A8553F" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="54" cy="-57" r="1.8" fill="#E58F7A" opacity="0.6"/><circle cx="68" cy="-57" r="1.8" fill="#E58F7A" opacity="0.6"/></g>';
  o += '<circle cx="-48" cy="-49" r="16" fill="none" stroke="#FFE08A" stroke-width="2"/><path d="M-78 0C-76-26-66-40-52-40S-30-24-28 0z" fill="#2F6FB5"/><path d="M-50-36C-42-28-36-14-34 0H-48C-46-14-48-26-54-36z" fill="#F6EFE2"/><circle cx="-47" cy="-48" r="9.6" fill="'+skin+'"/><path d="M-38-54C-42-64-62-64-62-46-62-34-66-28-68-20-56-22-52-32-53-42-53-50-48-56-38-54z" fill="#3D82CC"/><path d="M-50-47q2 1.6 4 0M-43-47q2 1.6 3.6 0" stroke="#1B120C" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M-47-43q2 1.6 4 0" stroke="#A8553F" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M-54-26-34-22" stroke="#3D82CC" stroke-width="7" stroke-linecap="round"/><circle cx="-31" cy="-22" r="3.6" fill="'+skin+'"/>';
  // la mangeoire et le petit Jésus
  o += '<path d="M-20-2 20-22M20-2-20-22" stroke="#4A2C18" stroke-width="4.4" stroke-linecap="round"/><path d="M-27-28H29L22-12H-20z" fill="#8A5A2E"/><path d="M-31-27-24-34-18-30-12-36-4-31 4-37 11-31 19-36 24-30 33-28 26-23H-26z" fill="#F0C75A"/>'+(born ? '<circle cx="-13" cy="-37" r="12.5" fill="#FFF1BE" opacity="0.75"/><circle cx="-13" cy="-37" r="12.5" fill="none" stroke="#FFD35A" stroke-width="2"/><path d="M-8-42C6-45 23-38 25-30 14-24-2-25-9-30z" fill="#FFFFFF"/><path d="M0-42 5-26M10-41 14-26" stroke="#D5DEE8" stroke-width="1.8"/><circle cx="-12" cy="-36" r="7.6" fill="'+skin+'"/><path d="M-15.6-36q1.6 1.4 3 0M-10.4-36q1.6 1.4 3 0" stroke="#1B120C" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M-13-32.6q1.6 1.4 3 0" stroke="#A8553F" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M-14-43q2-3 5-1" stroke="#6B4022" stroke-width="1.8" fill="none" stroke-linecap="round"/>' : '');
  // poteaux et toit devant, neige, puis l'âne et le mouton dehors
  o += '<path d="M-94 0V-88M94 0V-88" stroke="#5A3A22" stroke-width="9"/><path d="M-114-80 0-141 114-80" stroke="#5A3A22" stroke-width="10" fill="none" stroke-linejoin="round"/><path d="M-120-82C-116-92-104-94-96-99L0-152 96-99C104-94 116-92 120-82 112-76 104-86 94-84 84-92 74-88 66-98 52-100 46-112 34-114 20-120 12-134 0-134S-20-120-34-114C-46-112-52-100-66-98-74-88-84-92-94-84-104-86-112-76-120-82z" fill="#FFFFFF"/>';
  o += '<g transform="translate(-62 2)"><path d="M-86-2V-34Q-86-46-72-46H-52Q-42-46-42-34V-2h-7V-22H-78V-2z" fill="#8C8A8E"/><path d="M-60-40-52-66-36-62-42-36z" fill="#8C8A8E"/><path d="M-54-64C-62-78-60-88-56-90-50-84-49-74-50-65zM-45-65C-48-78-44-88-39-89-36-82-38-72-41-63z" fill="#77757A"/><path d="M-55-88C-55-80-53-74-51-69M-40-87C-42-80-43-74-43-68" stroke="#E3B9AE" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-56-62Q-46-70-37-62L-28-46Q-28-38-37-39L-53-46z" fill="#97959A"/><ellipse cx="-32" cy="-43" rx="7.4" ry="6" fill="#E9E4DE"/><circle cx="-31" cy="-44" r="1.2" fill="#3B3230"/><circle cx="-44" cy="-56" r="2" fill="#1B120C"/><path d="M-60-60-66-44" stroke="#55535A" stroke-width="4" stroke-linecap="round"/></g>';
  o += '<g transform="translate(108 0)"><path d="M-9-8V1M9-8V1" stroke="#3B3230" stroke-width="3.4" stroke-linecap="round"/><path d="M-17-13a7 7 0 0 1 6-10 8 8 0 0 1 13-2 7 7 0 0 1 11 5 7 7 0 0 1 0 13 8 8 0 0 1-12 1 8 8 0 0 1-12 0 6 6 0 0 1-6-7z" fill="#FBF7EF" stroke="#D9D2C4" stroke-width="1.2"/><ellipse cx="-17" cy="-19" rx="6" ry="7.4" fill="#4A3F3B"/><circle cx="-19" cy="-20" r="1.2" fill="#FFFFFF"/><path d="M-12-24-7-22" stroke="#4A3F3B" stroke-width="3.4" stroke-linecap="round"/></g>';
  return '<g class="nl-creche" transform="translate('+x+' '+y+') scale('+s+')">'+o+'</g>';
}
function noelSceneSvg(){ // paysage du bas de l'écran
  var on = !NOEL_WINTER, cal = noelCalendar(Date.now()), kings = on ? noelKings(cal.way) : '', h = '<path d="M0 190Q200 110 430 170T860 150 1200 180V300H0z" fill="'+(on ? '#C9D6E6' : '#8FB2D6')+'"/>';
  h += noelFir(120, 200, 0.9) + noelFir(300, 178, 0.6) + noelFir(905, 172, 0.6) + noelFir(1080, 190, 0.95);
  h += '<path d="M0 230Q260 170 600 220T1200 214V300H0z" fill="#EDF4FB"/>';
  if(cal.way < 0.5) h += kings; // encore loin : derrière les sapins
  h += noelFir(on ? 396 : 470, 236, 1.15, on) + noelFir(on ? 806 : 735, 238, on ? 1.15 : 1.3, on) + noelFir(210, 236, 1.1, on) + noelFir(985, 238, 1.15, on);
  h += '<path d="M0 262Q300 226 620 254T1200 248V300H0z" fill="#FFFFFF"/>';
  if(on){ // la crèche au milieu, des cadeaux au pied des quatre sapins décorés
    h += noelCreche(572, 278, 0.92, cal.born);
    [[396, 246], [806, 248], [210, 246], [985, 248]].forEach(function(p, i){
      var c = i % 2 ? ['#2F6FB5','#1F8A4C','#D0202E'] : ['#D0202E','#E8B83A','#1F8A4C'], x = p[0], y = p[1];
      h += noelGift(x - 44, y, 28, 24, c[0], i % 2 ? '#FFFFFF' : '#FFD35A') + noelGift(x + 16, y, 26, 21, c[2], i % 2 ? '#FFD35A' : '#FFFFFF') + noelGift(x - 14, y + 6, 28, 19, c[1], i % 2 ? '#FFD35A' : '#D0202E');
    });
  }
  if(cal.way >= 0.5) h += kings; // tout près : devant les sapins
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
