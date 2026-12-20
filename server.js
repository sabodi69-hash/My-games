const http=require('http'),fs=require('fs'),path=require('path'),WebSocket=require('ws');
const CID='1583857547670986875';
const SU=['♠','♥','♦','♣'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const team=(G,p)=>G.ffa?p:p%2,abs=(p,r)=>(13*p+r)%52;
const rooms=new Map();
const STF=path.join(__dirname,'stats.json');let ST={};try{ST=JSON.parse(fs.readFileSync(STF,'utf8'))}catch(e){}
const SHF=path.join(__dirname,'shop.json');let SH={};try{SH=JSON.parse(fs.readFileSync(SHF,'utf8'))}catch(e){}
let shT=null;const shSave=()=>{clearTimeout(shT);shT=setTimeout(()=>{try{fs.writeFileSync(SHF,JSON.stringify(SH))}catch(e){}},1500)};
const WELCOME=50;   // نجوم هدية لكل لاعب جديد
const CARD=(bg,ink,red,edge,back)=>({bg,ink,red,edge,back});
const TBL=(felt,rim1,rim2,b1,b2,sk,bw)=>({felt,rim1,rim2,b1,b2,sk,bw});
const SHOP=[
 {id:'hc_green',c:'hc',n:'أخضر',p:0,ic:'#1f7a4b',v:'green'},{id:'hc_blue',c:'hc',n:'أزرق',p:40,ic:'#1f5fae',v:'blue'},
 {id:'hc_red',c:'hc',n:'أحمر',p:40,ic:'#a62b35',v:'red'},{id:'hc_teal',c:'hc',n:'تركوازي',p:40,ic:'#1a8a96',v:'teal'},
 {id:'hc_black',c:'hc',n:'أسود',p:40,ic:'#3c3f45',v:'black'},{id:'hc_purple',c:'hc',n:'بنفسجي',p:40,ic:'#5b3a96',v:'purple'},
 {id:'hs_grad',c:'hs',n:'تدرّج ناعم',p:0,ic:'🌅',v:'grad'},{id:'hs_pat',c:'hs',n:'زخارف ذهبية',p:60,ic:'🕌',v:'pat'},
 {id:'cc_white',c:'cc',n:'أبيض',p:0,ic:'#ffffff',v:CARD('#ffffff','#1b1f3b','#c4283c','#cfc9b8','#a3222f')},
 {id:'cc_cream',c:'cc',n:'كريمي',p:30,ic:'#f6edd6',v:CARD('#f6edd6','#3a2f1b','#b3262f','#c9b98f','#7a2e2e')},
 {id:'cc_sky',c:'cc',n:'سماوي',p:30,ic:'#e3efff',v:CARD('#e3efff','#14305a','#c0392b','#9fb8dc','#1f4f9a')},
 {id:'cc_rose',c:'cc',n:'وردي',p:30,ic:'#ffe4ea',v:CARD('#ffe4ea','#4a1a2c','#d1224b','#e3a9b8','#8a1d44')},
 {id:'cc_night',c:'cc',n:'ليلي',p:50,ic:'#232338',v:CARD('#232338','#e8e8f8','#ff6b7e','#0f0f1a','#4b3a8c')},
 {id:'cs_classic',c:'cs',n:'كلاسيك',p:0,ic:'🃏',v:'classic'},{id:'cs_modern',c:'cs',n:'عصري مدوّر',p:80,ic:'✨',v:'modern'},
 {id:'tc_wood',c:'tc',n:'خشب جوز',p:0,ic:'#98643b',v:TBL(null,'#98643b','#5b361b','#7a4e2b','#3b2412','#6e4422','#784e26')},
 {id:'tc_ebony',c:'tc',n:'أبنوس',p:50,ic:'#4a4f5c',v:TBL('#2b2f3a','#4a4f5c','#232630','#3a3f4b','#171a22','#2c303b','#2f3440')},
 {id:'tc_ivory',c:'tc',n:'عاج',p:50,ic:'#e8d9b8',v:TBL('#2f6b5a','#e8d9b8','#b39d73','#d9c7a1','#a38f66','#b8a47c','#c9b78f')},
 {id:'tc_royal',c:'tc',n:'ملكي',p:60,ic:'#8a66c9',v:TBL('#3b2a7a','#8a66c9','#3a2670','#6b4aa8','#2a1b52','#4a3380','#563c92')},
 {id:'tc_ocean',c:'tc',n:'محيط',p:50,ic:'#3f86a8',v:TBL('#14606f','#3f86a8','#1d4c66','#2b6d8f','#10364a','#1d5470','#235f7e')},
 {id:'ts_round',c:'ts',n:'دائرية',p:0,ic:'⭕',v:'round'},{id:'ts_oct',c:'ts',n:'مثمّنة',p:80,ic:'⬢',v:'oct'}
];
const DEF={hc:'hc_green',hs:'hs_grad',cc:'cc_white',cs:'cs_classic',tc:'tc_wood',ts:'ts_round'};
function shopOf(uid){const u=SH[uid]||(SH[uid]={sp:0,own:[],eq:{}});for(const c in DEF)if(!u.eq[c])u.eq[c]=DEF[c];return u}
function earnedOf(uid){let t=0;for(const k in ST){const e=ST[k]&&ST[k][uid];if(e)t+=e.w*10+e.g*2}return t}
const starsOf=uid=>uid?WELCOME+earnedOf(uid)-shopOf(uid).sp:0;
function shopMsg(uid){const u=shopOf(uid);return{t:'shopd',stars:starsOf(uid),own:u.own,eq:u.eq,items:SHOP}}
function sendShop(c){if(c.uid&&c.readyState===1)c.send(JSON.stringify(shopMsg(c.uid)))}
let stT=null;const stSave=()=>{clearTimeout(stT);stT=setTimeout(()=>{try{fs.writeFileSync(STF,JSON.stringify(ST))}catch(e){}},2000)};
// النقاط: فوز = 10، مشاركة = 2
const ptsOf=(rm,c)=>{const e=(ST[rm.lb||'global']||{})[c.uid];return e?e.w*10+e.g*2:0};
const topLb=k=>Object.values(ST[k||'global']||{}).map(e=>({n:e.n,a:e.a,w:e.w,g:e.g,p:e.w*10+e.g*2})).sort((a,b)=>b.p-a.p||b.w-a.w).slice(0,10);
const REACTS=['👍','😂','🔥','😮','😡','👏'];
function recordWin(rm){const G=rm.G;if(!G||!G.over||G.rec)return;G.rec=1;
 const win=new Set();if(G.ffa)win.add(G.rank[0]);else for(const t of[0,1])if(G.rank.includes(t)&&G.rank.includes(t+2)){win.add(t);win.add(t+2)}
 const lb=ST[rm.lb||'global']=ST[rm.lb||'global']||{};
 for(let p=0;p<4;p++){const u=rm.uids[p];if(!u||G.bots[p])continue;const e=lb[u]=lb[u]||{n:'',a:'',w:0,g:0};e.n=rm.names[p]||e.n;e.a=rm.avs[p]||e.a;e.g++;if(win.has(p))e.w++}
 stSave()}
const okAv=v=>typeof v==='string'&&v.length<200&&v.startsWith('https://cdn.discordapp.com/')?v:'';
const okUid=v=>/^\d{5,25}$/.test(String(v||''))?String(v):'';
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
 else if(u==='/banner.jpg'){fs.readFile(path.join(__dirname,'banner.jpg'),(er,d)=>{if(er){res.writeHead(404);return res.end('not found')}
  res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400'});res.end(d)})}
 else if(u==='/api/leaderboard'){const g=new URLSearchParams(q.url.split('?')[1]||'').get('guild')||'global';res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(topLb(/^\d{5,25}$/.test(g)?g:'global')))}
 else{res.writeHead(404);res.end('not found')}
});
const wss=new WebSocket.Server({server});
const nm=(rm,p)=>rm.names[p]||('بوت '+(p+1));
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(G){if(G.deck.length<16){G.deck=[];for(let s=0;s<4;s++)for(let r=0;r<13;r++)G.deck.push({r,s});shuf(G.deck)}for(let p=0;p<4;p++)G.hand[p]=G.M[p].every(x=>x>=52)?[]:G.deck.splice(0,4)}
function rx(rm,p,e,delay,cel){setTimeout(()=>{const g=JSON.stringify({t:'rx',p,e,cel:cel?1:0});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)})},delay||0)}
const botRx=(rm,p,e,pr,delay)=>{if(rm.G&&rm.G.bots[p]&&Math.random()<pr)rx(rm,p,e,(delay||0)+400+Math.random()*600)};
function newGame(rm){
 rm.gid=(rm.gid||0)+1;clearTimeout(rm.et);rm.et=null;rm.tk='';
 const G={gid:rm.gid,seq:0,last:null,animMs:0,M:[0,1,2,3].map(()=>[-1,-1,-1,-1]),hand:[[],[],[],[]],deck:[],cur:0,over:false,ffa:!!rm.ffa,rank:[],log:'بدأت اللعبة!',bots:rm.seats.map(s=>!s),miss:[0,0,0,0]};
 deal(G);rm.G=G;rm.phase='play';autoDc(rm);rm.uids=rm.uids.map((u,i)=>rm.seats[i]?u:'')}
