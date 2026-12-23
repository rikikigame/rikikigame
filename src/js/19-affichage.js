/* ===================== render ===================== */
function currentMode(){
  if(screen==='sheet') return 'game';
  if(screen==='game' && gameDoc && gameDoc.status!=='lobby') return 'game';
  return 'setup';
}
/* ---- animations : les éléments marqués data-flip glissent de leur ancienne place vers la nouvelle ---- */
var REDUCED_MOTION = false; try{ REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
var lastScreenKey = null, lastTrickTimer = null;
function flipCapture(){
  var m = {};
  try{ document.querySelectorAll('#app [data-flip]').forEach(function(el){ m[el.getAttribute('data-flip')] = el.getBoundingClientRect(); }); }catch(e){}
  return m;
}
function flipPlay(before, screenChanged){
  if(REDUCED_MOTION || !document.body.animate) return;
  var app = document.getElementById('app');
  if(screenChanged){
    app.animate([{ opacity:0, transform:'translateY(8px)' }, { opacity:1, transform:'none' }], { duration:320, easing:'cubic-bezier(.2,.7,.2,1)' });
  }
  document.querySelectorAll('#app [data-flip]').forEach(function(el){
    var k = el.getAttribute('data-flip'), b = before[k], a = el.getBoundingClientRect();
    if(b){
      var z = el.currentCSSZoom || 1; // v67 : « Grand texte » (zoom) — le déplacement se compte dans l'échelle de l'élément
      var dx = (b.left - a.left) / z, dy = (b.top - a.top) / z;
      if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform:'translate('+dx+'px,'+dy+'px)' }, { transform:'none' }], { duration:420, easing:'cubic-bezier(.2,.75,.2,1)' });
    } else if(el.hasAttribute('data-enter') && !screenChanged){
      el.animate([{ opacity:0, transform:'translateY(-18px) scale(.92)' }, { opacity:1, transform:'none' }],
        { duration:360, delay: +el.getAttribute('data-enter') || 0, easing:'cubic-bezier(.2,.75,.2,1)', fill:'backwards' });
    } else if(el.hasAttribute('data-deal')){
      el.animate([{ opacity:0, transform:'translateY(40px) rotate(-6deg)' }, { opacity:1, transform:'none' }],
        { duration:420, delay: +el.getAttribute('data-deal') || 0, easing:'cubic-bezier(.2,.75,.2,1)', fill:'backwards' });
    }
  });
}
function screenKey(){
  var k = screen;
  if(screen==='game' && gameDoc){
    var st = gameDoc.status==='playing' ? 'bidding' : gameDoc.status; // annonces → jeu : même table, pas de fondu
    k += '|' + st + '|' + (gameDoc.round||0);
  }
  if(screen==='sheet' && sheet) k += '|' + sheet.round + '|' + (sheet.phase==='tricks' ? 'bid' : sheet.phase);
  return k;
}
// v73 : accessibilité (lecteurs d'écran, agents) — étiquettes des champs, description des cartes, boutons-icônes
var CARD_RANK_NAME = { fr:{A:'As', K:'Roi', Q:'Dame', J:'Valet'}, en:{A:'Ace', K:'King', Q:'Queen', J:'Jack'} };
var CARD_SUIT_NAME = { fr:{S:'pique', H:'cœur', D:'carreau', C:'trèfle'}, en:{S:'spades', H:'hearts', D:'diamonds', C:'clubs'} };
function cardAriaLabel(suit, rank){
  var l = (typeof LANG!=='undefined' && LANG==='en') ? 'en' : 'fr', r = (CARD_RANK_NAME[l][rank] || rank), s = CARD_SUIT_NAME[l][suit] || '';
  return l==='en' ? (r+' of '+s) : (r+' de '+s);
}
// 1.11.0 : champs de nombre avec de vrais boutons − et + (le champ garde sa saisie ; le changement part comme avant par l'événement « change »)
function enhanceNumberInputs(){
  var app = document.getElementById('app'); if(!app) return;
  var fr = !(typeof LANG!=='undefined' && LANG==='en');
  app.querySelectorAll('input[type="number"]').forEach(function(inp){
    if(!inp.parentNode || inp.parentNode.classList.contains('numfld')) return;
    var w = document.createElement('span'); w.className = 'numfld';
    inp.parentNode.insertBefore(w, inp);
    var minus = document.createElement('button'); minus.type = 'button'; minus.className = 'numstep'; minus.setAttribute('data-step', '-1'); minus.setAttribute('aria-label', fr ? 'Moins' : 'Less'); minus.textContent = '−';
    var plus = document.createElement('button'); plus.type = 'button'; plus.className = 'numstep'; plus.setAttribute('data-step', '1'); plus.setAttribute('aria-label', fr ? 'Plus' : 'More'); plus.textContent = '+';
    w.appendChild(minus); w.appendChild(inp); w.appendChild(plus);
  });
}
document.addEventListener('click', function(e){
  var b = e.target.closest ? e.target.closest('.numstep') : null; if(!b) return;
  var inp = b.parentNode.querySelector('input[type="number"]'); if(!inp) return;
  var step = Number(inp.step) || 1, cur = parseFloat(inp.value); if(isNaN(cur)) cur = 0;
  var next = cur + step * Number(b.getAttribute('data-step'));
  if(inp.min !== '') next = Math.max(Number(inp.min), next);
  if(inp.max !== '') next = Math.min(Number(inp.max), next);
  if(next === cur) return;
  inp.value = String(next);
  inp.dispatchEvent(new Event('change', { bubbles: true }));
});
function a11yPass(){
  var app = document.getElementById('app'); if(!app) return;
  var l = (typeof LANG!=='undefined' && LANG==='en') ? 'en' : 'fr';
  app.querySelectorAll('.card').forEach(function(c){
    if(c.closest('button[aria-label]')){ c.setAttribute('aria-hidden', 'true'); return; }
    if(c.getAttribute('aria-label')) return;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', c.classList.contains('back') ? (l==='en' ? 'Face-down card' : 'Carte face cachée') : cardAriaLabel(c.getAttribute('data-suit'), c.getAttribute('data-rank')));
  });
  document.querySelectorAll('#app input:not([type=hidden]), #app select, #app textarea, #chat-root input').forEach(function(f){
    if(f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || f.closest('label')) return;
    if(f.id && document.querySelector('label[for="'+f.id+'"]')) return;
    var t = f.getAttribute('placeholder') || f.getAttribute('title') || '', p = f.previousElementSibling;
    if(!t && p && p.textContent) t = p.textContent;
    if(!t){ var wrap = f.closest('div,section,label'); var h = wrap && wrap.querySelector('strong,b,h3,h2,span.muted'); if(h) t = h.textContent; }
    t = String(t||'').replace(/\s+/g,' ').trim().slice(0, 80);
    if(t) f.setAttribute('aria-label', t);
  });
  app.querySelectorAll('button:not([aria-label])').forEach(function(b){
    var t = (b.textContent||'').replace(/\s+/g,'').trim();
    if(t==='✕' || t==='×') b.setAttribute('aria-label', l==='en' ? 'Close' : 'Fermer');
    else if(t==='➕' || t==='+') b.setAttribute('aria-label', l==='en' ? 'Add' : 'Ajouter');
  });
}
function render(){
  var before = flipCapture();
  var sk = screenKey(), changed = sk !== lastScreenKey; lastScreenKey = sk;
  renderInner();
  try{ renderConsent(); a11yPass(); enhanceNumberInputs(); }catch(e){ console.error(e); }
  flipPlay(before, changed);
  try{ renderChat(); }catch(e){ console.error(e); }
  try{ var ir = document.getElementById('invite-root'); if(ir) ir.innerHTML = renderInviteBanner(); presenceTick(); }catch(e){ console.error(e); }
  try{ musicSync(); }catch(e){} // v50 : musique seulement pendant la partie
  // fin d'affichage du dernier pli : un seul rafraîchissement programmé (plus de clignotement toutes les 400 ms)
  clearTimeout(lastTrickTimer);
  if(screen==='game' && gameDoc && gameDoc.lastTrick && gameDoc.lastTrick.at){
    var left = lastTrickAt(gameDoc) + ((gameDoc.status==='round_end'||gameDoc.status==='game_over') ? FINAL_TRICK_MS : LAST_TRICK_MS) - nowMs();
    if(left > 0) lastTrickTimer = setTimeout(render, left + 30);
  }
}
var LAST_TRICK_MS = 2600;
var FINAL_TRICK_MS = 3200; // dernier pli d'une manche : la table reste visible avant le classement
function finalTrickShowing(g){ return !!(g.lastTrick && g.lastTrick.at && g.lastTrick.cards && g.lastTrick.cards.length && (nowMs()-lastTrickAt(g)) < FINAL_TRICK_MS); }
function renderInner(){
  var app = document.getElementById('app');
  // réglages = table en verre claire ; partie = bleu nuit (verre fumé)
  try{
    document.documentElement.setAttribute('data-look', 'dark'); // v39 : le même style « Nuit » sur tout le site
    document.documentElement.classList.toggle('is-home', screen==='entry'); // v38 : accueil « Nuit »
    document.documentElement.classList.toggle('in-casino', !!(gameDoc && typeof miniOn === 'function' && miniOn(gameDoc))); // 1.11.1 : la pastille de chat se range au-dessus des boutons
  }catch(e){}
  // 1.20.0 : l'accueil suit la saison (sinon le paquet choisi) ; les mini-jeux gardent l'ambiance Casino ; en partie, le paquet choisi
  var inMini = screen==='game' && !!gameDoc && miniOn(gameDoc);
  var showDeck = ((screen==='entry' || screen==='loading' || screen==='no-identity') && SEASON) ? 'noel' : ((inMini && chosenDeck==='noel') ? 'casino' : chosenDeck);
  if(showDeck !== deckTheme){ deckTheme = showDeck; applyDeckTheme(); }
  renderIntroLayer();
  if(fatalError){ app.innerHTML = renderFatalError(); return; }
  if(screen==='no-identity'){ app.innerHTML = renderNoIdentity(); return; }
  if(screen==='loading'){ app.innerHTML = renderLoading(); return; }
  if(screen==='entry'){ app.innerHTML = renderEntry() + (showMiniMenu ? renderMiniMenu() : ''); return; }
  if(screen==='sheet-setup' && sheetDraft){ app.innerHTML = renderSheetSetup() + (toastMsg ? '<div class="toast">'+esc(toastMsg)+'</div>' : ''); return; }
  if(screen==='analysis'){ app.innerHTML = renderAnalysis(); return; }
  if(screen==='league'){ app.innerHTML = renderLeague() + (toastMsg ? '<div class="toast">'+esc(toastMsg)+'</div>' : ''); return; }
  if(screen==='sheet' && sheet){ app.innerHTML = renderSheet() + (toastMsg ? '<div class="toast">'+esc(toastMsg)+'</div>' : ''); return; }
  if(screen==='game' && gameDoc){ app.innerHTML = renderGame() + (toastMsg ? '<div class="toast">'+esc(toastMsg)+'</div>' : ''); attachAutoFocus(); return; }
  app.innerHTML = renderLoading();
}
function renderFatalError(){
  return '<div class="center-wrap"><div class="card-panel entry-box" style="text-align:center;">'
    + '<h2 class="display">Ça coince…</h2>'
    + '<p class="muted" style="margin-top:10px;">'+esc(fatalError)+'</p>'
    + '<div class="row" style="justify-content:center; margin-top:14px;">'
    + '<button class="btn" data-action="retry">Réessayer</button>'
    + '<button class="btn secondary" data-action="leave">Accueil</button>'
    + '</div></div></div>';
}
function attachAutoFocus(){}

function renderNoIdentity(){
  return '<div class="center-wrap"><div class="card-panel entry-box" style="text-align:center;">'
    + '<h2 class="display">Rikiki</h2>'
    + '<p class="muted" style="margin-top:10px;">Cette appli a besoin d\'un compte Claude connecté pour synchroniser la partie entre les joueurs. Ouvre-la depuis claude.ai avec ton compte.</p>'
    + '</div></div>';
}
function renderLoading(){
  return '<div class="center-wrap"><span class="muted">Chargement…</span></div>';
}

// (v38) renderEntry : voir le nouvel accueil plus bas

