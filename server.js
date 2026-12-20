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
 {id:'ts_round',c:'ts',n:'دائرية',p:0,ic:'⭕',v:'round'},{id:'ts_oct',c:'ts',n:'مثمّنة',p:80,ic:'⬢',v:'oct'},
 {id:'tc_ruby',c:'tc',n:'ياقوت',p:60,ic:'#c0394b',v:TBL('#8a1f2e','#c0394b','#5a1420','#9b2c3c','#3d0f18','#6e1f2c','#7e2431')},
 {id:'tc_jade',c:'tc',n:'زمرد',p:60,ic:'#2fa56a',v:TBL('#1b6b45','#2fa56a','#14472d','#238a58','#0f3322','#1c6a44','#20784d')},
 {id:'tc_sunset',c:'tc',n:'غروب',p:60,ic:'#e8833a',v:TBL('#a8501c','#e8833a','#7a3612','#c9682a','#5a2609','#a85a22','#b8632a')},
 {id:'tc_rose',c:'tc',n:'ذهبي وردي',p:70,ic:'#e8b4b8',v:TBL('#9c4a5e','#e8b4b8','#b07a80','#d8a0a6','#9a6a70','#b88a90','#c49aa0')},
 {id:'tc_night',c:'tc',n:'منتصف الليل',p:60,ic:'#2a3a6a',v:TBL('#161f3d','#2a3a6a','#10172e','#1f2c52','#0b1226','#18224a','#1b2752')},
 {id:'tc_snow',c:'tc',n:'ثلجي',p:70,ic:'#dfe9f3',v:TBL('#4a6fa5','#dfe9f3','#9fb4c8','#c8d8e8','#8aa0b8','#a8bccf','#b6c8da')},
 {id:'qc_wood',c:'qc',n:'خشبي',p:0,ic:'#b07a3c',v:{a:'#e9cf9a',b:'#b07a3c',c:'#4a2c12',tip:'#4aa3ff'}},
 {id:'qc_black',c:'qc',n:'أسود',p:40,ic:'#2b2b33',v:{a:'#8a8a95',b:'#2b2b33',c:'#0c0c10',tip:'#ff5d73'}},
 {id:'qc_red',c:'qc',n:'أحمر',p:40,ic:'#d62828',v:{a:'#ffb0b0',b:'#d62828',c:'#5a0d12',tip:'#ffffff'}},
 {id:'qc_blue',c:'qc',n:'أزرق',p:40,ic:'#1e63d8',v:{a:'#a9d4ff',b:'#1e63d8',c:'#0b2a5c',tip:'#7CFC9A'}},
 {id:'qc_green',c:'qc',n:'أخضر',p:40,ic:'#1f9a4b',v:{a:'#b8f5c8',b:'#1f9a4b',c:'#0b3d1c',tip:'#ffffff'}},
 {id:'qc_purple',c:'qc',n:'بنفسجي',p:50,ic:'#7b4cc9',v:{a:'#e0c8ff',b:'#7b4cc9',c:'#2c1659',tip:'#ffd84a'}},
 {id:'qc_gold',c:'qc',n:'ذهبي',p:70,ic:'#d4af37',v:{a:'#fff2b0',b:'#d4af37',c:'#6b4f10',tip:'#ffffff'}}
];
const DEF={hc:'hc_green',hs:'hs_grad',cc:'cc_white',cs:'cs_classic',tc:'tc_wood',ts:'ts_round',qc:'qc_wood'};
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
/* ===== البلياردو (٨ كرات): السيرفر يحسب الفيزياء والقواعد، والكل يشوف نفس اللقطات ===== */
const PW=640,PH=320,PR=14,PCR=30,PSR=26,PTURN=45000;
const POCK=[[0,0,PCR],[PW/2,0,PSR],[PW,0,PCR],[0,PH,PCR],[PW/2,PH,PSR],[PW,PH,PCR]];
const grp=b=>b===8?'e':b<8?'s':'t';
const PL=rm=>rm.pl||(rm.pl={seats:[null,null],names:['',''],avs:['',''],uids:['',''],phase:'lobby',P:null,tm:null,busy:0,dl:0,seq:0,brk:0});
function pRack(){
 const bs=[];for(let i=0;i<16;i++)bs.push({x:0,y:0,vx:0,vy:0,in:true});
 const nums=shuf([1,2,3,4,5,6,7,9,10,11,12,13,14,15]),pos=[],dx=(2*PR+.5)*.866,dy=2*PR+.6;
 for(let r=0;r<5;r++)for(let c=0;c<=r;c++)pos.push([448+r*dx,PH/2+(c-r/2)*dy]);
 const order=nums.slice(0,4).concat([8]).concat(nums.slice(4));
 if(grp(order[10])===grp(order[14])){const want=grp(order[10])==='s'?'t':'s',j=order.findIndex((b,i)=>i!==10&&i!==14&&i!==4&&grp(b)===want);[order[14],order[j]]=[order[j],order[14]]}
 order.forEach((b,i)=>{bs[b].x=pos[i][0];bs[b].y=pos[i][1]});
 bs[0].x=160;bs[0].y=PH/2;return bs}
