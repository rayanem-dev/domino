/* Vocal ouvert : maillage WebRTC (jusqu'à 4 joueurs). Signalisation par api.php (polling 1,2 s). Micro et HTTPS requis.
   Automatique : dès qu'une salle compte au moins 2 joueurs humains, chacun rejoint le vocal (le navigateur demande l'autorisation du micro).
   Chacun peut ensuite couper son micro ou quitter ; s'il quitte, il n'est plus rejoint automatiquement dans cette salle. */
(function(){
const V={on:false,stream:null,peers:{},names:{},since:0,timer:null,muted:false,me:0,fail:{},fails:{},pend:{},auto:{},denied:false,
 ice:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const css=document.createElement('style');
css.textContent='#voice{position:fixed;top:.6rem;inset-inline-start:.7rem;z-index:55;background:#1a1009ee;border:1px solid #c9964a66;border-radius:14px;padding:.35rem .6rem;max-width:calc(100vw - 5.2rem);box-shadow:0 6px 18px #000a;display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .5rem;font-size:.85rem;color:#f1e6d0}#voice button{padding:.25rem .55rem;font-size:.9rem;min-width:2rem}#voice .vp{display:flex;align-items:center;gap:.3rem}#voice small{color:#b9a98f}.dot{width:.6rem;height:.6rem;border-radius:50%;background:#8a6a43;display:inline-block}.dot.ok{background:#5fd07a}.dot.bad{background:#d9534f}html[data-theme=light] #voice{background:#fff6e4ee;color:#2a1b11}';
document.head.appendChild(css);
let box=null;
function B(){if(!box){box=document.createElement('div');box.id='voice';document.body.appendChild(box)}return box}
const optedOut=()=>{try{return sessionStorage.getItem('voiceoff-'+code)==='1'}catch(e){return false}};
const sig=(to,type,payload)=>api('voice_signal',{code,to,type,payload:JSON.stringify(payload)}).catch(()=>{});
function closePeer(u){const P=V.peers[u];if(!P)return;try{P.pc.close()}catch(e){}if(P.audio){P.audio.srcObject=null;P.audio.remove()}delete V.peers[u]}
function mkPeer(u){
 const pc=new RTCPeerConnection({iceServers:V.ice}),P={pc,q:[],audio:null,muted:false,t0:Date.now()};V.peers[u]=P;
 V.stream.getTracks().forEach(t=>pc.addTrack(t,V.stream));
 pc.onicecandidate=e=>{if(e.candidate)sig(u,'ice',e.candidate)};
 pc.ontrack=e=>{if(!P.audio){P.audio=document.createElement('audio');P.audio.autoplay=true;P.audio.playsInline=true;document.body.appendChild(P.audio)}P.audio.srcObject=e.streams[0];P.audio.play&&P.audio.play().catch(()=>{})};
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected')V.fails[u]=0;if(pc.connectionState==='failed'){V.fail[u]=Date.now();V.fails[u]=(V.fails[u]||0)+1;closePeer(u)}window.voiceRender()};
 return P}
async function call(u){const P=mkPeer(u);await P.pc.setLocalDescription(await P.pc.createOffer());await sig(u,'offer',P.pc.localDescription)}
async function flush(P){for(const c of P.q.splice(0))await P.pc.addIceCandidate(c).catch(()=>{})}
async function onSig(s){
 const u=s.from,d=JSON.parse(s.payload);let P=V.peers[u];
 if(s.type==='offer'){const pre=V.pend[u]||[];delete V.pend[u];if(P)closePeer(u);P=mkPeer(u);P.q.push(...pre);await P.pc.setRemoteDescription(d);await flush(P);await P.pc.setLocalDescription(await P.pc.createAnswer());await sig(u,'answer',P.pc.localDescription)}
 else if(s.type==='answer'&&P){await P.pc.setRemoteDescription(d);await flush(P)}
 else if(s.type==='ice'){ // un candidat peut arriver avant l'offre (requêtes parallèles) : on le garde au lieu de le perdre
  if(P){if(P.pc.remoteDescription)await P.pc.addIceCandidate(d).catch(()=>{});else P.q.push(d)}else(V.pend[u]=V.pend[u]||[]).push(d)}}
async function tick(){
 if(!V.on)return;
 try{const j=await api('voice_poll',{code,since:V.since});V.since=j.since;j.peers.forEach(p=>V.names[p.uid]=p.name);
  for(const s of j.signals)await onSig(s);
  for(const p of j.peers)if(p.uid!==V.me&&!V.peers[p.uid]&&V.me<p.uid&&(!V.fail[p.uid]||Date.now()-V.fail[p.uid]>8000))await call(p.uid);
  for(const u in V.peers){const P=V.peers[u];
   if(!j.peers.some(p=>String(p.uid)===u))closePeer(u);
   else if(P.pc.connectionState!=='connected'&&Date.now()-P.t0>18000){V.fail[u]=Date.now();V.fails[u]=(V.fails[u]||0)+1;closePeer(u)}}   // connexion bloquée trop longtemps : on réessaie
  window.voiceRender()}catch(e){}
 V.timer=setTimeout(tick,1200)}
window.voiceJoin=async function(silent){
 if(V.on||V.joining)return;V.joining=true;
 try{V.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});V.denied=false}
 catch(e){V.joining=false;V.denied=true;if(silent!==true)alert(tr('Micro refusé ou indisponible'));window.voiceRender();return}
 try{try{sessionStorage.removeItem('voiceoff-'+code)}catch(e){}if(typeof cfg!=='undefined'&&cfg.ice)V.ice=cfg.ice;const j=await api('voice_join',{code});V.me=j.me;V.since=j.since;V.on=true;V.muted=false;V.fail={};V.fails={};V.pend={};V.joining=false;window.voiceRender();tick()}
 catch(e){V.joining=false;if(silent!==true)alert(tr(e.message));V.stream.getTracks().forEach(t=>t.stop());V.stream=null}};
async function leave(manual){V.on=false;clearTimeout(V.timer);for(const u in V.peers)closePeer(u);if(V.stream)V.stream.getTracks().forEach(t=>t.stop());V.stream=null;
 if(manual){try{sessionStorage.setItem('voiceoff-'+code,'1')}catch(e){}}try{await api('voice_leave',{code})}catch(e){}window.voiceRender()}
window.voiceLeave=()=>leave(true);window.voiceStop=()=>{V.auto={};V.denied=false;if(V.on)leave(false)};
window.voiceMute=()=>{V.muted=!V.muted;V.stream.getAudioTracks().forEach(t=>t.enabled=!V.muted);window.voiceRender()};
window.voicePeerMute=u=>{const P=V.peers[u];if(P){P.muted=!P.muted;if(P.audio)P.audio.muted=P.muted;window.voiceRender()}};
window.voiceRender=function(){
 const room=document.getElementById('room'),b=B();
 const ok=room&&!room.classList.contains('hide')&&typeof cur!=='undefined'&&cur&&cur.me>=0&&cur.players.filter(p=>!p.bot).length>1;
 b.style.display=ok?'':'none';document.body.classList.toggle('avec-voix',!!ok);if(!ok)return;   // classe utilisée par theme.css pour réserver la place sur téléphone
 // vocal automatique : dès qu'on est plusieurs humains dans la salle, sauf si ce joueur a déjà quitté le vocal
 if(!V.on&&!V.joining&&!V.auto[code]&&!optedOut()){V.auto[code]=1;window.voiceJoin(true)}
 if(!V.on){b.innerHTML=(V.denied?'<small>'+tr('Micro refusé ou indisponible')+'</small>':'')+'<button onclick="voiceJoin()">🎙 '+tr('Rejoindre le vocal')+'</button>';return}
 const ps=Object.keys(V.peers).map(u=>{const P=V.peers[u],c=P.pc.connectionState==='connected',bad=(V.fails[u]||0)>=2&&!c;
  return '<span class="vp"><span class="dot '+(c?'ok':bad?'bad':'')+'"></span>'+esc(V.names[u]||'?')+' <small title="'+(bad?esc(tr('Le réseau bloque la connexion directe : un serveur relais (TURN) est nécessaire.')):'')+'">'+tr(c?'connecté':bad?'réseau bloqué':'connexion…')+'</small> <button class="alt" title="'+tr(P.muted?'Rétablir':'Couper')+'" onclick="voicePeerMute('+u+')">'+(P.muted?'🔈':'🔊')+'</button></span>'}).join('')||'<small>'+tr('Personne d’autre dans le vocal.')+'</small>';
 b.innerHTML='<b>🎙</b>'+ps+'<button title="'+tr(V.muted?'Activer mon micro':'Couper mon micro')+'" onclick="voiceMute()">'+(V.muted?'🔇':'🎤')+'</button><button class="alt" title="'+tr('Quitter le vocal')+'" onclick="voiceLeave()">✖</button>'};
window.addEventListener('beforeunload',()=>{if(V.on)navigator.sendBeacon('api.php',new Blob([JSON.stringify({action:'voice_leave',code})],{type:'application/json'}))});
})();
