const http=require('http'),fs=require('fs'),path=require('path'),WebSocket=require('ws');
const CID='1583857547670986875';
const SU=['♠','♥','♦','♣'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const team=p=>p%2,abs=(p,r)=>(13*p+r)%52;
const rooms=new Map();
const okAv=v=>typeof v==='string'&&v.length<200&&v.startsWith('https://cdn.discordapp.com/')?v:'';
const cleanName=v=>String(v||'لاعب').slice(0,14);
const server=http.createServer((q,res)=>{
 const u=q.url.split('?')[0];
 if(q.method==='POST'&&u==='/api/token'){
  let b='';q.on('data',d=>{b+=d;if(b.length>1e4)q.destroy()});
  q.on('end',async()=>{try{
   const code=JSON.parse(b).code;
   const r=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:CID,client_secret:process.env.DISCORD_CLIENT_SECRET||'',grant_type:'authorization_code',code})});
   const j=await r.json();
   res.writeHead(r.ok?200:400,{'Content-Type':'application/json'});res.end(JSON.stringify({access_token:j.access_token}));
  }catch(e){res.writeHead(500,{'Content-Type':'application/json'});res.end('{}')}});
  return}
 if(u==='/'||u==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
 else{res.writeHead(404);res.end('not found')}
});
const wss=new WebSocket.Server({server});
const nm=(rm,p)=>rm.names[p]||('بوت '+(p+1));
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(G){if(G.deck.length<16){G.deck=[];for(let s=0;s<4;s++)for(let r=0;r<13;r++)G.deck.push({r,s});shuf(G.deck)}for(let p=0;p<4;p++)G.hand[p]=G.deck.splice(0,4)}
function newGame(rm){
 rm.gid=(rm.gid||0)+1;
 const G={gid:rm.gid,seq:0,last:null,animMs:0,M:[0,1,2,3].map(()=>[-1,-1,-1,-1]),hand:[[],[],[],[]],deck:[],cur:0,over:false,log:'بدأت اللعبة!',bots:rm.seats.map(s=>!s)};
 deal(G);rm.G=G;rm.phase='play'}
const mark=(G,o)=>{G.seq++;o.id=G.gid+':'+G.seq;G.last=o;return o};
function who(G,p,r){const a=abs(p,r);for(let q=0;q<4;q++)for(let k=0;k<4;k++){const x=G.M[q][k];if(x>=0&&x<=51&&abs(q,x)===a)return[q,k]}return null}
function legal(G,p,c){
 const M=G.M,out=[],rk=RK[c];
 const st=rk==='A'?[1,11]:rk==='K'?[13]:rk==='Q'?[12]:rk==='J'?[]:rk==='4'?[-4]:[parseInt(rk)];
 if(rk==='A'||rk==='K'){const k0=M[p].indexOf(-1);if(k0>=0){const o=who(G,p,0);if(!o||team(o[0])!==team(p))out.push({k:k0,to:0,t:'out'})}}
 M[p].forEach((r,k)=>{if(r<0)return;for(const n of st){const t=r+n;if(t<0||t>55)continue;if(n<0&&r>=52)continue;
  if(t<=51){const o=who(G,p,t);if(o&&team(o[0])===team(p))continue}else if(M[p].some((x,j)=>j!==k&&x===t))continue;
  out.push({k,to:t,t:'mv'})}});
 if(rk==='J')M[p].forEach((r,k)=>{if(r<0||r>51)return;for(let q=0;q<4;q++){if(team(q)===team(p))continue;M[q].forEach((x,j)=>{if(x>=0&&x<=51)out.push({k,t:'sw',q,j})})}});
 return out}