function pNew(pm){return{balls:pRack(),turn:pm.brk,groups:[null,null],hand:false,shots:0,over:false,winner:-1,log:'الكسر!',bots:[!pm.seats[0],!pm.seats[1]],rec:0}}
const snapF=bs=>{const o=[];for(const b of bs)o.push(b.in?Math.round(b.x*10)/10:-1,b.in?Math.round(b.y*10)/10:-1);return o};
function runShot(bs,a,pw,rec,DT){DT=DT||1/240;const cue=bs[0],v0=100+pw*1100;cue.vx=Math.cos(a)*v0;cue.vy=Math.sin(a)*v0;
 const frames=[],ev=[],pocketed=[],every=Math.round(1/30/DT);let first=-1;
 if(rec){ev.push({f:0,k:'c',v:pw});frames.push(snapF(bs))}
 for(let st=0;st<Math.round(20/DT);st++){
  for(const b of bs){if(!b.in)continue;const sp=Math.hypot(b.vx,b.vy);
   if(sp>0){const ns=sp-(90+.3*sp)*DT;if(ns<5){b.vx=0;b.vy=0}else{b.vx*=ns/sp;b.vy*=ns/sp}}
   b.x+=b.vx*DT;b.y+=b.vy*DT}
  for(let i=0;i<16;i++){const A=bs[i];if(!A.in)continue;
   for(let j=i+1;j<16;j++){const B=bs[j];if(!B.in)continue;
    const dx=B.x-A.x,dy=B.y-A.y,d2=dx*dx+dy*dy;if(d2>=4*PR*PR||d2===0)continue;
    const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=2*PR-d;A.x-=nx*ov/2;A.y-=ny*ov/2;B.x+=nx*ov/2;B.y+=ny*ov/2;
    const vn=(B.vx-A.vx)*nx+(B.vy-A.vy)*ny;
    if(vn<0){const im=-(1.96)*vn/2;A.vx-=im*nx;A.vy-=im*ny;B.vx+=im*nx;B.vy+=im*ny;
     if(i===0&&first<0)first=j;
     if(rec&&-vn>25)ev.push({f:frames.length,k:'h',v:Math.round(Math.min(1,-vn/900)*100)/100})}}}
  for(let i=0;i<16;i++){const b=bs[i];if(!b.in)continue;let pk=false;
   for(const p of POCK){if(Math.hypot(b.x-p[0],b.y-p[1])<p[2]){b.in=false;b.vx=0;b.vy=0;pocketed.push(i);if(rec)ev.push({f:frames.length,k:'p',b:i});pk=true;break}}
   if(pk)continue;
   const rl=(v)=>{if(rec&&v>40)ev.push({f:frames.length,k:'r',v:Math.round(Math.min(1,v/700)*100)/100})};
   if(b.x<PR){b.x=PR;if(b.vx<0){rl(-b.vx);b.vx=-b.vx*.78;b.vy*=.985}}
   else if(b.x>PW-PR){b.x=PW-PR;if(b.vx>0){rl(b.vx);b.vx=-b.vx*.78;b.vy*=.985}}
   if(b.y<PR){b.y=PR;if(b.vy<0){rl(-b.vy);b.vy=-b.vy*.78;b.vx*=.985}}
   else if(b.y>PH-PR){b.y=PH-PR;if(b.vy>0){rl(b.vy);b.vy=-b.vy*.78;b.vx*=.985}}}
  if(rec&&st%every===every-1)frames.push(snapF(bs));
  let mv=false;for(const b of bs)if(b.in&&(b.vx||b.vy)){mv=true;break}
  if(!mv)break}
 if(rec)frames.push(snapF(bs));
 return{frames,ev,first,pocketed}}