const mark=(G,o)=>{G.seq++;o.id=G.gid+':'+G.seq;G.last=o;return o};
function who(G,p,r){const a=abs(p,r);for(let q=0;q<4;q++)for(let k=0;k<4;k++){const x=G.M[q][k];if(x>=0&&x<=51&&abs(q,x)===a)return[q,k]}return null}
// اللاعب اللي خلّص أحجاره يطلع من اللعبة (ما يجيه ورق)
const ctl=(G,p)=>p;
// الشايب (K): يمشي ١٣ ويطرد كل حجر بطريقه (لو تبي يطرد خصومك بس خلّها false)
const K_EATS_TEAM=true;
// نقطة الرسبون: حجر واقف على بداية صاحبه محمي (ما ينأكل ولا ينبدّل ولا أحد يتعداه)
const guardAt=(G,a)=>a%13===0&&G.M[a/13].some(x=>x===0);
function blocked(G,p,k,r,n){const d=n<0?-1:1;let x=r;
 for(let i=0;i<Math.abs(n);i++){x+=d;let y=x;if(y<0)y+=52;
  if(y<=51){if(guardAt(G,abs(p,y)))return true}
  else if(G.M[p].some((v,j)=>j!==k&&v===y))return true}   // ما تتعدى حجرك داخل البيت
 return false}
