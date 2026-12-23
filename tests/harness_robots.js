/* Test « partie complète avec des robots » : injecté par build_test_pages.py dans srv/bots.html (jamais dans le vrai jeu).
   Paramètres de l'adresse : ?n=4 (nombre de joueurs, toi compris) &mode=quick|up */
(function(){
  var q = new URLSearchParams(location.search), N = parseInt(q.get('n')||'4',10), MODE = q.get('mode')||'quick', AFK = q.get('afk')==='1'; if(q.get('table')==='1'){ tableViewOn = true; }
  var errs = [], checks = [];
  window.addEventListener('error', function(e){ errs.push('erreur : '+e.message); });
  window.addEventListener('unhandledrejection', function(e){ errs.push('promesse refusée : '+(e.reason && e.reason.message || e.reason)); });
  var ce = console.error; console.error = function(){ errs.push('console.error : '+[].slice.call(arguments).map(String).join(' ')); ce.apply(console, arguments); };
  function ok(name, cond, info){ checks.push({ name:name, ok:!!cond, info: cond ? undefined : info }); }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  async function until(fn, ms, what){ var t=Date.now(); while(!fn()){ if(Date.now()-t>ms) throw new Error('trop long : '+what); await sleep(20); } }
  var acting = false;
  async function actForMe(){
    var g = gameDoc; if(acting || !g || g.turnPlayerId!==myId) return;
    var hand = computedHand(g, myId) || []; if(!hand.length) return;
    acting = true;
    try{
      if(g.status==='bidding') await submitBidAs(myId, botChooseBid(myId, g, hand));
      else if(g.status==='playing'){ var c = botChooseCard(myId, g, hand); if(c) await playCardAs(myId, c, hand); }
    }catch(e){ errs.push('mon coup a échoué : '+e.message); }
    acting = false;
  }
  function finish(extra){
    var failed = checks.filter(function(c){ return !c.ok; }).length + errs.length;
    var res = { n:N, mode:MODE, ok: failed===0 && !(extra && extra.crash), checks:checks, errors:errs, crash: extra && extra.crash };
    window.__botsResult = res;
    document.body.innerHTML = '<pre id="botsResult">'+JSON.stringify(res)+'</pre>';
  }
  async function run(){
    try{
      await until(function(){ return typeof claudeDb!=='undefined' && claudeDb && myId; }, 20000, 'démarrage du jeu');
      await createGame('Testeur', MODE);
      await until(function(){ return gameDoc; }, 20000, 'création de la partie');
      if(MODE==='up') await updateSettings({ startSize: 4 }); // partie courte : 1 à 4 cartes
      for(var i=1;i<(AFK ? N-1 : N);i++){ await addBot(); await sleep(30); }
      if(AFK){ var pa = { players:{} }; pa.players['h-afk'] = { name:'Absent', color:'#888888', joinedAt:nowMs(), ready:true, uid:'U-afk', v:APP_VERSION }; await claudeDb.doc('games/'+gameDoc.code).update(pa); await sleep(60); } // v64 : un faux joueur qui ne joue jamais
      await toggleReady(); await until(function(){ return gameDoc.players[myId].ready; }, 20000, 'prêt');
      await startGame();
      var t0 = Date.now(), turnsSeen = 0, afkVoted = false;
      var illegalProbe = null;
      while(gameDoc.status!=='game_over'){
        if(Date.now()-t0 > 900000) throw new Error('la partie ne se termine pas (statut : '+gameDoc.status+', manche '+gameDoc.round+')');
        if(illegalProbe===null && gameDoc.status==='playing' && gameDoc.turnPlayerId===myId && !fraudOn(gameDoc) && gameDoc.currentTrick.length>0 && myHand && myHand.cards){
          // 1.9.0 : le mode frauduleux ne doit JAMAIS assouplir le jeu classique : une carte qui ne suit pas la couleur doit être refusée pour de vrai
          var ledP = gameDoc.currentTrick[0].card.suit, offP = myHand.cards.filter(function(c){ return c.suit!==ledP; })[0];
          if(offP && myHand.cards.some(function(c){ return c.suit===ledP; })){
            var n0 = gameDoc.currentTrick.length; await playCardAs(myId, offP); await sleep(80);
            illegalProbe = (gameDoc.currentTrick.length===n0 && gameDoc.turnPlayerId===myId);
          }
        }
        await actForMe(); await sleep(15);
        if(AFK){ var pp = gameDoc.players['h-afk']; if(pp && pp.miss>=AFK_AFTER && !pp.excluded && !afkVoted){ afkVoted = true; await afkVote('h-afk', 'bot'); } }
      }
      var g = gameDoc;
      ok('la partie va jusqu\'au bout', g.status==='game_over');
      for(var pw=0; pw<60 && !/Précision : \d+ %/.test(document.body.innerText); pw++) await sleep(200); ok('fin de partie : la précision (en %) s\'affiche à côté des points', /Précision : \d+ %/.test(document.body.innerText), document.body.innerText.slice(0,300));
      ok('classique : une carte qui ne suit pas la couleur est refusée (essai réel pendant la partie)', illegalProbe!==false, 'la carte interdite a été ACCEPTÉE'); // l'essai n'a lieu que si la donne au hasard l'offre : « jamais tenté » n'est pas une panne
      ok('toutes les manches sont jouées', (g.roundLog||[]).length===g.roundPlan.length, 'journal '+(g.roundLog||[]).length+' / '+g.roundPlan.length);
      ok('nombre de joueurs', g.playerOrder.length===N, g.playerOrder.length);
      (g.roundLog||[]).forEach(function(e, i){
        var won = 0; g.playerOrder.forEach(function(id){ won += (e.tricksWon && e.tricksWon[id]) || 0; });
        ok('manche '+(i+1)+' : plis gagnés = nombre de cartes', won===g.roundPlan[i], won+' au lieu de '+g.roundPlan[i]);
      });
      // contrôle de la ligue : relecture complète de la partie (cartes, plis, annonces, scores)
      var audit = null, t1 = Date.now();
      while(Date.now()-t1 < 10000){ audit = await auditGameFull(g); if(audit.state!=='wait') break; await sleep(100); }
      ok('relecture de la partie : valide', audit && audit.state==='ok', JSON.stringify(audit && audit.issues));
      var same = audit && g.playerOrder.every(function(id){ return (audit.scores[id]||0)===(g.scores[id]||0); });
      ok('scores = scores recalculés', same, JSON.stringify(g.scores)+' vs '+JSON.stringify(audit && audit.scores));
      var minH = onlineLeagueCheck(g);
      ok('règle ligue (4 joueurs humains minimum) : refusée comme prévu', !!minH, 'aucun refus alors qu\'un seul humain joue');
      // v60 : protections contre l'injection de code
      ok('esc() échappe les guillemets', esc('"><img src=x onerror=1>\'').indexOf('"')===-1 && esc('a\'b').indexOf("'")===-1, esc('"\''));
      try{ localStorage.removeItem('rikiki_wallet'); localStorage.removeItem('rikiki_wallet_meta'); }catch(e){}
      var firstBank = await myCasinoBank();
      ok('portefeuille : la toute première fois, on part avec les jetons de départ (ligue ou 750)', firstBank >= CASINO_BANK_MIN && firstBank <= 5000, String(firstBank));
      await walletSave(1234);
      ok('portefeuille : on repart avec ce qu\'on a gagné ou perdu', (await myCasinoBank()) === 1234);
      await walletSave(98765);
      ok('portefeuille : un gros solde n\'est pas coupé à 5000', (await myCasinoBank()) === 98765);
      await walletSave(40);
      var rescue1 = await myCasinoBank();
      ok('portefeuille : faillite = petite aide de ' + CASINO_RESCUE + ' jetons (et pas le départ de la ligue)', rescue1 === CASINO_RESCUE, String(rescue1));
      await walletSave(40);
      var rescue2 = await myCasinoBank();
      ok('portefeuille : 2e faillite le même jour = juste de quoi s\'asseoir (' + CASINO_BANK_MIN + ')', rescue2 === CASINO_BANK_MIN, String(rescue2));
      // parties de ligue en ligne : première fois = repère sans rattrapage, puis jetons selon la place
      var o = { cp: currentProfile, so: socialOn, ll: loadLeague, mh: myOnlineHistory }, hist = [{ at: 1, rank: 2, n: 4 }, { at: 2, rank: 1, n: 4 }];
      try{
        currentProfile = { key: 'essai_jetons', pseudo: 'Essai' }; socialOn = function(){ return true; }; loadLeague = async function(){}; myOnlineHistory = function(){ return hist; };
        try{ localStorage.removeItem('rikiki_wallet'); localStorage.removeItem('rikiki_wallet_meta'); }catch(e){}
        walletMeta = { rescueDay: dayKeyNow(), winsPaid: null, gamesPaid: 99, gift: '' };
        await walletSave(1000);
        var b0 = await myCasinoBank();
        ok('victoires Rikiki : la 1re fois, pas de jetons pour les victoires passées', b0 === 1000, String(b0));
        hist = hist.concat([{ at: 3, rank: 1, n: 4 }, { at: 4, rank: 2, n: 4 }, { at: 5, rank: 3, n: 4 }, { at: 6, rank: 4, n: 4 }]); // 4 nouvelles parties : 1er, 2e, 3e, 4e
        var b1 = await myCasinoBank();
        ok('parties Rikiki : 1er 500 + 2e 250 + 3e 150 + 4e 100 = ' + (500 + 250 + 150 + 100) + ' jetons', b1 === 1000 + 1000, String(b1));
        var b2 = await myCasinoBank();
        ok('parties Rikiki : payées une seule fois', b2 === b1, String(b2));
        hist = hist.concat([{ at: 7, rank: 5, n: 6 }]);
        var b3 = await myCasinoBank();
        ok('parties Rikiki : une partie finie hors podium = +' + CASINO_GAME_BONUS + ' jetons', b3 === b1 + CASINO_GAME_BONUS, String(b3));
        walletMeta = Object.assign({}, walletMeta, { gamesPaid: 7 }); await walletSave(1000);
        // bonus quotidien : +250 à la première entrée du jour pour un joueur connecté, une seule fois
        walletMeta = { rescueDay: '', winsPaid: 4, gamesPaid: 7, gift: 'x' }; await walletSave(3000);
        var d1 = await myCasinoBank(), d2 = await myCasinoBank();
        ok('bonus quotidien : +' + CASINO_DAILY + ' à la première connexion du jour', d1 === 3000 + CASINO_DAILY, String(d1));
        ok('bonus quotidien : une seule fois par jour', d2 === d1, String(d2));
        // cadeau du jour : une seule fois, seulement pour ceux qui ont fini une partie de ligue en ligne pendant la fenêtre
        var oldGift = CASINO_GIFT, oldMy = myMember, oldMembers = league.members, oldGames = league.games;
        try{
          CASINO_GIFT = { id: 'essai', amount: 250, from: nowMs() - 3600000, to: nowMs() + 3600000, until: nowMs() + 86400000 };
          league.members = [{ id: 'mZ', name: 'Essai' }, { id: 'mY', name: 'Autre' }];
          myMember = function(){ return league.members[0]; };
          league.games = [{ id: 'o_G_1', at: nowMs(), mode: 'online', players: [{ memberId: 'mY' }] }];
          walletMeta = { rescueDay: dayKeyNow(), winsPaid: 4, gamesPaid: 7, gift: '' }; await walletSave(2000);
          ok('cadeau du jour : rien si je n\'ai pas joué', (await myCasinoBank()) === 2000);
          league.games = [{ id: 'o_G_1', at: nowMs(), mode: 'online', players: [{ memberId: 'mZ', score: 37 }, { memberId: 'mY', score: 12 }] }];
          ok('cadeau du jour : +250 et mes points de la partie (37) si j\'ai fini une partie de ligue en ligne', (await myCasinoBank()) === 2287);
          ok('cadeau du jour : une seule fois', (await myCasinoBank()) === 2287);
        } finally { CASINO_GIFT = oldGift; myMember = oldMy; league.members = oldMembers; league.games = oldGames; }
      } finally { currentProfile = o.cp; socialOn = o.so; loadLeague = o.ll; myOnlineHistory = o.mh; walletMeta = { rescueDay: '', winsPaid: null, gift: '' }; }
      try{ localStorage.removeItem('rikiki_wallet_meta'); }catch(e){}
      await walletSave(31337);
      var resetTo = await walletReset();
      ok('portefeuille : « Remettre mes jetons au départ » redonne le départ (ligue ou 750)', resetTo === firstBank && (await myCasinoBank()) === firstBank, resetTo + ' / ' + firstBank);
      try{ localStorage.removeItem('rikiki_wallet'); }catch(e){}
      // poker : même mise de départ pour tous (le plus pauvre), le reste reste en réserve, les arrivants en cours sont plafonnés
      var pbG = { code: 'PBT', players: { a: { name: 'A', bank: 5000, joinedAt: 1 }, b: { name: 'B', bank: 700, joinedAt: 2 }, r: { name: 'R', isBot: true, joinedAt: 3 } } };
      ok('poker : la mise de départ de la table = le solde du joueur le plus pauvre (robots ignorés)', pokerBuyIn(pbG, ['a', 'b', 'r']) === 700, String(pokerBuyIn(pbG, ['a', 'b', 'r'])));
      pbG.players.c = { name: 'C', bank: 9000, joinedAt: 4 }; pbG.players.d = { name: 'D', bank: 300, joinedAt: 5 };
      var pbRo = miniRoster(pbG, { seats: ['a', 'b', 'r'] }, { a: 700, b: 700, r: 700 }, 700);
      ok('poker : un riche arrivé en cours s\'assoit avec la mise de la table, un pauvre avec son solde', pbRo.stacks.c === 700 && pbRo.stacks.d === 300, JSON.stringify(pbRo.stacks));
      var pbMine = {}; pbMine[myId] = { name: 'Moi', bank: 5000, joinedAt: 1 };
      var pbSt = { n: 1, result: { done: 1 }, stacks: {}, seats: [myId], buyIn: 700 }; pbSt.stacks[myId] = 640;
      var pbDoc = { code: 'PBW', players: pbMine, poker: pbSt };
      walletSaved = ''; try{ localStorage.removeItem('rikiki_wallet'); }catch(e){}
      var pbSaveProfile = currentProfile; currentProfile = null;
      try{ walletTick(pbDoc); await sleep(50); } finally { currentProfile = pbSaveProfile; }
      var pbWallet = 0; try{ pbWallet = Number(localStorage.getItem('rikiki_wallet')); }catch(e){}
      ok('poker : mon portefeuille = ce qui est resté de côté (4300) + ce qu\'il me reste à la table (640)', pbWallet === 4940, String(pbWallet));
      try{ localStorage.removeItem('rikiki_wallet'); }catch(e){}
      // l'organisateur quitte : la main passe au joueur humain suivant (salon et casino en cours)
      var hoRef = claudeDb.doc('games/HOQT');
      await hoRef.set({ code: 'HOQT', hostId: myId, status: 'lobby', players: (function(){ var o = {}; o[myId] = { name: 'Moi', joinedAt: 1 }; o.zz1 = { name: 'Bob', joinedAt: 3 }; o.zz2 = { name: 'Ana', joinedAt: 2 }; o.bot1 = { name: 'Robot', isBot: true, joinedAt: 0 }; return o; })() });
      await handOverHostOnLeave((await hoRef.get()).data());
      var hoAfter = (await hoRef.get()).data();
      ok('organisateur qui quitte le salon : la main passe au plus ancien humain, et il est retiré de la liste', hoAfter.hostId === 'zz2' && !hoAfter.players[myId] && !!hoAfter.players.zz1 && !!hoAfter.players.bot1, JSON.stringify([hoAfter.hostId, Object.keys(hoAfter.players)]));
      await hoRef.set({ code: 'HOQT', hostId: 'zz2', status: 'lobby', players: (function(){ var o = {}; o[myId] = { name: 'Moi', joinedAt: 1 }; o.zz2 = { name: 'Ana', joinedAt: 2 }; return o; })() });
      await handOverHostOnLeave((await hoRef.get()).data());
      var hoGuest = (await hoRef.get()).data();
      ok('un invité qui quitte le salon est retiré, l\'organisateur ne change pas', hoGuest.hostId === 'zz2' && !hoGuest.players[myId], JSON.stringify([hoGuest.hostId, Object.keys(hoGuest.players)]));
      await hoRef.set({ code: 'HOQT', hostId: myId, status: 'poker', players: (function(){ var o = {}; o[myId] = { name: 'Moi', joinedAt: 1 }; o.zz1 = { name: 'Bob', joinedAt: 3 }; return o; })() });
      await handOverHostOnLeave((await hoRef.get()).data());
      var hoPk = (await hoRef.get()).data();
      ok('croupier qui quitte une partie de casino : le joueur suivant reprend aussitôt', hoPk.hostId === 'zz1' && !!hoPk.players[myId] && hoPk.hostChange && hoPk.hostChange.to === 'zz1', JSON.stringify([hoPk.hostId, hoPk.hostChange]));
      try{ await hoRef.delete(); }catch(e){}
      var merged = mockDeepMerge({ bj: { n: 1, ins: { a: 5 }, hands: { a: [1], 'a#2': [2] } }, status: 'x' }, { bj: replaceWhole({ n: 2, ins: {}, hands: { a: [] } }) });
      ok('une nouvelle manche REMPLACE l\'état du casino (plus d\'assurance ni de main séparée de la manche d\'avant)', merged.bj.n === 2 && Object.keys(merged.bj.ins).length === 0 && !('a#2' in merged.bj.hands) && !('__replace' in merged.bj) && merged.status === 'x', JSON.stringify(merged));
      var mergedNew = mockDeepMerge({}, { bj: replaceWhole({ n: 1 }) });
      ok('le repère de remplacement n\'est jamais écrit dans la partie', !('__replace' in mergedNew.bj) && mergedNew.bj.n === 1, JSON.stringify(mergedNew));
      var mergedPlain = mockDeepMerge({ players: { a: { name: 'A', bank: 1 } } }, { players: { a: { bank: 2 } } });
      ok('les autres mises à jour fusionnent toujours', mergedPlain.players.a.name === 'A' && mergedPlain.players.a.bank === 2, JSON.stringify(mergedPlain));
      ok('safeColor() refuse le code piégé', safeColor('red;background:url(x)')==='#8A93A6' && safeColor('#C9A24B')==='#C9A24B');
      var html = document.createElement('div'); html.innerHTML = '<option value="'+esc('x" onmouseover="alert(1)')+'">';
      ok('une valeur piégée ne crée pas d\'attribut', html.firstChild && !html.firstChild.hasAttribute('onmouseover'));
      // v60 : ligue — le mode « en ligne » se lit dans l'identifiant, la date vient du serveur
      var fakePs = [{uid:'a',score:1},{uid:'b',score:2},{uid:'c',score:3},{uid:'d',score:4}];
      ok('fausse partie « ancienne » sans date serveur : ne compte pas', attestStatus({id:'o_AAAA_1', mode:'cards', at:1, players:fakePs}).counts===false);
      ok('partie en ligne sans confirmations : ne compte pas', attestStatus({id:'o_AAAA_2', mode:'online', __serverAt:Date.now(), players:fakePs}).counts===false);
      ok('vraie ancienne partie (avant octobre 2026) : compte', attestStatus({id:'o_AAAA_3', __serverAt:Date.UTC(2026,8,1), players:fakePs}).counts===true);
      ok('partie aux vraies cartes : comme avant', attestStatus({id:'s_123_x', mode:'cards', __serverAt:Date.now(), players:fakePs}).counts===true);
      // v60 : les secrets (mains, graine) vont au compte retenu dans la salle d'attente, pas à celui écrit ensuite dans la partie
      primeUidTrust({ code:'ZZZZ', status:'lobby', players:{ a:{ uid:'U-honnete' } } });
      var tampered = { code:'ZZZZ', status:'playing', players:{ a:{ uid:'U-tricheur' }, f:{ uid:'U-tricheur' } } };
      primeUidTrust(tampered);
      ok('compte d\'un joueur modifié en cours de partie : ignoré', keyOfPlayer(tampered,'a')==='U-honnete', keyOfPlayer(tampered,'a'));
      ok('faux joueur ajouté après le début : pas de secret pour lui', !uidIsTrusted(tampered,'f') && uidIsTrusted(tampered,'a'));
      // v60 : boîtes d'amis — chacun ne voit que les documents qui lui sont adressés
      await claudeDb.doc('friendReq2/alice__bob').set({ name:'Bob', at:1, __plain:{ to:'alice', from:'bob' } });
      var seenA = null, seenB = null;
      var u1 = claudeDb.watchBox('friendReq2', 'to', 'alice', function(l){ seenA = l; }), u2 = claudeDb.watchBox('friendReq2', 'to', 'carol', function(l){ seenB = l; });
      await sleep(1500); u1(); u2();
      ok('boîte d\'amis : le destinataire voit sa demande', seenA && seenA.length===1 && seenA[0].data.__plain.from==='bob', JSON.stringify(seenA));
      ok('boîte d\'amis : un autre joueur ne la voit pas', !seenB || seenB.length===0, JSON.stringify(seenB));
      await claudeDb.doc('friendReq2/alice__bob').delete();
      // v60 : parcours complet « ajouter un ami → accepter → inviter » en local
      await claudeDb.doc('profiles/amy').set({ pseudo:'Amy', key:'amy', playerId:'p-amy' });
      await claudeDb.doc('profiles/zed').set({ pseudo:'Zed', key:'zed', playerId:'p-zed' });
      currentProfile = { key:'zed', pseudo:'Zed' };
      await addFriend('amy');
      ok('ajout d\'ami : demande déposée pour Amy', (await claudeDb.doc('friendReq2/amy__zed').get()).exists && !social.addErr, social.addErr);
      currentProfile = { key:'amy', pseudo:'Amy' };
      social.started = false; socialStart();
      await until(function(){ return social.reqs.zed; }, 20000, 'demande reçue par Amy');
      ok('Amy voit la demande de Zed', social.reqs.zed.name.length>0);
      await acceptFriend('zed');
      await until(function(){ return Object.keys(social.friends).some(function(k){ return social.friends[k] && social.friends[k].pkey==='zed'; }); }, 20000, 'ami accepté');
      ok('demande acceptée : Zed est dans les amis d\'Amy, la demande disparaît', true);
      await until(function(){ return !social.reqs.zed; }, 20000, 'demande effacée');
      var zedId = Object.keys(social.friends).filter(function(k){ return social.friends[k] && social.friends[k].pkey==='zed'; })[0];
      await inviteFriend(zedId);
      ok('invitation déposée pour Zed', (await claudeDb.doc('invites2/zed__amy').get()).exists);
      currentProfile = { key:'zed', pseudo:'Zed' }; social.unsubs.forEach(function(u){ try{ u(); }catch(e){} }); social.unsubs = []; social.started = false; socialStart();
      await until(function(){ return social.invites.amy; }, 20000, 'invitation reçue par Zed');
      ok('Zed voit l\'invitation d\'Amy', social.invites.amy.code===g.code);
      await dismissInvite('amy');
      await until(function(){ return !social.invites.amy; }, 20000, 'invitation effacée');
      ok('invitation refusée : elle disparaît', true);
      social.unsubs.forEach(function(u){ try{ u(); }catch(e){} }); social.unsubs = [];
      // v64 : thème Halloween — toutes les cartes se dessinent, le dos aussi ; rire et cri audibles sans saturer
      var oldDeck = deckTheme; setDeckTheme('hallo');
      var drawn = 0, bad = [];
      ['H','D','S','C'].forEach(function(su){ ['A','K','Q','J','10','7'].forEach(function(ra){ try{ var h = cardHtml({ suit:su, rank:ra, value:RANK_VALUE[ra] }, {}); if(h && h.indexOf('card')>=0) drawn++; }catch(e){ bad.push(su+ra+' : '+e.message); } }); });
      ok('thème Halloween : les 24 cartes se dessinent', drawn===24 && !bad.length, bad.join(' | '));
      ok('thème Halloween : Roi, Dame et Valet portent le dessin et le néon du nom du paquet', cardHtml({suit:'H',rank:'K',value:13},{}).indexOf('cafe-neon')>0 && cardHtml({suit:'S',rank:'Q',value:12},{}).indexOf('Chez Colette')>0 && HALLO_DECK_NAME==='Le Cimetière|d\'Albert' && cardHtml({suit:'H',rank:'K',value:13},{}).indexOf('Cimetière')>0 && getComputedStyle(document.documentElement).getPropertyValue('--hallo-back-name').indexOf('Cimeti')>0);
      ok('thème Halloween : fond du jeu appliqué', document.documentElement.getAttribute('data-deck')==='hallo' && !!document.documentElement.style.getPropertyValue('--hallo-back'));
      setDeckTheme(oldDeck);
      var loud = function(which){ var save=[audioCtx,sfxBus,noiseBuf], oc=new OfflineAudioContext(1,44100*3,44100), comp=oc.createDynamicsCompressor();
        comp.threshold.value=-10; comp.knee.value=6; comp.ratio.value=4; comp.connect(oc.destination);
        var bus=oc.createGain(); bus.gain.value=0.85; bus.connect(comp);
        var len=oc.sampleRate*2, nb=oc.createBuffer(1,len,oc.sampleRate), d=nb.getChannelData(0); for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
        audioCtx=oc; sfxBus=bus; noiseBuf=nb; ({bell:sfxBell, roar:sfxRoar})[which](0.05); audioCtx=save[0]; sfxBus=save[1]; noiseBuf=save[2];
        return oc.startRendering().then(function(b){ var x=b.getChannelData(0), pk=0, sq=0, k; for(k=0;k<x.length;k++){ var v=Math.abs(x[k]); if(v>pk) pk=v; sq+=x[k]*x[k]; } return { peak:pk, rms:Math.sqrt(sq/x.length) }; }); };
      var lv1 = await loud('bell'), lv2 = await loud('roar');
      ok('cloche d\'enterrement : audible, sans saturer', lv1.rms>0.005 && lv1.peak<0.98, JSON.stringify(lv1));
      ok('cri grave : audible, sans saturer', lv2.rms>0.01 && lv2.peak<0.98, JSON.stringify(lv2));
      // v64 : musique d'horreur (orgue, piano, vent, porte qui grince) rendue hors-ligne : audible, sans saturer
      var oc3 = null, save2=[audioCtx,sfxBus,musicBus,noiseBuf,horrorFx], oc2=new OfflineAudioContext(1,44100*16,44100), comp2=oc2.createDynamicsCompressor();
      comp2.threshold.value=-10; comp2.knee.value=6; comp2.ratio.value=4; comp2.connect(oc2.destination);
      var mb=oc2.createGain(); mb.gain.value=0.5; mb.connect(comp2);
      var nb2=oc2.createBuffer(1,oc2.sampleRate*2,oc2.sampleRate), d2=nb2.getChannelData(0); for(var q=0;q<d2.length;q++) d2[q]=Math.random()*2-1;
      audioCtx=oc2; musicBus=mb; noiseBuf=nb2; horrorFx=null; musicStep=0; horrorProg=0; pianoNextAmb=1;
      for(var bt=0;bt<10;bt++) musicBeatHorror(0.1+bt*60/46);
      audioCtx=save2[0]; sfxBus=save2[1]; musicBus=save2[2]; noiseBuf=save2[3]; horrorFx=save2[4];
      var mr = await oc2.startRendering(), mx = mr.getChannelData(0), mpk=0, msq=0, mi;
      for(mi=0;mi<mx.length;mi++){ var mv=Math.abs(mx[mi]); if(mv>mpk) mpk=mv; msq+=mx[mi]*mx[mi]; }
      var mrms = Math.sqrt(msq/mx.length);
      ok('musique d\'horreur (accueil) : audible, sans saturer', mrms>0.004 && mpk<0.98, JSON.stringify({ peak:mpk, rms:mrms }));
      // piano creepy (partie) + cloche d'église ambiante
      audioCtx=oc3=new OfflineAudioContext(1,44100*16,44100); var comp3=oc3.createDynamicsCompressor(); comp3.threshold.value=-10; comp3.knee.value=6; comp3.ratio.value=4; comp3.connect(oc3.destination);
      var mb3=oc3.createGain(); mb3.gain.value=0.5; mb3.connect(comp3); var nb3=oc3.createBuffer(1,oc3.sampleRate*2,oc3.sampleRate), d3=nb3.getChannelData(0); for(var q3=0;q3<d3.length;q3++) d3[q3]=Math.random()*2-1;
      musicBus=mb3; sfxBus=mb3; noiseBuf=nb3; horrorFx=null; musicStep=0; pianoNextAmb=1;
      for(var bt3=0;bt3<12;bt3++) musicBeatPiano(0.1+bt3*60/54);
      audioCtx=save2[0]; sfxBus=save2[1]; musicBus=save2[2]; noiseBuf=save2[3]; horrorFx=save2[4];
      var pr = await oc3.startRendering(), px = pr.getChannelData(0), ppk=0, psq=0, pi3; for(pi3=0;pi3<px.length;pi3++){ var pv3=Math.abs(px[pi3]); if(pv3>ppk) ppk=pv3; psq+=px[pi3]*px[pi3]; }
      ok('piano creepy (partie) : audible, sans saturer', Math.sqrt(psq/px.length)>0.003 && ppk<0.98, JSON.stringify({ peak:ppk, rms:Math.sqrt(psq/px.length) }));
      // symboles Halloween : un dessin par couleur, intégré à la carte
      var symOk = ['H','D','C','S'].every(function(su){ return halloSymInline(su).indexOf('<path')>0; });
      setDeckTheme('hallo'); var c7 = cardHtml({suit:'H',rank:'7',value:7},{}); setDeckTheme(oldDeck);
      ok('symboles Halloween (cœur brisé, tombe, fourche, chauve-souris)', symOk && c7.indexOf('hsym hs-H')>0, c7.slice(0,120));
      // v64 : joueur absent — le jeu joue 2 tours à sa place, puis un robot ; vote « remplacer » → dernier, sans point de ligue
      if(AFK){
        var ap = g.players['h-afk'];
        ok('absent : 2 tours joués automatiquement puis marqué absent', ap && ap.miss>=AFK_AFTER, JSON.stringify(ap));
        ok('absent : remplacé par un robot après le vote', ap && ap.excluded==='bot', JSON.stringify(ap));
        ok('absent : il finit dernier au classement', rankingIds(g)[rankingIds(g).length-1]==='h-afk');
        ok('absent : aucun point de ligue (hors enregistrement)', leagueIdsOf(g).indexOf('h-afk')<0 && leagueIdsOf(g).length===N-1);
      }
      // règles de vote (sans partie réelle)
      var gv = { playerOrder:['a','b','c','d'], players:{ a:{miss:2}, b:{}, c:{}, d:{} }, scores:{ a:0, b:0, c:0, d:0 }, afkVotes:{ a:{ b:'bot', c:'bot' } } };
      ok('vote : 2 sur 3 = majorité → remplacer', afkDecision(gv,'a')==='bot' && afkTally(gv,'a').need===2);
      gv.afkVotes = { a:{ b:'bot', c:'out' } }; ok('vote : 1 contre 1 = pas de décision', afkDecision(gv,'a')===null);
      gv.afkVotes = { a:{ b:'out', c:'out', d:'bot' } }; ok('vote : majorité pour « retirer »', afkDecision(gv,'a')==='out');
      gv.players.a.excluded = 'out'; ok('retiré : disparaît du classement', rankingIds(gv).indexOf('a')<0);
      // couronne : premier du classement en ligne de la ligue (saison en cours)
      var lgSave = { games:league.games, members:league.members }, nowT = Date.now(), seas = seasonOf(nowT);
      league.members = [ { id:'m1', name:'Ana', userId:'p-ana' }, { id:'m2', name:'Bob', userId:'p-bob' }, { id:'m3', name:'Cléo', userId:'p-cleo' } ];
      var mk = function(i, ranks){ return { id:'o_AAAA_'+i, at:nowT-1000*(10-i), season:seas, mode:'online', rounds:5, players:[ { memberId:'m1', name:'Ana', rank:ranks[0], uid:'u1', score:1 }, { memberId:'m2', name:'Bob', rank:ranks[1], uid:'u2', score:1 }, { memberId:'m3', name:'Cléo', rank:ranks[2], uid:'u3', score:1 } ] }; };
      league.games = [ mk(1,[1,2,3]), mk(2,[1,2,3]), mk(3,[2,1,3]), mk(4,[1,2,3]) ];
      var ch = crownFromLeague();
      ok('couronne : le premier du classement (Ana : 3 victoires sur 4)', ch && ch.memberId==='m1' && ch.userId==='p-ana' && ch.authUid==='u1', JSON.stringify(ch));
      var crSave = crown; crown = { holder:ch, sig:'t' };
      ok('couronne : affichée pour Ana (même joueur), pas pour un autre', crownMark('p-ana','Ana','u1').indexOf('👑')>0 && crownMark('p-bob','Bob','u2')==='' && crownMark(null,'ana').indexOf('👑')>0 && crownMark('p-x','Ana','uX')==='');
      crown = crSave;
      // récompenses : ⭐ (1 victoire), 🍀 (3), 🃏 (5)
      ok('récompenses : seuils 1 / 3 / 5 victoires', badgeFor(0)===null && badgeFor(1).icon==='⭐' && badgeFor(2).icon==='⭐' && badgeFor(3).icon==='🍀' && badgeFor(4).icon==='🍀' && badgeFor(5).icon==='🃏' && badgeFor(9).icon==='🃏');
      var csave = currentProfile; currentProfile = { key:'ana', pseudo:'Ana' };
      ok('récompenses : mes victoires de ligue comptées (3)', myLeagueWins()===3, myLeagueWins());
      ok('récompenses : le profil montre les trois paliers, le trèfle allumé', (function(){ var d = document.createElement('div'); d.innerHTML = renderBadges(); return d.querySelectorAll('.bdg').length===3 && d.querySelectorAll('.bdg.on').length===2; })());
      currentProfile = csave; league.games = lgSave.games; league.members = lgSave.members;
      // coins de cartes : l'attribut de couleur est présent ; aide du pli courte par défaut
      setDeckTheme('hallo'); ok('cartes : la couleur est portée par la carte (pour colorer le chiffre)', cardHtml({suit:'D',rank:'7',value:7},{}).indexOf('data-suit="D"')>0); ok('cartes à dessin (Roi, Dame, Valet, As de pique) : logo de la couleur dans le coin', ['K','Q','J'].every(function(r){ var x = cardHtml({suit:'H',rank:r,value:11},{}); return x.indexOf('has-art')>0 && x.indexOf('class="s"')>0; })); setDeckTheme(oldDeck);
      var gh = { currentTrick:[ { playerId:'x', card:{ suit:'S', rank:'4', value:4 } } ], turnPlayerId:myId }, lhSave = ledHelpOn; ledHelpOn = false;
      var hOff = ledHint(gh); ledHelpOn = true; var hOn = ledHint(gh); ledHelpOn = lhSave;
      ok('aide du pli : rien d\'affiché par défaut, « On joue à Pique » + détail quand on l\'active', hOff==='' && hOn.indexOf('On joue à')>0 && (hOn.indexOf('tu dois jouer')>0 || hOn.indexOf('tu n\'en as pas')>0), hOff+'|'+hOn.slice(0,80));
      ok('barre du haut : un seul bouton ⚙️ Paramètres', renderSoundButtons().indexOf('prefs-toggle')>0 && renderSoundButtons().indexOf('sfx-toggle')<0);
      var pm = renderPrefsModal(); ok('paramètres : bruitages, musique, aide et grand texte', ['sfx-toggle','music-toggle','led-help-toggle','big-text-toggle'].every(function(a){ return pm.indexOf('data-action="'+a+'"')>0; }));
      var heHtml = renderEntry(); ok('accueil : bouton Paramètres', heHtml.indexOf('data-action="prefs-toggle"')>0);
      setDeckTheme('hallo'); ok('petites cartes Halloween : le logo de la couleur existe', ['J','K','Q'].every(function(r){ return cardHtml({suit:'C',rank:r,value:11},{mini:true}).indexOf('class="s"')>0; })); setDeckTheme(oldDeck);
      // v64 : sondage du nom du paquet — un vote par compte (modifiable), résultats lisibles
      // v72 : coupes (atout joué quand la couleur demandée n'est pas l'atout), couronne dans le classement, stat du jour
      var cutLog = [{ bidOrder:['a','b','c'], trump:{ suit:'H' }, played:[{suit:'S',rank:'9',value:9},{suit:'H',rank:'3',value:3},{suit:'S',rank:'A',value:14}, {suit:'H',rank:'K',value:13},{suit:'H',rank:'2',value:2},{suit:'D',rank:'7',value:7}] }];
      var cutRes = cutStatsFromLog(cutLog);
      ok('coupes : b coupe et gagne le pli 1 ; au pli 2 (atout demandé) personne ne coupe', cutRes.b.cuts===1 && cutRes.b.cutWins===1 && cutRes.a.cuts===0 && cutRes.c.cuts===0, JSON.stringify(cutRes));
      ok('coupes : manche sans atout = aucune coupe', cutStatsFromLog([{ bidOrder:['a','b'], trump:null, played:[{suit:'S',rank:'9',value:9},{suit:'H',rank:'3',value:3}] }]).b.cuts===0);
      // semver : comparaison des versions (anciens numéros entiers = 0.N.0)
      ok('semver : 1.0.0 est plus récent que l\'ancien numéro 79', versionIsNewer('1.0.0','79') && !versionIsNewer('79','1.0.0'));
      ok('semver : 1.10.0 > 1.9.9 (comparaison numérique, pas alphabétique)', versionIsNewer('1.10.0','1.9.9') && !versionIsNewer('1.9.9','1.10.0'));
      ok('semver : deux versions identiques ne sont pas « plus récentes »', !versionIsNewer('1.2.3','1.2.3') && !versionIsNewer('80','80'));
      ok('semver : l\'ancien numéro 80 est plus récent que 79', versionIsNewer('80','79'));
      ok('reprendre ma partie : une salle d\'attente n\'est jamais « à reprendre », une partie en cours oui', LIVE_STATUSES.indexOf('playing')>=0 && LIVE_STATUSES.indexOf('bidding')>=0 && LIVE_STATUSES.indexOf('game_over')<0 && typeof rememberResume==='function');
      try{ localStorage.removeItem('rikiki_resume'); persistLocal(); }catch(e){} ok('reprendre ma partie : rejoindre une salle ne crée plus de « partie à reprendre »', !resumeInfo());
      // v1.1.0 : liens vers les pages légales dans la langue du joueur
      var langAv2 = LANG; LANG = 'fr'; var lf = legalHref('conditions.html'); LANG = 'en'; var le = legalHref('conditions.html'), lk = legalLinksHtml(); LANG = langAv2;
      ok('pages légales : le lien suit la langue (fr = .html, en = .en.html)', lf==='conditions.html' && le==='conditions.en.html' && lk.indexOf('mentions-legales.en.html')>0 && lk.indexOf('Legal notice')>0, lf+' | '+le);
      // v79 : supprimer mon compte
      var oldAuth = fbAuth, oldCp = currentProfile, oldAdm = adminUid, oldDel = profileUi.deleting;
      fbAuth = { currentUser:{ uid:'u1', isAnonymous:false } }; currentProfile = { key:'lea', pseudo:'Léa' }; adminUid = 'autre'; profileUi.deleting = false;
      ok('suppression : lien « Supprimer mon compte » pour un joueur connecté', renderDeleteAccount().indexOf('delete-account-open')>0);
      profileUi.deleting = true; var delHtml = renderDeleteAccount();
      ok('suppression : le panneau demande le pseudo et le code', delHtml.indexOf('id="deletePseudo"')>0 && delHtml.indexOf('id="deletePin"')>0 && delHtml.indexOf('delete-account-go')>0);
      profileUi.delPseudo = 'Léa'; profileUi.delPin = '0107'; profileUi.deleteConfirm = false; var d1 = renderDeleteAccount();
      ok('suppression : ce qui est écrit dans les champs est gardé après un redessin', d1.indexOf('value="Léa"')>0 && d1.indexOf('value="0107"')>0 && d1.indexOf('Supprimer définitivement')>0 && d1.indexOf('Oui, supprimer pour toujours')<0);
      profileUi.deleteConfirm = true; var d2 = renderDeleteAccount();
      ok('suppression : 2e étape dans la page (pas de fenêtre du navigateur)', d2.indexOf('Oui, supprimer pour toujours')>0 && d2.indexOf('Dernière confirmation')>0);
      profileUi.delPseudo = ''; profileUi.delPin = ''; profileUi.deleteConfirm = false;
      ok('suppression : l\'adresse gardée dans le profil vidé ne contient pas le pseudo', DELETED_EMAIL==='supprime@rikiki.invalid' && /@rikiki[.]invalid$/.test(DELETED_EMAIL));
      adminUid = 'u1'; ok('suppression : jamais proposée à l\'organisateur', renderDeleteAccount()==='');
      fbAuth = oldAuth; currentProfile = oldCp; adminUid = oldAdm; profileUi.deleting = oldDel;
      // v78 : jeu automatique quand une seule carte est jouable
      var fg = { currentTrick:[{ playerId:'x', card:{ suit:'H', rank:'9', value:9 } }] };
      ok('auto-jeu : une seule carte de la couleur demandée = 1 carte jouable', legalCards(fg, [{suit:'H',rank:'K',value:13},{suit:'S',rank:'2',value:2}]).length===1);
      ok('auto-jeu : aucune carte de la couleur demandée = toute la main jouable (pas d\'auto-jeu)', legalCards(fg, [{suit:'S',rank:'3',value:3},{suit:'S',rank:'2',value:2}]).length===2);
      ok('auto-jeu : le réglage existe dans les paramètres', renderPrefsModal().indexOf('data-action="autoplay-toggle"')>0 && typeof autoPlayOn==='boolean');
      // v76 : invitation à créer un profil pour les invités, à la fin de la partie
      var nudgeG = { players:{ me:{ name:'Léa' } } }, oldMe = myId, oldProf = currentProfile; myId = 'me'; currentProfile = null; signupNudgeHidden = false;
      var nudge = signupNudgeHtml(nudgeG);
      ok('invitation : un invité voit « Créer mon profil » avec son prénom de partie', nudge.indexOf('signup-nudge-go')>0 && nudge.indexOf('« Léa »')>0, nudge.slice(0,80));
      currentProfile = { key:'k', pseudo:'Léa' }; ok('invitation : rien pour un joueur déjà connecté', signupNudgeHtml(nudgeG)==='');
      currentProfile = null; signupNudgeHidden = true; ok('invitation : fermée avec ✕, elle ne revient pas', signupNudgeHtml(nudgeG)===''); signupNudgeHidden = false; myId = oldMe; currentProfile = oldProf;
      // v75 : tournoi du dimanche (2026-10-18 est un dimanche ; 2026-10-19 un lundi)
      var sun1 = Date.UTC(2026,9,18,15), sun2 = Date.UTC(2026,9,18,18), mon = Date.UTC(2026,9,19,15);
      var tg = [{mode:'online',at:sun1,players:[{memberId:'m_a',rank:1},{memberId:'m_b',rank:2},{memberId:'m_c',rank:3},{memberId:'m_d',rank:4}]},
                {mode:'online',at:sun2,players:[{memberId:'m_b',rank:1},{memberId:'m_a',rank:2},{memberId:'m_c',rank:3},{memberId:'m_d',rank:4}]},
                {mode:'online',at:mon,players:[{memberId:'m_c',rank:1},{memberId:'m_a',rank:2},{memberId:'m_b',rank:3},{memberId:'m_d',rank:4}]}];
      var tr = computeTournaments(tg);
      ok('tournoi : seul le dimanche compte (le lundi est ignoré)', tr.length===1 && tr[0].games===2 && tr[0].key==='2026-10-18', JSON.stringify(tr));
      ok('tournoi : a et b ont 7 points (4+3 / 3+4), a gagne le départage (1 V chacun, même nombre de parties -> premier trouvé)', tr[0].ranked[0].pts===7 && tr[0].ranked[1].pts===7 && tr[0].ranked[2].pts===4 && tr[0].ranked[3].pts===2);
      ok('tournoi : un seul passage = pas classé', computeTournaments([tg[0]])[0].ranked.length===0);
      ok('tournoi : heure belge (dimanche 23h30 UTC = lundi 01h30 à Bruxelles)', tourneyDayOf(Date.UTC(2026,9,18,23,30)).weekday===1);
      ok('tournoi 1.5.0 : dimanche avant 21 h = invitation, dès 21 h = résultat, lundi = rien (heure belge)', tourneyPhase(Date.UTC(2026,9,18,18,30)).phase==='invite' && tourneyPhase(Date.UTC(2026,9,18,19,30)).phase==='result' && tourneyPhase(Date.UTC(2026,9,19,10,0)).phase===null && tourneyHourOf(Date.UTC(2026,9,18,19,30))===21);
      // v74 : contrats ruinés (pire ennemi / victime préférée)
      var rvRes = rivalStatsFromLog([{ bidOrder:['a','b','c'], trump:null, bids:{a:0,b:1,c:0}, tricksWon:{a:0,b:0,c:1}, played:[{suit:'H',rank:'9',value:9},{suit:'H',rank:'K',value:13},{suit:'H',rank:'A',value:14}] }]);
      ok('ennemi : c (As) ruine le contrat de b (Roi, 2e du pli) ; a ne perd rien', rvRes.b && rvRes.b.c===1 && !rvRes.a && !rvRes.c, JSON.stringify(rvRes));
      ok('ennemi : égalité entre deux voleurs = personne accusé', Object.keys(rivalStatsFromLog([{ bidOrder:['a','b','c'], trump:null, bids:{a:0,b:2,c:0}, tricksWon:{a:1,b:0,c:1}, played:[{suit:'H',rank:'9',value:9},{suit:'H',rank:'K',value:13},{suit:'H',rank:'A',value:14},{suit:'H',rank:'3',value:3},{suit:'H',rank:'A',value:14},{suit:'H',rank:'K',value:13}] }])).length===0);
      ok('ennemi : l\'historique des parties passées est embarqué', Object.keys(RIVALS_HISTORY).length>=30);
      var hcut = historicCuts('o_49KW_1790851103662', 'm_mul5tnvlb5fa');
      ok('coupes : l\'historique des parties passées est retrouvé (K.vroom, partie 49KW : 12 coupes, 12 gagnantes)', hcut && hcut.cuts===12 && hcut.cutWins===12 && !historicCuts('o_inconnue_1','m_x'));
      var lgSaveGames = league.games, mk = function(r1, r2, c1, c2){ return { id:'x'+c1, season:'x', mode:'online', at:1, rounds:5, players:[{ memberId:'A', name:'Alice', rank:r1, score:10, contracts:3, absDiff:2, cuts:c1, cutWins:c1 },{ memberId:'B', name:'Bob', rank:r2, score:5, contracts:2, absDiff:3, cuts:c2, cutWins:0 }] }; };
      league.games = [mk(1,2,6,1), mk(1,2,4,2), mk(2,1,5,3)];
      var crownSave = crown.holder, topRow = computeLeague('all','online').ranked[0], rowB = computeLeague('all','online').ranked[1];
      ok('coupes : A = 15 coupes en 3 parties dans ses stats', topRow.id==='A' && topRow.cuts===15 && topRow.cutGames===3, JSON.stringify([topRow.cuts, topRow.cutGames]));
      crown.holder = { memberId: topRow.id, userId:null, name: topRow.name, authUid:null };
      ok('couronne : affichée devant le premier dans le classement de la ligue (et pas devant les autres)', renderLeagueRow(topRow, 0, true).indexOf('class="crown"')>0 && renderLeagueRow(rowB, 1, true).indexOf('class="crown"')<0);
      crown.holder = crownSave;
      var nowSave = nowMs, dailyOut = [0,1,2].map(function(k){ nowMs = function(){ return (20000 + k) * 86400000; }; return leagueDailyStat(); }); nowMs = nowSave;
      ok('stat du jour : 3 stats différentes, une par jour, avec le nom du joueur', dailyOut.every(function(h){ return h.indexOf('Stat du jour')>0 && h.indexOf('Alice')>0; }) && new Set(dailyOut).size===3, dailyOut.map(function(h){ return h.slice(0,90); }).join(' | '));
      league.games = [mk(1,2,6,1)];
      ok('stat du jour : moins de 3 parties avec détail = rien d\'affiché', leagueDailyStat()==='');
      league.games = lgSaveGames;
      // v73 : partie légale EN VEILLE (LEGAL_READY = false) : rien d'affiché, rien de chargé chez Google
      var legalSave = LEGAL_READY; LEGAL_READY = false;
      ok('légal en veille : aucun lien légal à l\'accueil ni dans les Paramètres', renderEntry().indexOf('confidentialite.html')<0 && renderPrefsModal().indexOf('confidentialite.html')<0 && renderPrefsModal().indexOf('sec-consent-toggle')<0);
      var fb0 = window.firebase, act0 = 0, cs0 = localStorage.getItem(CONSENT_KEY), as0 = appCheckStarted; appCheckStarted = false;
      window.firebase = { appCheck: function(){ return { activate: function(){ act0++; } }; } }; window.firebase.appCheck.ReCaptchaV3Provider = function(){};
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ v:1, security:true, at:Date.now() })); startAppCheckIfAllowed();
      ok('légal en veille : reCAPTCHA (Google) n\'est jamais chargé, même si un ancien accord est enregistré', act0===0);
      if(cs0===null) localStorage.removeItem(CONSENT_KEY); else localStorage.setItem(CONSENT_KEY, cs0); window.firebase = fb0; appCheckStarted = as0;
      ok('code : un nouveau code fait 4 chiffres (1234, 0000, 4321 refusés ; 4821 accepté ; 6 chiffres refusé à la création)', validNewPin('4821') && !validNewPin('1234') && !validNewPin('0000') && !validNewPin('4321') && !validNewPin('1111') && !validNewPin('482916') && !validNewPin('481'));
      ok('code organisateur : 8 à 12 chiffres, sans suite ni répétition (12345678, 00000000, 12121212, 1234567 refusés ; 58302147 accepté) ; la connexion accepte 4 à 12 chiffres', validAdminPin('58302147') && validAdminPin('583021479415') && !validAdminPin('12345678') && !validAdminPin('00000000') && !validAdminPin('12121212') && !validAdminPin('1234567') && !validAdminPin('5830214794151') && validPin('4821') && validPin('58302147') && !validPin('123') && !validPin('12ab'));
      // 1.9.0 : mode frauduleux (qui a joué quoi, carte interdite ou non)
      (function(){
        var fg = { playerOrder:['a','b','c'], bidOrder:['a','b','c'], trumpCard:null, round:0, players:{ a:{name:'A'}, b:{name:'B'}, c:{name:'C'} }, settings:{ fraud:true },
          played:[{suit:'H',rank:'5',value:5},{suit:'S',rank:'2',value:2},{suit:'H',rank:'3',value:3},{suit:'H',rank:'9',value:9}], currentTrick:[], fraudLog:[] };
        var pl = fraudPlays(fg), oldDealt = dealtFor, oldMe = myId;
        ok('fraude : la reconstitution attribue chaque carte au bon joueur (le gagnant du pli 1 ouvre le pli 2)', pl.length===4 && pl[0].playerId==='a' && pl[1].playerId==='b' && pl[2].playerId==='c' && pl[3].playerId==='a' && pl[3].first===true && pl[1].led==='H');
        var hands = { b:[{suit:'S',rank:'2'},{suit:'H',rank:'8'}] };
        dealtFor = function(g, id){ return hands[id] || null; };
        var v1 = fraudVerdict(fg, 1); hands.b = [{suit:'S',rank:'2'},{suit:'S',rank:'4'}]; var v2 = fraudVerdict(fg, 1), v0 = fraudVerdict(fg, 0);
        ok('fraude : pas fourni alors qu\'il avait la couleur = triche ; vraiment sans la couleur = honnête ; l\'ouvreur ne peut pas tricher', v1 && v1.cheat===true && v2 && v2.cheat===false && v0 && v0.cheat===false);
        hands.c = null; ok('fraude : main inconnue = pas de verdict (rien n\'est puni)', fraudVerdict(fg, 2)===null);
        dealtFor = oldDealt; myId = 'a';
        var acc = fraudAccusable(fg); ok('fraude : on accuse les cartes des autres, jamais la première du pli ni la sienne', acc.length>0 && acc.every(function(p){ return p.playerId!=='a' && !p.first; }));
        fg.fraudLog = [{ round:0, k:1 }]; ok('fraude : une carte déjà jugée ne s\'accuse plus', fraudAccusable(fg).every(function(p){ return p.k!==1; }));
        myId = oldMe;
        ok('fraude : mode frauduleux = hors ligue', onlineLeagueCheck(fg).indexOf('frauduleux')>0 && fraudOn(fg) && !fraudOn({ settings:{} }));
        // 1.10.0 : nouveauté sur l'accueil et aucun robot
        var oldV = visiteState, oldP = null; try{ oldP = localStorage.getItem('rikiki_fraud_promo'); localStorage.removeItem('rikiki_fraud_promo'); }catch(e){}
        visiteState = 'dismissed'; var promo1 = fraudPromoHtml(); visiteState = 'pending'; var promo2 = fraudPromoHtml();
        try{ localStorage.setItem('rikiki_fraud_promo', '1'); }catch(e){} visiteState = 'dismissed'; var promo3 = fraudPromoHtml();
        visiteState = oldV; try{ if(oldP===null) localStorage.removeItem('rikiki_fraud_promo'); else localStorage.setItem('rikiki_fraud_promo', oldP); }catch(e){}
        ok('fraude : la carte « Nouveau » s\'affiche (sauf pendant la visite des nouveaux, et une fois fermée)', promo1.indexOf('fraud-create')>0 && promo2==='' && promo3==='');
        ok('fraude : une partie frauduleuse démarre en rapide, 10 s par tour, hors ligue', FRAUD_SETTINGS.fraud===true && FRAUD_SETTINGS.league===false && FRAUD_SETTINGS.direction==='quick' && FRAUD_SETTINGS.turnTimer===10 && FRAUD_SETTINGS.startSize===5);
      })();
      ok('version : « ancienne version » seulement si le joueur est vraiment en retard (même version ou plus récente = rien ; ancien numéro entier ou absent = signalé)', !playerIsBehind(APP_VERSION) && !playerIsBehind('99.0.0') && playerIsBehind('0.5.0') && playerIsBehind('79') && playerIsBehind(undefined));
      // 1.4.0 : signalement de bug (contenu, échappement, envoi + relecture côté organisateur)
      (function(){
        var r = buildBugReport('Ça bloque <b>ici</b>\u0001 ' + 'x'.repeat(900), 'auto', { version:'9.9.9', ua:'UA'.repeat(200), errors:[1,2,3,4,5,6,7].map(function(i){ return { at:i, m:'e'+i+'y'.repeat(300) }; }), at:123 });
        ok('bug : le texte est limité à 500 signes, sans caractère de contrôle ; au plus 5 erreurs de 180 signes ; type « auto »', r.msg.length===500 && r.msg.indexOf('\u0001')<0 && r.ctx.errors.length===5 && r.ctx.errors[4].m.length===180 && r.ctx.ua.length===160 && r.kind==='auto' && r.__plain.v==='9.9.9' && r.__plain.msg.length===200);
        ok('bug : un type inconnu devient « manuel »', buildBugReport('abc def', 'zzz', {}).kind==='manuel');
        var html = bugListHtml([{ id:'a_1', at:Date.now(), msg:'<img src=x onerror=alert(1)>', kind:'manuel', ctx:{ v:'1', who:'<i>Tom</i>', errors:[{ m:'<script>' }] } }]);
        ok('bug : la liste de l\'organisateur échappe tout le texte du joueur', html.indexOf('<img')<0 && html.indexOf('<script>')<0 && html.indexOf('<i>Tom')<0 && html.indexOf('&lt;img')>=0);
      })();
      ok('code : à la connexion, les codes de 4 à 12 chiffres sont acceptés', validPin('4821') && validPin('482916') && !validPin('48') && !validPin('4829163123456'));
      LEGAL_READY = true; // les contrôles suivants vérifient la partie légale activée
      // v73 : vie privée et accessibilité
      ok('GIF : seul static.klipy.com est accepté (ni un autre site, ni un faux « klipy.com » dans le chemin)', looksLikeGifUrl('https://static.klipy.com/ii/abc/def.gif') && !looksLikeGifUrl('https://evil.example/pixel.gif') && !looksLikeGifUrl('https://evil.example/x?klipy.com') && !looksLikeGifUrl('https://static.klipy.com.evil.example/a.gif') && !looksLikeGifUrl('http://static.klipy.com/a.gif'));
      var gifSave = gifConsent(); gifConsentSet(false);
      var gifMsg = { gif:'https://static.klipy.com/ii/abc/def.gif', name:'Léa' };
      ok('GIF : sans accord, aucune image n\'est chargée (bouton « toucher pour afficher » à la place)', chatBodyHtml(gifMsg).indexOf('<img')<0 && chatBodyHtml(gifMsg).indexOf('gif-allow')>0);
      gifConsentSet(true);
      ok('GIF : avec accord, l\'image s\'affiche avec une description (alt) qui dit qui l\'a envoyée', chatBodyHtml(gifMsg).indexOf('alt="GIF envoyé par Léa"')>0);
      ok('GIF : un GIF venant d\'un autre site n\'est jamais affiché, même avec accord', chatBodyHtml({ gif:'https://evil.example/pixel.gif' }).indexOf('<img')<0);
      if(!gifSave) gifConsentSet(false);
      var consentSave = localStorage.getItem(CONSENT_KEY), fbSave = window.firebase, ufSave = usingFirebase, scrSave = screen, acs = appCheckStarted, activated = 0;
      localStorage.removeItem(CONSENT_KEY); appCheckStarted = false;
      window.firebase = { appCheck: function(){ return { activate: function(){ activated++; } }; } }; window.firebase.appCheck.ReCaptchaV3Provider = function(){};
      var croot = document.getElementById('consent-root'); if(!croot){ croot = document.createElement('div'); croot.id = 'consent-root'; document.body.appendChild(croot); }
      usingFirebase = true; screen = 'entry'; consentSig = ''; renderConsent();
      var bannerShown = !!croot.querySelector('.consent');
      startAppCheckIfAllowed();
      ok('consentement : bannière visible sans choix, et reCAPTCHA PAS chargé tant que l\'utilisateur n\'a pas dit oui', bannerShown && activated===0 && securityConsent()===null);
      croot.querySelector('[data-consent="no"]').click();
      ok('consentement : « Refuser » enregistre le refus, cache la bannière et ne charge pas reCAPTCHA', securityConsent()===false && !croot.querySelector('.consent') && activated===0);
      localStorage.removeItem(CONSENT_KEY); consentSig = ''; renderConsent(); croot.querySelector('[data-consent="yes"]').click();
      ok('consentement : « Accepter » enregistre l\'accord et charge reCAPTCHA une seule fois', securityConsent()===true && activated===1);
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ v:1, security:true, at: Date.now() - 400*86400000 }));
      ok('consentement : un choix vieux de plus de 12 mois est redemandé', securityConsent()===null);
      screen = 'game'; localStorage.removeItem(CONSENT_KEY); consentSig = 'x'; renderConsent();
      ok('consentement : jamais de bannière devant les cartes (écran de partie)', !croot.querySelector('.consent'));
      if(consentSave===null) localStorage.removeItem(CONSENT_KEY); else localStorage.setItem(CONSENT_KEY, consentSave);
      window.firebase = fbSave; usingFirebase = ufSave; screen = scrSave; appCheckStarted = acs; consentSig = ''; renderConsent();
      var langAv3 = LANG; LANG = 'fr'; var okFr = ['confidentialite.html','conditions.html','cookies.html','mentions-legales.html'].every(function(h){ return renderEntry().indexOf('href="'+h+'"')>0; });
      LANG = 'en'; var okEn = ['confidentialite.en.html','conditions.en.html','cookies.en.html','mentions-legales.en.html'].every(function(h){ return renderEntry().indexOf('href="'+h+'"')>0; }); LANG = langAv3; // la langue du navigateur varie (Mac en français, GitHub en anglais)
      ok('liens légaux : confidentialité, conditions, cookies et mentions légales à l\'accueil', okFr && okEn, 'fr='+okFr+' en='+okEn);
      // v73 : parcours de profil — un choix clair, un bouton par écran, confirmation visible
      var cpSave = currentProfile, tabSave = profileUi.tab, flashSave = profileFlash, hpSave = homeProfileOpen; currentProfile = null; homeProfileOpen = true;
      profileUi.tab = null; var chooser = renderEntry();
      ok('profil : à l\'ouverture, deux choix clairs (créer / me connecter) et aucun champ', chooser.indexOf('data-tab="create"')>0 && chooser.indexOf('data-tab="login"')>0 && chooser.indexOf('id="profilePin"')<0);
      profileUi.tab = 'create'; var pform = renderEntry();
      ok('profil : écran « Créer » = un seul bouton Créer, la case 13 ans + conditions, pas de bouton Se connecter', pform.indexOf('data-action="profile-create"')>0 && pform.indexOf('id="profileTerms"')>0 && pform.indexOf('data-action="profile-login"')<0, pform.slice(0,60));
      profileUi.tab = 'login'; var lform = renderEntry();
      ok('profil : écran « Connexion » = un seul bouton Se connecter, pas de case, pas de bouton Créer', lform.indexOf('data-action="profile-login"')>0 && lform.indexOf('data-action="profile-create"')<0 && lform.indexOf('id="profileTerms"')<0);
      profileUi.err = 'Pseudo inconnu. Pour le créer, clique « Créer mon profil ».'; var unk = renderEntry(); profileUi.err = 'Ce pseudo est déjà pris. Si c\'est le tien, clique « Se connecter ».'; var taken = renderEntry(); profileUi.err = '';
      ok('profil : après une erreur, la bonne porte est proposée (« Créer ce profil » / « C\'est moi : me connecter »)', unk.indexOf('Créer ce profil')>0 && taken.indexOf('C\'est moi : me connecter')>0);
      profileFlash = { kind:'created', pseudo:'<b>Léa</b>', at:Date.now() }; var fl = renderEntry();
      ok('profil : message « Profil créé ! » affiché après la création (et le pseudo est protégé contre le HTML)', fl.indexOf('✅ Profil créé')>0 && fl.indexOf('&lt;b&gt;Léa')>0 && fl.indexOf('<b>Léa</b>')<0);
      profileFlash = { kind:'login', pseudo:'Léa', at:Date.now() }; ok('profil : message « Connecté » après une connexion', renderEntry().indexOf('✅ Connecté')>0);
      profileFlash = null; ok('accueil : un invité voit clairement qu\'il est invité', renderEntry().indexOf('Invité')>0);
      currentProfile = { key:'lea', pseudo:'Léa', playerId:'p-x', color:'#C9A24B' }; ok('accueil : un joueur connecté voit « Profil connecté »', renderEntry().indexOf('Profil connecté')>0);
      currentProfile = cpSave; profileUi.tab = tabSave; profileFlash = flashSave; homeProfileOpen = hpSave;
      var cr = function(hex, ink){ var g = function(h){ var n = parseInt(h.slice(1),16), f = function(v){ v /= 255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*f((n>>16)&255)+0.7152*f((n>>8)&255)+0.0722*f(n&255); }; var a = g(hex), b = g(ink); return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05); };
      var palette = ['#C9A24B','#5E7CE2','#E2B357','#FF7A3D','#7FD6A8','#E46A8A','#9A7BE0','#4FB3BF','#FFFFFF','#111111','#2E8B57','#8A2BE2'];
      ok('contraste : l\'initiale d\'un joueur est lisible (4,5:1 au moins) sur toute couleur de pastille', palette.every(function(c){ return cr(c, inkOn(c)) >= 4.5; }), palette.map(function(c){ return c+':'+cr(c, inkOn(c)).toFixed(1); }).join(' '));
      LEGAL_READY = false; var pform0 = (function(){ var cp = currentProfile, ts = profileUi.tab, hp = homeProfileOpen; currentProfile = null; homeProfileOpen = true; profileUi.tab = 'create'; var h = renderEntry(); currentProfile = cp; profileUi.tab = ts; homeProfileOpen = hp; return h; })();
      ok('légal en veille : pas de case « conditions » à la création du profil (code à 4 chiffres affiché)', pform0.indexOf('id="profileTerms"')<0 && pform0.indexOf('Code (4 chiffres)')>0);
      LEGAL_READY = legalSave;
      var appEl = document.getElementById('app'); a11yPass();
      var noLabel = [].slice.call(document.querySelectorAll('#app input:not([type=hidden]), #app select, #app textarea')).filter(function(f){ return !(f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || f.closest('label') || (f.id && document.querySelector('label[for="'+f.id+'"]'))); });
      ok('accessibilité : tous les champs de l\'écran ont une étiquette', noLabel.length===0, noLabel.map(function(f){ return f.id||f.type; }).join(','));
      var noCard = [].slice.call(document.querySelectorAll('#app .card')).filter(function(c){ return !(c.getAttribute('aria-label') || c.getAttribute('aria-hidden')==='true'); });
      ok('accessibilité : toutes les cartes affichées ont une description (ou sont masquées aux lecteurs car déjà portées par leur bouton)', noCard.length===0, String(noCard.length));
      var langAvant = LANG; LANG = 'fr'; var aFr = cardAriaLabel('S','A')==='As de pique' && cardAriaLabel('H','K')==='Roi de cœur' && cardAriaLabel('D','7')==='7 de carreau'; // la langue du navigateur varie (Mac en français, GitHub en anglais) : on fixe la langue
      LANG = 'en'; var aEn = cardAriaLabel('S','A')==='Ace of spades' && cardAriaLabel('H','K')==='King of hearts'; LANG = langAvant;
      ok('accessibilité : description des cartes en français et en anglais', aFr && aEn, 'fr='+aFr+' en='+aEn);
      ok('accessibilité : la page de départ déclare sa langue et une description', document.documentElement.getAttribute('lang') && !!document.querySelector('meta[name="description"]') && document.getElementById('app').tagName==='MAIN');
      var llSave = loadLeague; loadLeague = async function(){}; /* 1.17.3 : l'entrée au casino recharge la ligue, ce qui effacerait la ligue d'essai */ var lgG = league.games, lgM = league.members, lgL = league.loaded, lkey = prevMonthKey(), mb = monthBounds(lkey), DAYMS = 86400000; league.loaded = true;
      league.members = [{ id:'mA', name:'Ana', userId:myId }, { id:'mB', name:'Bob' }];
      var mkc = function(day, ra, rb){ return { id:'o_T_'+day, at: mb[0] + day*DAYMS, season:lkey, mode:'online', rounds:5, players:[{ memberId:'mA', name:'Ana', rank:ra, score:1 }, { memberId:'mB', name:'Bob', rank:rb, score:0 }] }; };
      league.games = [mkc(1,1,2), mkc(2,1,2), mkc(3,1,2)]; // Ana gagne 3 parties de suite : classée dès la 3e, donc 1re jusqu'à la fin du mois
      var dd = leagueTopDays(lkey, 'mA'), totalDays = (mb[1]-mb[0])/DAYMS;
      ok('jetons de départ : jours en 1re place = de la 3e partie à la fin du mois', Math.abs(dd.first - (totalDays-3)) < 0.01 && Math.abs(dd.top3 - dd.first) < 0.01 && Math.abs(dd.top10 - dd.first) < 0.01, JSON.stringify(dd));
      CASINO_GIFT = Object.assign({}, CASINO_GIFT, { until: 0 }); // le cadeau du jour ne doit pas fausser ces mesures
      try{ localStorage.removeItem('rikiki_wallet'); var wr0 = walletRef(); if(wr0) await wr0.delete(); localStorage.setItem('rikiki_wallet_meta', JSON.stringify({ rescueDay: dayKeyNow(), winsPaid: null, gamesPaid: 99, gift: '' })); }catch(e){} 
      var bankMe = await myCasinoBank(), rowMe = computeLeague(lkey, 'online').ranked.filter(function(r){ return r.id==='mA'; })[0];
      ok('jetons de départ : base = Elo du mois dernier (aucun bonus tant qu\'aucune partie ce mois-ci)', bankMe === Math.round(rowMe.elo) && casinoBonusFromDays(dd) > 0, bankMe+' / elo '+rowMe.elo);
      ok('jetons de départ : le bonus est plafonné', casinoBonusFromDays({ first:999, top3:999, top10:999 }) === CASINO_BONUS_MAX && casinoBonusFromDays({ first:0, top3:0, top10:0 }) === 0);
      var ckey = seasonOf(nowMs()), cm = monthBounds(ckey)[0]; league.games = [0, 1, 2].map(function(i){ return { id:'o_C_'+i, at: cm + 1 + i, season:ckey, mode:'online', rounds:5, players:[{ memberId:'mA', name:'Ana', rank:1, score:1 }, { memberId:'mB', name:'Bob', rank:2, score:0 }] }; }); // 3 victoires de suite au tout début du mois en cours
      var dCur = leagueTopDays(ckey, 'mA'), spent = (nowMs() - (cm + 3)) / DAYMS;
      ok('jetons de départ : le bonus compte le temps passé en haut du mois EN COURS, jusqu\'à maintenant', Math.abs(dCur.first - spent) < 0.05 && dCur.first > 0, JSON.stringify(dCur)+' / '+spent);
      try{ localStorage.removeItem('rikiki_wallet'); var wr0 = walletRef(); if(wr0) await wr0.delete(); localStorage.setItem('rikiki_wallet_meta', JSON.stringify({ rescueDay: dayKeyNow(), winsPaid: null, gamesPaid: 99, gift: '' })); }catch(e){} 
      ok('jetons de départ : sans classement du mois dernier, la base est 750 + le bonus du mois en cours', await myCasinoBank() === casinoBankFrom(CASINO_BASE_NEW, dCur), String(await myCasinoBank()));
      league.members = [{ id:'mX', name:'Zed', userId:'autre' }];
      try{ localStorage.removeItem('rikiki_wallet'); var wr0 = walletRef(); if(wr0) await wr0.delete(); localStorage.setItem('rikiki_wallet_meta', JSON.stringify({ rescueDay: dayKeyNow(), winsPaid: null, gamesPaid: 99, gift: '' })); }catch(e){} 
      ok('jetons de départ : sans fiche de ligue (invité, nouveau) = 750', await myCasinoBank() === CASINO_BASE_NEW);
      ok('jetons de départ : valeurs absentes ou folles = 750, bornes respectées', miniStartStack({ players:{ a:{}, b:{ bank:'x' }, c:{ bank:999999999 }, d:{ bank:1180 }, r:{ isBot:true, bank:3000 } } }, 'a') === 750 && miniStartStack({ players:{ b:{ bank:'x' } } }, 'b') === 750 && miniStartStack({ players:{ c:{ bank:999999999 } } }, 'c') === CASINO_BANK_MAX && miniStartStack({ players:{ d:{ bank:1180 } } }, 'd') === 1180 && miniStartStack({ players:{ r:{ isBot:true, bank:3000 } } }, 'r') === 750);
      league.games = lgG; league.members = lgM; league.loaded = lgL; loadLeague = llSave;
      var cv1 = casinoVisibleWith('#casino', null, false), cv2 = casinoVisibleWith('', '1', false), cv3 = casinoVisibleWith('', null, false), cv4 = casinoVisibleWith('#casino-off', '1', false), cv5 = casinoVisibleWith('', null, true);
      ok('statistiques des parties : comptage par jeu, salles vides et robots exclus', (function(){ var r = gameStatsFrom([{ status:'game_over', players:{a:{},b:{}} }, { kind:'poker', status:'poker_end', players:{a:{},b:{isBot:true}} }, { kind:'poker', status:'poker', players:{a:{},b:{}} }, { kind:'blackjack', status:'lobby', players:{a:{}} }]); return r.rikiki.all===1 && r.rikiki.done===1 && r.rikiki.multi===1 && r.poker.all===2 && r.poker.done===1 && r.poker.multi===1 && r.blackjack.all===0 && pctOf(1,4)==='25 %'; })());
      ok('Mini casino caché : visible seulement avec le lien secret (#casino), mémorisé, retiré par #casino-off, ou si CASINO_PUBLIC', cv1.show && cv1.store==='1' && cv2.show && !cv3.show && !cv4.show && cv4.store==='0' && cv5.show);
      ok('Mini casino caché : sans lui, la visite des nouveautés ne parle pas du casino (diapos et notes)', (function(){ var n = NEWS_SLIDES.filter(function(sl){ return !sl.casino; }).length, m = NEWS.items.filter(function(t){ return t.indexOf('<!--casino-->') < 0; }).length; return n === 3 && m >= 1 && NEWS_SLIDES.length === 9; })());
      await pollOpen(); var root0 = document.getElementById('news-root');
      newsStep = 0; renderPoll(); ok('visite des nouveautés : une seule diapo, la nouvelle (jetons par partie de Rikiki)', /Rikiki/i.test(root0.querySelector('.tt-title').innerText) && newsSlides().length===1 && root0.querySelectorAll('.tt-box').length===1);
      pollClose(); notesOpen = true; renderPoll(); ok('notes de version : tout le détail (nouveautés et corrections)', root0.querySelectorAll('.news-list li').length===NEWS.items.length+NEWS.fixes.length, root0.querySelectorAll('.news-list li').length);
      notesOpen = false; renderPoll();
      finish();
    }catch(e){ finish({ crash: String(e && e.message || e) }); }
  }
  window.__startBotsTest = run;
})();
