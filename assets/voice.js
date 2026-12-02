/* Vocal ouvert : maillage WebRTC (jusqu'à 4 joueurs). Signalisation par api.php (polling 1,2 s). Micro et HTTPS requis. */
(function(){
const V={on:false,stream:null,peers:{},names:{},since:0,timer:null,muted:false,me:0,fail:{},ice:[{urls:'stun:stun.l.google.com:19302'}]};
const css=document.createElement('style');
css.textContent='#voice{position:fixed;inset-inline-start:.7rem;bottom:.7rem;z-index:55;background:#1a1009ee;border:1px solid #c9964a66;border-radius:14px;padding:.6rem .8rem;max-width:min(330px,92vw);box-shadow:0 8px 24px #000a}#voice .vp{display:flex;align-items:center;gap:.4rem;margin:.3rem 0;flex-wrap:wrap}#voice button{padding:.3rem .6rem;font-size:.9rem}.dot{width:.6rem;height:.6rem;border-radius:50%;background:#a88;display:inline-block}.dot.ok{background:#7c9}.chatlog{max-height:7.5rem;overflow:auto;margin-bottom:.6rem}';
document.head.appendChild(css);
let box=null;
function B(){if(!box){box=document.createElement('div');box.id='voice';document.body.appendChild(box)}return box}
const sig=(to,type,payload)=>api('voice_signal',{code,to,type,payload:JSON.stringify(payload)}).catch(()=>{});
function closePeer(u){const P=V.peers[u];if(!P)return;try{P.pc.close()}catch(e){}if(P.audio){P.audio.srcObject=null;P.audio.remove()}delete V.peers[u]}
function mkPeer(u){
 const pc=new RTCPeerConnection({iceServers:V.ice}),P={pc,q:[],audio:null,muted:false};V.peers[u]=P;
 V.stream.getTracks().forEach(t=>pc.addTrack(t,V.stream));
 pc.onicecandidate=e=>{if(e.candidate)sig(u,'ice',e.candidate)};
 pc.ontrack=e=>{if(!P.audio){P.audio=document.createElement('audio');P.audio.autoplay=true;document.body.appendChild(P.audio)}P.audio.srcObject=e.streams[0]};
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){V.fail[u]=Date.now();closePeer(u)}window.voiceRender()};
 return P}
async function call(u){const P=mkPeer(u);await P.pc.setLocalDescription(await P.pc.createOffer());await sig(u,'offer',P.pc.localDescription)}
async function flush(P){for(const c of P.q.splice(0))await P.pc.addIceCandidate(c).catch(()=>{})}
async function onSig(s){
 const u=s.from,d=JSON.parse(s.payload);let P=V.peers[u];
 if(s.type==='offer'){if(P)closePeer(u);P=mkPeer(u);await P.pc.setRemoteDescription(d);await flush(P);await P.pc.setLocalDescription(await P.pc.createAnswer());await sig(u,'answer',P.pc.localDescription)}
 else if(s.type==='answer'&&P){await P.pc.setRemoteDescription(d);await flush(P)}
 else if(s.type==='ice'&&P){if(P.pc.remoteDescription)await P.pc.addIceCandidate(d).catch(()=>{});else P.q.push(d)}}
async function tick(){
 if(!V.on)return;
 try{const j=await api('voice_poll',{code,since:V.since});V.since=j.since;j.peers.forEach(p=>V.names[p.uid]=p.name);
  for(const s of j.signals)await onSig(s);
  for(const p of j.peers)if(p.uid!==V.me&&!V.peers[p.uid]&&V.me<p.uid&&(!V.fail[p.uid]||Date.now()-V.fail[p.uid]>10000))await call(p.uid);
  for(const u in V.peers)if(!j.peers.some(p=>String(p.uid)===u))closePeer(u);
  window.voiceRender()}catch(e){}
 V.timer=setTimeout(tick,1200)}
window.voiceJoin=async function(){
 try{V.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){alert(tr('Micro refusé ou indisponible'));return}
 try{if(typeof cfg!=='undefined'&&cfg.ice)V.ice=cfg.ice;const j=await api('voice_join',{code});V.me=j.me;V.since=j.since;V.on=true;V.muted=false;V.fail={};window.voiceRender();tick()}
 catch(e){alert(tr(e.message));V.stream.getTracks().forEach(t=>t.stop())}};
async function leave(){V.on=false;clearTimeout(V.timer);for(const u in V.peers)closePeer(u);if(V.stream)V.stream.getTracks().forEach(t=>t.stop());V.stream=null;try{await api('voice_leave',{code})}catch(e){}window.voiceRender()}
window.voiceLeave=leave;window.voiceStop=()=>{if(V.on)leave()};
window.voiceMute=()=>{V.muted=!V.muted;V.stream.getAudioTracks().forEach(t=>t.enabled=!V.muted);window.voiceRender()};
window.voicePeerMute=u=>{const P=V.peers[u];if(P){P.muted=!P.muted;if(P.audio)P.audio.muted=P.muted;window.voiceRender()}};
window.voiceRender=function(){
 const room=document.getElementById('room'),b=B();
 const ok=room&&!room.classList.contains('hide')&&typeof cur!=='undefined'&&cur&&cur.me>=0&&cur.players.filter(p=>!p.bot).length>1;
 b.style.display=ok?'':'none';if(!ok)return;
 if(!V.on){b.innerHTML='<button onclick="voiceJoin()">🎙 '+tr('Rejoindre le vocal')+'</button>';return}
 const ps=Object.keys(V.peers).map(u=>{const P=V.peers[u],c=P.pc.connectionState==='connected';
  return '<div class="vp"><span class="dot '+(c?'ok':'')+'"></span>'+esc(V.names[u]||'?')+' <small>'+tr(c?'connecté':'connexion…')+'</small> <button class="alt" onclick="voicePeerMute('+u+')">'+tr(P.muted?'Rétablir':'Couper')+'</button></div>'}).join('')||'<small>'+tr('Personne d’autre dans le vocal.')+'</small>';
 b.innerHTML='<b>🎙 '+tr('Vocal')+'</b><div>'+ps+'</div><div class="row"><button onclick="voiceMute()">'+tr(V.muted?'Activer mon micro':'Couper mon micro')+'</button><button class="alt" onclick="voiceLeave()">'+tr('Quitter le vocal')+'</button></div>'};
window.addEventListener('beforeunload',()=>{if(V.on)navigator.sendBeacon('api.php',new Blob([JSON.stringify({action:'voice_leave',code})],{type:'application/json'}))});
})();