function fwd(G,p,n){const M=G.M,out=[];
 M[p].forEach((r,k)=>{if(r<0)return;const t=r+n;if(t>55)return;if(blocked(G,p,k,r,n))return;
  if(t<=51){const o=who(G,p,t);if(o&&team(G,o[0])===team(G,p))return}
  out.push({k,to:t,t:'mv',n})});
 return out}
function kmoves(G,p){const out=[];
 G.M[p].forEach((r,k)=>{if(r<0)return;const t=r+13;if(t>55||blocked(G,p,k,r,13))return;
  if(t<=51&&!K_EATS_TEAM){const o=who(G,p,t);if(o&&team(G,o[0])===team(G,p))return}
  out.push({k,to:t,t:'mv',n:13,kill:true})});
 return out}
// الأحجار اللي بتنطرد بهالحركة
function capsOf(G,p,m){
 if(m.t==='sw'||m.t==='burn')return[];
 const own=m.o!==undefined?m.o:p,out=[],from=m.t==='out'?-1:G.M[own][m.k];
 const eat=y=>{const o=who(G,own,y);if(o&&(team(G,o[0])!==team(G,own)||(m.kill&&K_EATS_TEAM)))out.push({q:o[0],j:o[1],from:G.M[o[0]][o[1]]})};
 if(m.kill){for(let y=from+1;y<=Math.min(m.to,51);y++)eat(y)}
 else if(m.to<=51)eat(m.to);
 return out}
function applySim(G,p,m){if(m.to<=51){const o=who(G,p,m.to);if(o&&team(G,o[0])!==team(G,p))G.M[o[0]][o[1]]=-1}G.M[p][m.k]=m.to}
// السبعة: كورة تمشي كم خطوة، والباقي لازم تمشيه كورة ثانية (مو نفس الكورة)، وبشرط يكون فيه كورة ثانية تقدر تمشي الباقي
function seven(G,p,rem,usedK){
 if(usedK>=0)return fwd(G,p,rem).filter(m=>m.k!==usedK&&m.n===rem);
 const out=[];
 for(let n=1;n<=7;n++)for(const m of fwd(G,p,n)){
  if(n===7){out.push(m);continue}
  const M=G.M.map(a=>a.slice()),G2={M,ffa:G.ffa};applySim(G2,p,m);
  if(fwd(G2,p,7-n).some(x=>x.k!==m.k))out.push(m)}
 return out}