// حكم الضربة (ما يغيّر شي، يرجّع النتيجة بس)
function judge(P,bs,res){const cur=P.turn,my=P.groups[cur],pk=res.pocketed;
 const r={foul:false,msg:'',keep:false,win:null,assign:null,respot8:false,own:0,opp:0};
 const cnt=g=>bs.filter((b,i)=>i>0&&i!==8&&grp(i)===g&&b.in).length+pk.filter(b=>b>0&&b!==8&&grp(b)===g).length;
 const scratch=pk.includes(0),onEight=!!my&&cnt(my)===0;
 if(res.first<0){r.foul=true;r.msg='ما لمست أي كرة'}
 else if(my){const need=onEight?'e':my;if(grp(res.first)!==need){r.foul=true;r.msg=onEight?'لازم تلمس الكرة 8 أول':'لمست كرة مو من مجموعتك'}}
 else if(res.first===8&&P.shots>0){r.foul=true;r.msg='لمست الكرة 8 أول'}
 if(scratch){r.foul=true;r.msg=r.msg||'الكرة البيضاء دخلت'}
 const non=pk.filter(b=>b>0&&b!==8);
 if(pk.includes(8)){
  if(P.shots===0)r.respot8=true;
  else{const ok=onEight&&!r.foul;r.win=ok?cur:1-cur;r.msg=ok?'أدخل الكرة 8':(r.foul?'فاول مع دخول الكرة 8':'أدخل الكرة 8 بدري')}}
 if(!my&&!r.foul&&r.win===null&&non.length)r.assign=grp(non[0]);
 const mg=my||r.assign;
 if(mg){r.own=non.filter(b=>grp(b)===mg).length;r.opp=non.length-r.own}else r.opp=non.length;
 if(!r.foul&&r.win===null&&(mg?r.own>0:non.length>0))r.keep=true;
 return r}
function recordPool(rm){const pm=PL(rm),P=pm.P;if(!P||!P.over||P.rec)return;P.rec=1;
 const lb=ST[rm.lb||'global']=ST[rm.lb||'global']||{};
 for(let s=0;s<2;s++){const u=pm.uids[s];if(!u||P.bots[s])continue;const e=lb[u]=lb[u]||{n:'',a:'',w:0,g:0};e.n=pm.names[s]||e.n;e.a=pm.avs[s]||e.a;e.g++;if(P.winner===s)e.w++}
 stSave()}
function pApply(rm,pm,bs,res){const P=pm.P,r=judge(P,bs,res),cur=P.turn,N=s=>pm.names[s]||'بوت';
 P.balls=bs;P.shots++;
 if(r.respot8){const b=bs[8];b.in=true;b.vx=0;b.vy=0;let x=448;while(x<PW-PR&&bs.some((o,i)=>i!==8&&o.in&&Math.hypot(o.x-x,o.y-PH/2)<2*PR))x+=2*PR;b.x=x;b.y=PH/2}
 if(r.assign){P.groups[cur]=r.assign;P.groups[1-cur]=r.assign==='s'?'t':'s'}
 if(r.win!==null){P.over=true;P.winner=r.win;P.log='🏆 فاز '+N(r.win)+' — '+r.msg;recordPool(rm)}
 else if(r.foul){P.turn=1-cur;P.hand=true;const c=bs[0];c.in=true;c.x=160;c.y=PH/2;c.vx=0;c.vy=0;P.log='⚠️ فاول: '+r.msg+'. الكرة البيضاء بيد '+N(1-cur)}
 else if(r.keep)P.log='✅ '+N(cur)+' أدخل كرة ويكمل'+(r.assign?(r.assign==='s'?' (مصمتة)':' (مخططة)'):'');
 else{P.turn=1-cur;P.hand=false;P.log='دور '+N(1-cur)}}