function applyM(rm,p,m){const G=rm.G,M=G.M;
 if(m.t==='sw'){const fa=M[p][m.k],fb=M[m.q][m.j],a=abs(p,fa),b=abs(m.q,fb);
  M[p][m.k]=(b-13*p+52)%52;M[m.q][m.j]=(a-13*m.q+52)%52;
  mark(G,{t:'sw',p,k:m.k,q:m.q,j:m.j,fa,ta:M[p][m.k],fb,tb:M[m.q][m.j]});G.animMs=1100;return}
 let cap=null;
 if(m.to<=51){const o=who(G,p,m.to);if(o&&team(o[0])!==team(p)){cap={q:o[0],j:o[1],from:M[o[0]][o[1]]};M[o[0]][o[1]]=-1;G.log+=' وأكل حجر '+nm(rm,o[0])+'!'}}
 const from=M[p][m.k];M[p][m.k]=m.to;
 mark(G,{t:m.t==='out'?'out':'mv',p,k:m.k,from,to:m.to,cap});
 G.animMs=(m.t==='out'?450:Math.abs(m.to-from)*170)+(cap?500:0)+150}
function discard(G,p){mark(G,{t:'dc',p});G.animMs=250}
function score(G,p,m){const M=G.M;
 if(m.t==='sw')return(M[m.q][m.j]-M[p][m.k])*1.2+1;
 const r=M[p][m.k];let s=m.t==='out'?14:m.to-r;if(m.to>=52)s+=12;
 if(m.to<=51){const o=who(G,p,m.to);if(o&&team(o[0])!==team(p))s+=40+M[o[0]][o[1]]*1.5}return s}
function check(rm){const G=rm.G;for(const t of[0,1])if([t,t+2].every(p=>G.M[p].every(x=>x>=52))){G.over=true;G.log='🏁 فاز الفريق '+(t+1)+': '+nm(rm,t)+' و'+nm(rm,t+2);return true}return false}
function next(G){G.cur=(G.cur+1)%4;if(G.hand.every(h=>!h.length))deal(G)}
function snap(rm,c){const you=rm.seats.indexOf(c),G=rm.G;
 const o={t:'st',phase:rm.phase,you,room:rm.id,taken:rm.seats.map(x=>!!x),
  names:[0,1,2,3].map(s=>rm.names[s]||(rm.phase==='play'&&G&&G.bots[s]?'بوت '+(s+1):'')),
  avatars:[0,1,2,3].map(s=>rm.avs[s]||'')};
 if(rm.phase==='play'){Object.assign(o,{M:G.M,cur:G.cur,over:G.over,log:G.log,bots:G.bots,last:G.last,counts:G.hand.map(h=>h.length)});
  if(you>=0){o.hand=G.hand[you];if(G.cur===you&&!G.over)o.moves=G.hand[you].map(c=>legal(G,you,c.r))}}
 return o}
function bcast(rm){for(const c of rm.clients)if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)));sched(rm)}
function sched(rm){clearTimeout(rm.tm);const G=rm.G;if(rm.phase!=='play'||!G||G.over||!G.bots[G.cur])return;rm.tm=setTimeout(()=>botStep(rm),600+(G.animMs||300))}
function botStep(rm){const G=rm.G;if(rm.phase!=='play'||G.over||!G.bots[G.cur])return;const p=G.cur;let best=null;
 G.hand[p].forEach((c,i)=>legal(G,p,c.r).forEach(m=>{const v=score(G,p,m)+Math.random();if(!best||v>best.v)best={v,i,m}}));
 if(best){const c=G.hand[p].splice(best.i,1)[0];G.log=nm(rm,p)+' لعب '+RK[c.r]+SU[c.s];applyM(rm,p,best.m)}
 else{const c=G.hand[p].splice(0,1)[0];G.log=nm(rm,p)+' رمى '+RK[c.r]+SU[c.s];discard(G,p)}
 if(!check(rm))next(G);bcast(rm)}
function drop(rm,c){const s=rm.seats.indexOf(c);if(s<0)return;rm.seats[s]=null;rm.names[s]='';rm.avs[s]='';
 if(rm.phase==='play'&&rm.G){rm.G.bots[s]=true;rm.G.log=(c.name||'لاعب')+' طلع، وصار بوت مكانه'}}