const burnTarget=(G,p)=>{for(let i=1;i<4;i++){const c=(p+i)%4;if(G.hand[c].length)return c}return -1};
function legal(G,p0,c){
 const p=ctl(G,p0),M=G.M,out=[],rk=RK[c];
 if(rk==='A'||rk==='K'){const k0=M[p].indexOf(-1);if(k0>=0){const o=who(G,p,0);if(!o||team(G,o[0])!==team(G,p))out.push({k:k0,to:0,t:'out'})}}
 if(rk==='7')out.push(...seven(G,p,7));
 else if(rk==='4')M[p].forEach((r,k)=>{if(r<0||r>51)return;let t=r-4;if(t<0)t+=52;if(blocked(G,p,k,r,-4))return;
  const o=who(G,p,t);if(o&&team(G,o[0])===team(G,p))return;out.push({k,to:t,t:'mv',n:-4})});
 else if(rk==='K')out.push(...kmoves(G,p));
 else if(rk==='5'){for(let q=0;q<4;q++){const same=team(G,q)===team(G,p);   // حجر الخصم ما يدخل البيت بالخمسة
  fwd(G,q,5).forEach(m=>{if(!same&&m.to>51)return;out.push(Object.assign(m,{o:q}))})}}
 else{const st=rk==='A'?[1]:(rk==='Q'||rk==='J')?[]:[parseInt(rk)];st.forEach(n=>out.push(...fwd(G,p,n)))}

 if(rk==='Q'||rk==='10'){const q=burnTarget(G,p);if(q>=0)G.hand[q].forEach((_,i)=>out.push({t:'burn',i}))}   // الكوين: تحرق ورقة تختارها من ورق اللي بعدك
 if(rk==='J')M[p].forEach((r,k)=>{if(r<0||r>51)return;for(let q=0;q<4;q++){if(q===p)continue;M[q].forEach((x,j)=>{if(x>0&&x<=51)out.push({k,t:'sw',q,j})})}});
 return out}
function applyM(rm,p,m){const G=rm.G,M=G.M;
 if(m.t==='burn'){const q=burnTarget(G,p);
  let bc=null;if(q>=0){const bi=Number.isInteger(m.i)&&m.i<G.hand[q].length?m.i:0;bc=G.hand[q].splice(bi,1)[0];G.log+=' وحرق ورقة '+nm(rm,q)+' ('+RK[bc.r]+SU[bc.s]+')'}
  mark(G,{t:'burn',p,q,c:bc?{r:bc.r,s:bc.s}:null});G.animMs=1400;botRx(rm,p,'🔥',.6,1000);if(q>=0)botRx(rm,q,'😮',.6,1000);return}
 if(m.t==='sw'){const fa=M[p][m.k],fb=M[m.q][m.j],a=abs(p,fa),b=abs(m.q,fb);
  M[p][m.k]=(b-13*p+52)%52;M[m.q][m.j]=(a-13*m.q+52)%52;
  mark(G,{t:'sw',p,k:m.k,q:m.q,j:m.j,fa,ta:M[p][m.k],fb,tb:M[m.q][m.j]});G.animMs=1600;botRx(rm,p,'😂',.5,1000);botRx(rm,m.q,'😮',.5,1000);return}
 const caps=capsOf(G,p,m);
 caps.forEach(c=>{M[c.q][c.j]=-1;G.log+=' وطرد حجر '+nm(rm,c.q)+'!'});
 const own=m.o!==undefined?m.o:p;if(own!==p)G.log+=' وحرّك حجر '+nm(rm,own);
 const from=M[own][m.k];M[own][m.k]=m.to;
 mark(G,{t:m.t==='out'?'out':'mv',by:p,p:own,k:m.k,from,to:m.to,n:m.n,cap:caps[0]||null,caps});
 G.animMs=(m.t==='out'?450:Math.abs(m.n||0)*185)+(caps.length?500:0)+150+480;
  const dly=480+(m.t==='out'?450:Math.abs(m.n||0)*185);
  if(caps.length){botRx(rm,p,'😂',.6,dly);caps.forEach(c=>botRx(rm,c.q,'😡',.7,dly))}
  if(m.t!=='out'&&m.to>=52&&from<52)rx(rm,own,'🎉',dly,true)}
function discard(G,p){mark(G,{t:'dc',p});G.animMs=650}
// خطر حجر خصم على حجاري (يوصلها خلال ١٣) وفرصتي أطرده (حجاري وراه خلال ١٣)
function exposure(G,p,own,r,skip){const b=abs(own,r);let thr=0,ch=0;
 for(let q=0;q<4;q++){if(team(G,q)!==team(G,p))continue;
  G.M[q].forEach((x,j)=>{if(x<0||x>51||(skip&&skip.some(c=>c.q===q&&c.j===j)))return;const a=abs(q,x),f=(a-b+52)%52,bk=(b-a+52)%52;
   if(f>=1&&f<=13)thr++;if(bk>=1&&bk<=13)ch++})}
 return[thr,ch]}
