const http=require('http'),fs=require('fs'),path=require('path'),WebSocket=require('ws');
const SU=['♠','♥','♦','♣'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const team=p=>p%2,abs=(p,r)=>(13*p+r)%52;
const rooms=new Map();
const server=http.createServer((q,res)=>{
 const u=q.url.split('?')[0];
 if(u==='/'||u==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
 else{res.writeHead(404);res.end('not found')}
});
const wss=new WebSocket.Server({server});
const nm=(rm,p)=>rm.names[p]||('بوت '+(p+1));
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(G){if(G.deck.length<16){G.deck=[];for(let s=0;s<4;s++)for(let r=0;r<13;r++)G.deck.push({r,s});shuf(G.deck)}for(let p=0;p<4;p++)G.hand[p]=G.deck.splice(0,4)}
function newGame(rm){
 const G={M:[0,1,2,3].map(()=>[-1,-1,-1,-1]),hand:[[],[],[],[]],deck:[],cur:0,over:false,log:'بدأت اللعبة!',bots:rm.seats.map(s=>!s)};
 deal(G);rm.G=G;rm.phase='play'}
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
 if(m.t==='sw'){const a=abs(p,M[p][m.k]),b=abs(m.q,M[m.q][m.j]);M[p][m.k]=(b-13*p+52)%52;M[m.q][m.j]=(a-13*m.q+52)%52;return}
 if(m.to<=51){const o=who(G,p,m.to);if(o&&team(o[0])!==team(p)){M[o[0]][o[1]]=-1;G.log+=' وأكل حجر '+nm(rm,o[0])+'!'}}
 M[p][m.k]=m.to}
function score(G,p,m){const M=G.M;
 if(m.t==='sw')return(M[m.q][m.j]-M[p][m.k])*1.2+1;
 const r=M[p][m.k];let s=m.t==='out'?14:m.to-r;if(m.to>=52)s+=12;
 if(m.to<=51){const o=who(G,p,m.to);if(o&&team(o[0])!==team(p))s+=40+M[o[0]][o[1]]*1.5}return s}
function check(rm){const G=rm.G;for(const t of[0,1])if([t,t+2].every(p=>G.M[p].every(x=>x>=52))){G.over=true;G.log='🏁 فاز الفريق '+(t+1)+': '+nm(rm,t)+' و'+nm(rm,t+2);return true}return false}
function next(G){G.cur=(G.cur+1)%4;if(G.hand.every(h=>!h.length))deal(G)}
function snap(rm,c){const you=rm.seats.indexOf(c),G=rm.G;
 const o={t:'st',phase:rm.phase,you,room:rm.id,taken:rm.seats.map(x=>!!x),
  names:[0,1,2,3].map(s=>rm.names[s]||(rm.phase==='play'&&G&&G.bots[s]?'بوت '+(s+1):''))};
 if(rm.phase==='play'){Object.assign(o,{M:G.M,cur:G.cur,over:G.over,log:G.log,bots:G.bots,counts:G.hand.map(h=>h.length)});
  if(you>=0){o.hand=G.hand[you];if(G.cur===you&&!G.over)o.moves=G.hand[you].map(c=>legal(G,you,c.r))}}
 return o}
function bcast(rm){for(const c of rm.clients)if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)));sched(rm)}
function sched(rm){clearTimeout(rm.tm);const G=rm.G;if(rm.phase!=='play'||!G||G.over||!G.bots[G.cur])return;rm.tm=setTimeout(()=>botStep(rm),900)}
function botStep(rm){const G=rm.G;if(rm.phase!=='play'||G.over||!G.bots[G.cur])return;const p=G.cur;let best=null;
 G.hand[p].forEach((c,i)=>legal(G,p,c.r).forEach(m=>{const v=score(G,p,m)+Math.random();if(!best||v>best.v)best={v,i,m}}));
 if(best){const c=G.hand[p].splice(best.i,1)[0];G.log=nm(rm,p)+' لعب '+RK[c.r]+SU[c.s];applyM(rm,p,best.m)}
 else{const c=G.hand[p].splice(0,1)[0];G.log=nm(rm,p)+' رمى '+RK[c.r]+SU[c.s]}
 if(!check(rm))next(G);bcast(rm)}
function drop(rm,c){const s=rm.seats.indexOf(c);if(s<0)return;rm.seats[s]=null;rm.names[s]='';
 if(rm.phase==='play'&&rm.G){rm.G.bots[s]=true;rm.G.log=(c.name||'لاعب')+' طلع، وصار بوت مكانه'}}
wss.on('connection',c=>{
 c.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
  if(m.t==='join'){const id=String(m.room||'main').slice(0,64);let rm=rooms.get(id);
   if(!rm){rm={id,seats:[null,null,null,null],names:['','','',''],clients:new Set(),G:null,phase:'lobby',tm:null};rooms.set(id,rm)}
   c.rm=rm;c.name=String(m.name||'لاعب').slice(0,14);rm.clients.add(c);return bcast(rm)}
  const rm=c.rm;if(!rm)return;const G=rm.G,you=rm.seats.indexOf(c);
  if(m.t==='name'){c.name=String(m.name||'لاعب').slice(0,14);if(you>=0)rm.names[you]=c.name}
  else if(m.t==='sit'){const s=m.s|0;if(s<0||s>3||you>=0&&rm.phase==='play')return;
   if(rm.phase==='lobby'&&!rm.seats[s]){drop(rm,c);rm.seats[s]=c;rm.names[s]=c.name}
   else if(rm.phase==='play'&&G.bots[s]&&you<0){rm.seats[s]=c;rm.names[s]=c.name;G.bots[s]=false;G.log=c.name+' جلس مكان البوت'}}
  else if(m.t==='stand'){if(rm.phase==='lobby')drop(rm,c)}
  else if(m.t==='start'){if(rm.phase==='lobby'&&you>=0)newGame(rm)}
  else if(m.t==='restart'){if(rm.phase==='play'&&G.over&&you>=0)rm.phase='lobby'}
  else if(m.t==='play'||m.t==='discard'){
   if(rm.phase!=='play'||G.over||G.cur!==you||you<0)return;
   const card=G.hand[you][m.i|0];if(!card)return;const ms=legal(G,you,card.r);
   if(m.t==='play'){const mv=ms[m.m|0];if(!mv)return;G.hand[you].splice(m.i|0,1);G.log=nm(rm,you)+' لعب '+RK[card.r]+SU[card.s];applyM(rm,you,mv)}
   else{if(ms.length)return;G.hand[you].splice(m.i|0,1);G.log=nm(rm,you)+' رمى '+RK[card.r]+SU[card.s]}
   if(!check(rm))next(G)}
  bcast(rm)});
 c.on('close',()=>{const rm=c.rm;if(!rm)return;rm.clients.delete(c);drop(rm,c);
  if(!rm.clients.size){clearTimeout(rm.tm);rooms.delete(rm.id)}else bcast(rm)});
});
server.listen(process.env.PORT||3000,()=>console.log('Jakaro server up'));