function seatIn(rm,c){ // جلوس تلقائي: مقعد فاضي في الصالة، أو مكان أول بوت أثناء اللعب
 if(rm.seats.indexOf(c)>=0)return;
 let s=-1;
 if(rm.phase==='lobby')s=rm.seats.findIndex(x=>!x);
 else if(rm.G)s=rm.G.bots.findIndex((b,i)=>b&&!rm.seats[i]);
 if(s<0)return;
 rm.seats[s]=c;rm.names[s]=c.name;rm.avs[s]=c.avatar||'';
 if(rm.phase==='play'){rm.G.bots[s]=false;rm.G.log=c.name+' جلس مكان البوت'}}
wss.on('connection',c=>{
 c.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
  if(m.t==='join'){const id=String(m.room||'main').slice(0,64);let rm=rooms.get(id);
   if(!rm){rm={id,seats:[null,null,null,null],names:['','','',''],avs:['','','',''],clients:new Set(),G:null,phase:'lobby',tm:null,pick:null};rooms.set(id,rm)}
   c.rm=rm;c.name=cleanName(m.name);c.avatar=okAv(m.avatar);rm.clients.add(c);
   if(m.first&&rm.pick&&c.readyState===1)c.send(JSON.stringify({t:'go',g:rm.pick}));
   return bcast(rm)}
  const rm=c.rm;if(!rm)return;const G=rm.G,you=rm.seats.indexOf(c);
  if(m.t==='sync'){if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)));return}
  if(m.t==='name'||m.t==='profile'){c.name=cleanName(m.name);if(m.t==='profile')c.avatar=okAv(m.avatar);
   if(you>=0){rm.names[you]=c.name;rm.avs[you]=c.avatar||''}}
  else if(m.t==='pick'){
   if(m.g==='jakaro'){rm.pick='jakaro';seatIn(rm,c);
    if(rm.phase==='lobby'&&rm.seats.indexOf(c)>=0)newGame(rm);
    const g=JSON.stringify({t:'go',g:'jakaro'});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)})}}
  else if(m.t==='auto'){seatIn(rm,c)}
  else if(m.t==='leave'){drop(rm,c)}
  else if(m.t==='sit'){const s=m.s|0;if(s<0||s>3||you>=0&&rm.phase==='play')return;
   if(rm.phase==='lobby'&&!rm.seats[s]){drop(rm,c);rm.seats[s]=c;rm.names[s]=c.name;rm.avs[s]=c.avatar||''}
   else if(rm.phase==='play'&&G.bots[s]&&you<0){rm.seats[s]=c;rm.names[s]=c.name;rm.avs[s]=c.avatar||'';G.bots[s]=false;G.log=c.name+' جلس مكان البوت'}}
  else if(m.t==='stand'){if(rm.phase==='lobby')drop(rm,c)}
  else if(m.t==='start'){if(rm.phase==='lobby'&&you>=0)newGame(rm)}
  else if(m.t==='restart'){if(rm.phase==='play'&&G.over&&you>=0)newGame(rm)}
  else if(m.t==='play'||m.t==='discard'){
   if(rm.phase!=='play'||G.over||G.cur!==you||you<0)return;
   const card=G.hand[you][m.i|0];if(!card)return;const ms=legal(G,you,card.r);
   if(m.t==='play'){const mv=ms[m.m|0];if(!mv)return;G.hand[you].splice(m.i|0,1);G.log=nm(rm,you)+' لعب '+RK[card.r]+SU[card.s];applyM(rm,you,mv)}
   else{if(ms.length)return;G.hand[you].splice(m.i|0,1);G.log=nm(rm,you)+' رمى '+RK[card.r]+SU[card.s];discard(G,you)}
   if(!check(rm))next(G)}
  bcast(rm)});
 c.on('close',()=>{const rm=c.rm;if(!rm)return;rm.clients.delete(c);drop(rm,c);
  if(!rm.clients.size){clearTimeout(rm.tm);rooms.delete(rm.id)}else bcast(rm)});
});
server.listen(process.env.PORT||3000,()=>console.log('Jakaro server up'));