function score(G,p,m){const M=G.M;
 if(m.t==='burn'){const q=burnTarget(G,p);
  return q<0||team(G,q)===team(G,p)?0:12+2*G.hand[q].length}   // يحرق ورقة خصمه كل ما كان ورقه أكثر
 if(m.t==='sw'){const v=(M[m.q][m.j]-M[p][m.k])*1.2+1;return team(G,m.q)===team(G,p)?Math.min(v,0)-4:v}
 const own=m.o!==undefined?m.o:p,caps=capsOf(G,p,m);
 if(team(G,own)!==team(G,p)){   // الخمسة على حجر خصم: أحرّكه بس لو يبعد خطره عني أو يحطه قدام حجاري
  const from=M[own][m.k],[t0,c0]=exposure(G,p,own,from),[t1,c1]=exposure(G,p,own,m.to,caps);
  let s=-2+10*(t0-t1)+6*(c1-c0);
  caps.forEach(c=>{const v=40+M[c.q][c.j]*1.5;s+=team(G,c.q)===team(G,p)?-v:v*.6});return s}
 let s=m.t==='out'?14:m.n;if(m.to>=52)s+=12;
 caps.forEach(c=>{const v=40+M[c.q][c.j]*1.5;s+=team(G,c.q)===team(G,own)?-v:v});return s}
function check(rm){const G=rm.G;
 for(let p=0;p<4;p++)if(!G.rank.includes(p)&&G.M[p].every(x=>x>=52)){G.rank.push(p);G.hand[p]=[];G.log='🏆 '+nm(rm,p)+' خلّص أحجاره (المركز '+G.rank.length+')'}
 if(G.ffa){if(G.rank.length>=3){for(let p=0;p<4;p++)if(!G.rank.includes(p))G.rank.push(p);G.over=true;G.log='🏁 انتهت اللعبة! الفائز: '+nm(rm,G.rank[0])}}
 else for(const t of[0,1])if(G.rank.includes(t)&&G.rank.includes(t+2)){G.over=true;G.log='🏁 فاز الفريق '+(t+1)+': '+nm(rm,t)+' و'+nm(rm,t+2);break}
 return G.over}
function next(G){let c=(G.cur+1)%4;
 if(G.hand.every(h=>!h.length))deal(G);
 for(let i=0;i<4&&!G.hand[c].length;i++)c=(c+1)%4;   // اللي خلّص أو رمى كل بطاقاته يتخطّاه الدور
 G.cur=c}
function snap(rm,c){const you=rm.seats.indexOf(c),G=rm.G;
 const o={t:'st',pts:ptsOf(rm,c),stars:starsOf(c.uid),phase:rm.phase,you,room:rm.id,taken:rm.seats.map(x=>!!x),
  names:[0,1,2,3].map(s=>rm.names[s]||(rm.phase==='play'&&G&&G.bots[s]?'بوت '+(s+1):'')),
  avatars:[0,1,2,3].map(s=>rm.avs[s]||''),ffa:rm.phase==='play'&&G?G.ffa:!!rm.ffa,host:rm.seats.indexOf(rm.host),isHost:c===rm.host,
  spec:[...rm.clients].filter(x=>x.inJk&&rm.seats.indexOf(x)<0).map(x=>({n:x.name,a:x.avatar||'',h:x===rm.host})),wait:[...rm.clients].filter(x=>rm.seats.indexOf(x)<0).map(x=>({n:x.name,a:x.avatar||'',h:x===rm.host}))};
 if(rm.phase==='play'){Object.assign(o,{places:[0,1,2,3].map(p=>G.rank.indexOf(p)+1),M:G.M,cur:G.cur,over:G.over,log:G.log,bots:G.bots,last:G.last,counts:G.hand.map(h=>h.length),lc:G.lc,dk:G.deck.length,tms:(G.over||G.bots[G.cur])?0:Math.max(0,(rm.dl||0)-Date.now()),ttot:TURN_MS});
  if(you>=0){o.hand=G.hand[you];o.ctl=ctl(G,you);
   if(G.cur===you&&!G.over){
    if(G.pend){o.pend=G.pend.rem;o.pm=seven(G,G.pend.p,G.pend.rem,G.pend.k);o.moves=G.hand[you].map(()=>[])}
    else o.moves=G.hand[you].map(c=>legal(G,you,c.r))}}}
 return o}