const okPlace=(P,x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=PR&&x<=PW-PR&&y>=PR&&y<=PH-PR&&P.balls.every((b,i)=>i===0||!b.in||Math.hypot(b.x-x,b.y-y)>=2*PR+1)&&POCK.every(p=>Math.hypot(x-p[0],y-p[1])>p[2]+PR);
// البوت: يجرّب ضربات ويختار أفضلها بالمحاكاة
function botPlan(P){const cur=P.turn,my=P.groups[cur];let best=null;
 const spots=P.hand?[[160,PH/2],[300,PH/2],[PW*.3,PH*.3],[PW*.3,PH*.7],[PW*.55,PH*.25],[PW*.55,PH*.75]].filter(s=>okPlace(P,s[0],s[1])):[[P.balls[0].x,P.balls[0].y]];
 if(!spots.length)spots.push([160,PH/2]);
 for(const sp of spots){
  const tb=P.balls.map(b=>({...b}));tb[0].x=sp[0];tb[0].y=sp[1];tb[0].in=true;tb[0].vx=0;tb[0].vy=0;
  const left=g=>tb.filter((b,i)=>i>0&&i!==8&&grp(i)===g&&b.in).length,need=my?(left(my)===0?'e':my):null,targets=[];
  tb.forEach((b,i)=>{if(i===0||!b.in)return;if(my?grp(i)===need:i!==8)targets.push(i)});
  const shots=[];
  for(const t of targets)for(const pk of POCK){const bx=tb[t].x,by=tb[t].y,dx=pk[0]-bx,dy=pk[1]-by,dd=Math.hypot(dx,dy)||1,gx=bx-dx/dd*2*PR,gy=by-dy/dd*2*PR,a=Math.atan2(gy-sp[1],gx-sp[0]);shots.push([a,.5],[a,.8])}
  for(let k=0;k<6;k++)shots.push([Math.random()*6.283,.55+Math.random()*.4]);
  for(const [a,pw] of shots){const sim=tb.map(b=>({...b})),res=runShot(sim,a,pw,false,1/120),r=judge(P,sim,res);
   const sc=(r.win===cur?1000:r.win!==null?-1000:0)+(r.foul?-60:0)+(r.keep?50:0)+r.own*20+(r.assign?8:0)-r.opp*8+Math.random()*3;
   if(!best||sc>best.sc)best={sc,a,pw,sp}}}
 return best}
function pDoShot(rm,a,pw){const pm=PL(rm),P=pm.P,bs=P.balls.map(b=>({...b})),res=runShot(bs,a,pw,true,1/240);
 pApply(rm,pm,bs,res);pm.seq++;pm.busy=Date.now()+res.frames.length/30*1000+700;
 pbcast(rm,{id:pm.seq,fps:30,frames:res.frames,ev:res.ev});pSched(rm)}
function pBot(rm){const pm=PL(rm),P=pm.P;if(pm.phase!=='play'||!P||P.over)return;
 const plan=botPlan(P);
 if(P.hand){const sp=plan?plan.sp:[160,PH/2],c=P.balls[0];c.x=sp[0];c.y=sp[1];c.in=true;P.hand=false}
 pDoShot(rm,plan?plan.a+(Math.random()-.5)*.02:Math.random()*6.283,plan?plan.pw:.6)}
function pSched(rm){const pm=PL(rm);clearTimeout(pm.tm);const P=pm.P;if(pm.phase!=='play'||!P||P.over){pm.dl=0;return}
 const wait=Math.max(0,pm.busy-Date.now()),sh=P.shots;
 if(P.bots[P.turn]){pm.dl=0;pm.tm=setTimeout(()=>{if(pm.P===P&&P.shots===sh&&!P.over)pBot(rm)},wait+1100+Math.random()*900)}
 else{pm.dl=Date.now()+wait+PTURN;pm.tm=setTimeout(()=>{if(pm.P===P&&P.shots===sh&&!P.over){P.log='⏱ تأخر، لعب البوت بداله';pBot(rm)}},wait+PTURN)}}
function psnap(rm,c,shot){const pm=PL(rm),P=pm.P,you=pm.seats.indexOf(c);
 const o={t:'pl',ph:pm.phase,you,names:pm.names,avs:pm.avs,taken:pm.seats.map(x=>!!x),
  spec:[...rm.clients].filter(x=>x.inPl&&pm.seats.indexOf(x)<0).map(x=>({n:x.name,a:x.avatar||''}))};
 if(pm.phase==='play'&&P){Object.assign(o,{balls:P.balls.map(b=>b.in?[Math.round(b.x*10)/10,Math.round(b.y*10)/10]:null),turn:P.turn,groups:P.groups,hand:P.hand,over:P.over,winner:P.winner,log:P.log,bots:P.bots,
  busy:Math.max(0,pm.busy-Date.now()),tms:(P.over||P.bots[P.turn])?0:Math.max(0,pm.dl-Date.now()),ttot:PTURN});if(shot)o.shot=shot}
 return o}
function pbcast(rm,shot){for(const c of rm.clients)if(c.inPl&&c.readyState===1)c.send(JSON.stringify(psnap(rm,c,shot)))}
function pDrop(rm,c){const pm=rm.pl;if(!pm)return;const s=pm.seats.indexOf(c);if(s<0)return;
 pm.seats[s]=null;pm.avs[s]='';pm.uids[s]='';
 if(pm.phase==='play'&&pm.P){pm.names[s]='بوت';pm.P.bots[s]=true;pm.P.log=(c.name||'لاعب')+' طلع، وصار بوت مكانه';
  if(!pm.seats.some(x=>x)){clearTimeout(pm.tm);pm.phase='lobby';pm.P=null;pm.names=['',''];return}pSched(rm)}
 else pm.names[s]='';
 pbcast(rm)}
function pStart(rm){const pm=PL(rm);pm.phase='play';pm.P=pNew(pm);
 for(let s=0;s<2;s++)if(!pm.seats[s]){pm.names[s]='بوت';pm.avs[s]='';pm.uids[s]=''}
 pm.busy=0;pbcast(rm);pSched(rm)}
function pHandle(rm,c,m){const pm=PL(rm),P=pm.P,you=pm.seats.indexOf(c),t=m.t;
 if(t==='pl_sync'){c.inPl=true;pbcast(rm);return}
 if(t==='pl_sit'){const s=m.s|0;if(pm.phase!=='lobby'||s<0||s>1||pm.seats[s])return;pDrop(rm,c);pm.seats[s]=c;pm.names[s]=c.name;pm.avs[s]=c.avatar||'';pm.uids[s]=c.uid||'';pbcast(rm);return}
 if(t==='pl_stand'){if(pm.phase==='lobby')pDrop(rm,c);return}
 if(t==='pl_start'){if(pm.phase==='lobby'&&you>=0)pStart(rm);return}
 if(t==='pl_rematch'){if(pm.phase==='play'&&P&&P.over&&you>=0){pm.brk=1-pm.brk;pStart(rm)}return}
 if(t==='pl_lobby'){if(pm.phase==='play'&&P&&P.over&&you>=0){clearTimeout(pm.tm);pm.phase='lobby';pm.P=null;for(let s=0;s<2;s++)if(!pm.seats[s])pm.names[s]='';pbcast(rm)}return}
 if(pm.phase!=='play'||!P||P.over||you<0||you!==P.turn||Date.now()<pm.busy-50)return;
 if(t==='pl_place'){if(!P.hand)return;const x=+m.x,y=+m.y;if(!okPlace(P,x,y))return;const b=P.balls[0];b.x=x;b.y=y;b.in=true;P.hand=false;pbcast(rm);return}
 if(t==='pl_shot'){if(P.hand)return;const a=+m.a,p=+m.p;if(!Number.isFinite(a)||!Number.isFinite(p))return;pDoShot(rm,a,Math.max(.03,Math.min(1,p)))}}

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
  if(typeof m.t==='string'&&m.t.startsWith('pl_')){pHandle(rm,c,m);return}
   if(m.t==='sync'){const was=c.inJk;c.inJk=true;if(c.readyState===1)c.send(JSON.stringify(snap(rm,c)));if(!was)bcast(rm);return}
  if(m.t==='name'||m.t==='profile'){c.name=cleanName(m.name);
   if(m.t==='profile'){c.avatar=okAv(m.avatar);c.uid=okUid(m.uid);hostChk(rm,c);sendShop(c)}
   if(you>=0){rm.names[you]=c.name;rm.avs[you]=c.avatar||'';rm.uids[you]=c.uid||''}
   else reclaim(rm,c)}
  else if(m.t==='pick'){
   if(m.g==='pool'){rm.pick='pool';c.inPl=true;const g=JSON.stringify({t:'go',g:'pool'});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)})}
    else if(m.g==='jakaro'){rm.pick='jakaro';c.inJk=true;
    const g=JSON.stringify({t:'go',g:'jakaro'});rm.clients.forEach(x=>{if(x.readyState===1)x.send(g)})}}
  else if(m.t==='leave'){drop(rm,c);pDrop(rm,c);c.inJk=false;c.inPl=false;moveHost(rm,c)}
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
 c.on('close',()=>{const rm=c.rm;if(!rm)return;rm.clients.delete(c);drop(rm,c);pDrop(rm,c);moveHost(rm,c);
  if(!rm.clients.size){rm.pl&&clearTimeout(rm.pl.tm);clearTimeout(rm.tm);clearTimeout(rm.et);rooms.delete(rm.id)}else bcast(rm)});
});
// نبض كل 25 ثانية: يمنع Render من قطع الاتصال ويشيل الاتصالات الميتة
setInterval(()=>{wss.clients.forEach(c=>{if(c.isAlive===false)return c.terminate();c.isAlive=false;try{c.ping()}catch(e){}})},25000);
server.listen(process.env.PORT||3000,()=>console.log('Jakaro server up'));