function bcast(rm){sched(rm);for(const c of rm.clients)if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)))}
const TURN_MS=+process.env.TURN_MS||25000,END_MS=+process.env.END_MS||20000;
function sched(rm){const G=rm.G;
 if(rm.phase!=='play'||!G){clearTimeout(rm.tm);rm.tk='';return}
 // انتهت اللعبة: نرجّع الكل لاختيار اللعبة بعد لحظات
 if(G.over){clearTimeout(rm.tm);rm.tk='';recordWin(rm);if(!rm.et)rm.et=setTimeout(()=>toHome(rm),END_MS+(G.animMs||0));return}
 if(G.bots[G.cur]){clearTimeout(rm.tm);rm.tk='';rm.tm=setTimeout(()=>botStep(rm),(G.animMs||0)+800+Math.random()*900);return}
 // دور لاعب حقيقي: المؤقت ما يتصفّر إلا لما يتغيّر الدور
 const k=G.gid+':'+G.seq+':'+G.cur;if(rm.tk===k)return;rm.tk=k;clearTimeout(rm.tm);rm.dl=Date.now()+TURN_MS+(G.animMs||0);
 rm.tm=setTimeout(()=>idle(rm,k),TURN_MS+(G.animMs||0))}
// اللاعب تأخر: البوت يلعب بداله، ولو فاته الدور مرتين ورا بعض ينطرد
function idle(rm,k){const G=rm.G;if(rm.phase!=='play'||!G||G.over||rm.tk!==k||G.bots[G.cur])return;
 const p=G.cur,c=rm.seats[p],n=nm(rm,p);
 G.miss[p]=(G.miss[p]||0)+1;
 botAct(rm);for(let i=0;i<8&&G.pend&&G.cur===p&&!G.over;i++)botAct(rm);
 if(c&&G.miss[p]>=2){drop(rm,c);rm.uids[p]='';G.log=n+' انطرد لأنه ما لعب مرتين'}
 else G.log+=' ⏱ (البوت لعب بداله لأنه تأخر)';
 bcast(rm)}
function toHome(rm){rm.et=null;clearTimeout(rm.tm);rm.tk='';
 rm.phase='lobby';rm.G=null;rm.pick=null;rm.seats=[null,null,null,null];rm.names=['','','',''];rm.avs=['','','',''];rm.uids=['','','',''];
 const g=JSON.stringify({t:'home'});rm.clients.forEach(x=>{x.inJk=false;if(x.readyState===1)x.send(g)});bcast(rm)}
// بعد حركة جزئية من السبعة: إذا خلصت الخطوات أو ما بقي حركة، كمّل الدور
// اللي ما عنده أي حركة يرمي كل بطاقاته تلقائي، ويقعد لين الكل يخلّص ورقه ويتوزع من جديد
function autoDc(rm){const G=rm.G;
 for(let i=0;i<8&&!G.over&&!G.pend;i++){const p=G.cur,h=G.hand[p];
  if(!h.length||h.some(c=>legal(G,p,c.r).length))break;
  G.lc={r:h[h.length-1].r,s:h[h.length-1].s};G.hand[p]=[];G.log=nm(rm,p)+' ما عنده حركة، رمى كل بطاقاته';
  discard(G,p);G.miss[p]=0;next(G)}}
function endMove(rm,card){const G=rm.G;
 if(G.pend&&(G.over||G.pend.rem<=0||!seven(G,G.pend.p,G.pend.rem,G.pend.k).length))G.pend=null;
 if(!G.over&&!G.pend){next(G);autoDc(rm)}}
function botAct(rm){const G=rm.G,p=G.cur,e=ctl(G,p);
 if(G.pend){const ms=seven(G,G.pend.p,G.pend.rem,G.pend.k);let best=null;
  ms.forEach(m=>{const v=score(G,G.pend.p,m)+Math.random();if(!best||v>best.v)best={v,m}});
  if(best){G.log=nm(rm,p)+' كمّل السبعة';applyM(rm,G.pend.p,best.m);G.pend.rem-=best.m.n}
  else G.pend=null;
  check(rm);endMove(rm);return}
 let best=null;
 G.hand[p].forEach((c,i)=>legal(G,e,c.r).forEach(m=>{const v=score(G,e,m)+Math.random();if(!best||v>best.v)best={v,i,m}}));
 if(best){const c=G.hand[p].splice(best.i,1)[0];G.lc={r:c.r,s:c.s};G.log=nm(rm,p)+' لعب '+RK[c.r]+SU[c.s];applyM(rm,e,best.m);
  if(RK[c.r]==='7'&&best.m.t==='mv'&&best.m.n<7)G.pend={p:e,rem:7-best.m.n,k:best.m.k}}
 else{const hs=G.hand[p].splice(0);G.lc={r:hs[hs.length-1].r,s:hs[hs.length-1].s};G.log=nm(rm,p)+' رمى '+(hs.length>1?'كل بطاقاته':RK[hs[0].r]+SU[hs[0].s]);discard(G,p)}
 check(rm);endMove(rm)}
function botStep(rm){const G=rm.G;if(rm.phase!=='play'||G.over||!G.bots[G.cur])return;botAct(rm);bcast(rm)}
function drop(rm,c){const s=rm.seats.indexOf(c);if(s<0)return;rm.seats[s]=null;rm.names[s]='';rm.avs[s]='';
 if(rm.phase==='play'&&rm.G){rm.G.bots[s]=true;rm.G.log=(c.name||'لاعب')+' طلع، وصار بوت مكانه'}
 else rm.uids[s]=''}
function sitAt(rm,c,s){rm.seats[s]=c;rm.names[s]=c.name;rm.avs[s]=c.avatar||'';rm.uids[s]=c.uid||''}
// اللاعب اللي طلع (أو انقطع) يرجع لمقعده نفسه حتى بعد بداية اللعبة، يتعرف عليه من حساب ديسكورد
function reclaim(rm,c){if(!c.uid||rm.phase!=='play'||!rm.G||rm.seats.indexOf(c)>=0)return;
 const s=rm.uids.indexOf(c.uid);if(s>=0&&!rm.seats[s]&&rm.G.bots[s]){sitAt(rm,c,s);rm.G.bots[s]=false;rm.G.log=c.name+' رجع للعبة'}}
// صاحب التاج 👑: اللي فتح النشاط (أول واحد دخل الغرفة). لو طلع ينتقل لأقدم لاعب جالس
// صاحب التاج = اللي فتح النشاط. لو انقطع ورجع بنفس حساب ديسكورد يرجع له التاج
function hostChk(rm,c){if(!c.uid)return;if(rm.host===c&&!rm.hostUid)rm.hostUid=c.uid;else if(rm.hostUid&&c.uid===rm.hostUid)rm.host=c}
function moveHost(rm,c){if(rm.host!==c)return;
 const l=[...rm.clients].filter(x=>x!==c),n=l.find(x=>rm.seats.indexOf(x)>=0)||(rm.clients.has(c)?null:l[0]);
 if(n)rm.host=n;else if(!rm.clients.has(c))rm.host=null}
wss.on('connection',c=>{
 c.isAlive=true;c.on('pong',()=>{c.isAlive=true});
 c.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
  if(m.t==='join'){const id=String(m.room||'main').slice(0,64);let rm=rooms.get(id);
   if(!rm){rm={id,seats:[null,null,null,null],names:['','','',''],avs:['','','',''],uids:['','','',''],clients:new Set(),host:null,ffa:false,G:null,phase:'lobby',tm:null,pick:null};rooms.set(id,rm)}
   c.rm=rm;if(!rm.lb)rm.lb=/^\d{5,25}$/.test(String(m.lb||''))?String(m.lb):'global';c.name=cleanName(m.name);c.avatar=okAv(m.avatar);c.uid=okUid(m.uid);rm.clients.add(c);sendShop(c);c.inJk=false;if(!rm.host||!rm.clients.has(rm.host))rm.host=c;hostChk(rm,c);
   reclaim(rm,c);
   if(m.first&&rm.pick&&c.readyState===1)c.send(JSON.stringify({t:'go',g:rm.pick}));
   return bcast(rm)}
  const rm=c.rm;if(!rm)return;const G=rm.G,you=rm.seats.indexOf(c);
  if(m.t==='sync'){const was=c.inJk;c.inJk=true;if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)));if(!was)bcast(rm);return}
  if(m.t==='name'||m.t==='profile'){c.name=cleanName(m.name);
   if(m.t==='profile'){c.avatar=okAv(m.avatar);c.uid=okUid(m.uid);hostChk(rm,c);sendShop(c)}
   if(you>=0){rm.names[you]=c.name;rm.avs[you]=c.avatar||'';rm.uids[you]=c.uid||''}
   else reclaim(rm,c)}
  else if(m.t==='pick'){
   if(m.g==='jakaro'){rm.pick='jakaro';c.inJk=true;
    const g=JSON.stringify({t:'go',g:'jakaro'});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)})}}
  else if(m.t==='leave'){drop(rm,c);c.inJk=false;moveHost(rm,c)}
  else if(m.t==='sit'){const s=m.s|0;if(s<0||s>3||rm.phase!=='lobby'||rm.seats[s])return;drop(rm,c);sitAt(rm,c,s)}
  else if(m.t==='stand'){if(rm.phase==='lobby')drop(rm,c)}
  else if(m.t==='start'){if(rm.phase==='lobby'&&c===rm.host&&rm.seats.some(x=>x))newGame(rm)}
  else if(m.t==='mode'){if(rm.phase==='lobby'&&c===rm.host)rm.ffa=!!m.ffa}
  else if(m.t==='restart'){if(rm.phase==='play'&&G.over&&you>=0){rm.phase='lobby';rm.G=null;clearTimeout(rm.tm);clearTimeout(rm.et);rm.et=null}}
  else if(m.t==='react'){if(you<0||!REACTS.includes(m.e)||Date.now()-(c.lr||0)<700)return;c.lr=Date.now();
    const g=JSON.stringify({t:'rx',p:you,e:m.e});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)});return}
   else if(m.t==='shop'){sendShop(c);return}
   else if(m.t==='buy'||m.t==='equip'){if(!c.uid)return;const it=SHOP.find(x=>x.id===m.id);if(!it)return;const u=shopOf(c.uid),has=it.p===0||u.own.includes(it.id);
    if(m.t==='buy'){if(has||starsOf(c.uid)<it.p)return;u.own.push(it.id);u.sp+=it.p}else{if(!has)return;u.eq[it.c]=it.id}
    shSave();sendShop(c);return}
   else if(m.t==='lb'){if(c.readyState===1)c.send(JSON.stringify({t:'lbd',top:topLb(rm.lb)}));return}
   else if(m.t==='rematch'){if(rm.phase==='play'&&G&&G.over&&you>=0)newGame(rm)}
else if(m.t==='play'||m.t==='discard'){
   if(rm.phase!=='play'||G.over||G.cur!==you||you<0||G.pend)return;
   const e=ctl(G,you),card=G.hand[you][m.i|0];if(!card)return;const ms=legal(G,e,card.r);
   if(m.t==='play'){const mv=ms[m.m|0];if(!mv)return;G.hand[you].splice(m.i|0,1);G.lc={r:card.r,s:card.s};G.log=nm(rm,you)+' لعب '+RK[card.r]+SU[card.s];applyM(rm,e,mv);
    if(RK[card.r]==='7'&&mv.t==='mv'&&mv.n<7)G.pend={p:e,rem:7-mv.n,k:mv.k}}
   else{if(G.hand[you].some(c=>legal(G,e,c.r).length))return;G.hand[you].splice(m.i|0,1);G.lc={r:card.r,s:card.s};G.log=nm(rm,you)+' رمى '+RK[card.r]+SU[card.s];discard(G,you)}
   G.miss[you]=0;check(rm);endMove(rm)}
  else if(m.t==='discardAll'){
   if(rm.phase!=='play'||G.over||G.cur!==you||you<0||G.pend)return;
   const e=ctl(G,you);if(!G.hand[you].length||G.hand[you].some(c=>legal(G,e,c.r).length))return;
   G.lc=G.hand[you].length?{r:G.hand[you][0].r,s:G.hand[you][0].s}:G.lc;G.hand[you]=[];G.log=nm(rm,you)+' رمى كل بطاقاته (ما فيه حركة)';discard(G,you);G.miss[you]=0;check(rm);endMove(rm)}
  else if(m.t==='play7'){
   if(rm.phase!=='play'||G.over||G.cur!==you||you<0||!G.pend)return;
   const mv=seven(G,G.pend.p,G.pend.rem,G.pend.k)[m.m|0];if(!mv)return;
   G.log=nm(rm,you)+' كمّل السبعة';applyM(rm,G.pend.p,mv);G.pend.rem-=mv.n;G.miss[you]=0;check(rm);endMove(rm)}
  bcast(rm)});
 c.on('close',()=>{const rm=c.rm;if(!rm)return;rm.clients.delete(c);drop(rm,c);moveHost(rm,c);
  if(!rm.clients.size){clearTimeout(rm.tm);clearTimeout(rm.et);rooms.delete(rm.id)}else bcast(rm)});
});
// نبض كل 25 ثانية: يمنع Render من قطع الاتصال ويشيل الاتصالات الميتة
setInterval(()=>{wss.clients.forEach(c=>{if(c.isAlive===false)return c.terminate();c.isAlive=false;try{c.ping()}catch(e){}})},25000);
server.listen(process.env.PORT||3000,()=>console.log('Jakaro server up'));
