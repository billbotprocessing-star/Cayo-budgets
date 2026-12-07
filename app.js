{
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const MAB=MONTHS.map(m=>m.slice(0,3));
const PAL=["#6366f1","#14b8a6","#f59e0b","#ec4899","#0ea5e9","#84cc16","#a855f7","#f97316","#64748b","#10b981","#e11d48","#94a3b8"];
const KEY="budget-template-2027";
const E=(n,g)=>({name:n,group:g,budget:null});
const DEFAULT=()=>({year:2027,start:1,
  groups:["Housing","Utilities","Food","Transportation","Health","Personal","Entertainment","Debt","Giving","Other"],
  income:[{name:"Paycheck (net)",amount:null},{name:"Side Income",amount:null}],
  expenses:[E("Rent / Mortgage","Housing"),E("Home / Renters Insurance","Housing"),E("Electric","Utilities"),E("Water / Sewer","Utilities"),E("Internet","Utilities"),E("Phone","Utilities"),E("Groceries","Food"),E("Dining Out","Food"),E("Car Payment","Transportation"),E("Gas / Fuel","Transportation"),E("Auto Insurance","Transportation"),E("Health Insurance","Health"),E("Medical / Pharmacy","Health"),E("Gym","Health"),E("Pets","Personal"),E("Personal Care","Personal"),E("Subscriptions","Entertainment"),E("Entertainment","Entertainment"),E("Credit Card Payment","Debt"),E("Gifts / Donations","Giving"),E("Miscellaneous","Other"),E("Household Supplies","Other"),E("Education","Other"),E("Pet Insurance","Personal")],
  savings:["Emergency Fund","401(k)","Roth IRA","Brokerage"].map(n=>({name:n,balance:null,contrib:null,ret:null})),
  debts:[],tx:[]});

let S;
try{S=JSON.parse(localStorage.getItem(KEY))||DEFAULT()}catch(e){S=DEFAULT()}
S.rules=S.rules||{};
const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const save=()=>{S._updated=Date.now();saveLocal();queuePush()};
const today=new Date();
let M=(today.getFullYear()===S.year)?today.getMonth()+1:(today.getFullYear()===S.year-1&&today.getMonth()===11)?0:S.start;

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>Number(v)||0;
const $=(n,d=0)=>{const v=num(n);const s=Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});return v===0?"–":(v<0?"-$":"$")+s};
const $2=n=>$(n,2);
const pct=v=>(!isFinite(v)||v===0)?"–":Math.round(v*100)+"%";
const sign=(v,d=0)=>`<span class="${v<0?"neg":v>0?"pos":""}">${$(v,d)}</span>`;
const sum=a=>a.reduce((t,x)=>t+num(x),0);
const named=a=>a.filter(x=>x.name&&x.name.trim());

// ---------- calc (mirrors the spreadsheet formulas)
const typeOf=c=>named(S.income).some(x=>x.name===c)?"Income":named(S.savings).some(x=>x.name===c)?"Savings":named(S.expenses).some(x=>x.name===c)?"Expense":"Check category";
const groupOf=c=>(S.expenses.find(x=>x.name===c)||{}).group||"";
// m: 1-12 = month of the budget year, 0 = December of the year before, null = the whole budget year
const txIn=(m)=>S.tx.filter(t=>{const d=new Date(t.date+"T00:00");if(m===0)return d.getFullYear()===S.year-1&&d.getMonth()===11;return d.getFullYear()===S.year&&(m==null||d.getMonth()+1===m)});
const mName=m=>m===0?`December ${S.year-1}`:MONTHS[m-1];
const mAbbr=m=>m===0?`Dec ’${String(S.year-1).slice(-2)}`:MAB[m-1];
const act=(cat,m)=>sum(txIn(m).filter(t=>t.cat===cat).map(t=>t.amount));
const actType=(ty,m)=>sum(txIn(m).filter(t=>typeOf(t.cat)===ty).map(t=>t.amount));
const actGroup=(g,m)=>sum(txIn(m).filter(t=>groupOf(t.cat)===g&&typeOf(t.cat)==="Expense").map(t=>t.amount));
const planInc=()=>sum(S.income.map(x=>x.amount)),planExp=()=>sum(S.expenses.map(x=>x.budget)),planSav=()=>sum(S.savings.map(x=>x.contrib));
const planGroup=g=>sum(S.expenses.filter(x=>x.group===g).map(x=>x.budget));
const tracked=()=>13-S.start;

// ---------- pie
function pie(title,items,extra=""){
  const tot=sum(items.map(i=>i.value));
  const it=items.map((x,i)=>({...x,c:x.c||PAL[i%PAL.length]})).filter(x=>num(x.value)>0);
  if(!tot) return `<div class="card"><h3>${esc(title)}</h3><p class="empty">Nothing here yet — add numbers and this pie fills in.</p>${extra}</div>`;
  let a=-Math.PI/2,paths="";const R=90,r=52,C=100;
  for(const x of it){const f=x.value/tot,b=a+f*2*Math.PI;
    if(f>=.9999){paths+=`<circle cx="${C}" cy="${C}" r="${(R+r)/2}" fill="none" stroke="${x.c}" stroke-width="${R-r}"/>`}
    else{const L=f>.5?1:0,p=(rad,ang)=>`${C+rad*Math.cos(ang)},${C+rad*Math.sin(ang)}`;
      paths+=`<path d="M${p(R,a)}A${R},${R} 0 ${L} 1 ${p(R,b)}L${p(r,b)}A${r},${r} 0 ${L} 0 ${p(r,a)}Z" fill="${x.c}" stroke="var(--card)" stroke-width="2"/>`}
    a=b}
  return `<div class="card"><h3 style="margin-bottom:12px">${esc(title)}</h3><div class="pie">
  <svg viewBox="0 0 200 200" role="img" aria-label="${esc(title)}">${paths}<text x="100" y="98" text-anchor="middle" font-size="13" fill="var(--mute)" font-weight="700">total</text><text x="100" y="118" text-anchor="middle" font-size="19" font-weight="900" fill="currentColor">${esc($(tot))}</text></svg>
  <ul class="leg">${it.map(x=>`<li><i style="background:${x.c}"></i><span>${esc(x.label)}</span><b>${Math.round(x.value/tot*100)}%</b></li>`).join("")}</ul></div>${extra}</div>`}
function overspent(){
  const months=[...Array(13)].map((_,i)=>i).filter(m=>txIn(m).some(t=>typeOf(t.cat)==="Expense"));
  const head=`<div class="ovs"><h3>Overspent by month</h3>`;
  if(!months.length)return head+`<p class="hint">Once you log spending, any category that goes over its budget shows up here, month by month.</p></div>`;
  return head+`<p class="hint">Categories where spending went over the monthly budget.</p>`+months.map(m=>{
    const over=named(S.expenses).map(x=>({n:x.name,b:num(x.budget),o:act(x.name,m)-num(x.budget)})).filter(x=>x.o>.004).sort((a,b)=>b.o-a.o);
    return `<div class="ovm${m===M?" cur":""}"><b>${mName(m)}</b>${over.length?`<span class="ovt neg">${over.length} over · ${esc($(sum(over.map(x=>x.o))))}</span>`:`<span class="ovt pos">All on budget</span>`}
      ${over.length?`<ul>${over.map(x=>`<li><span>${esc(x.n)}${x.b?"":` <em>(no budget set)</em>`}</span><b class="neg">+${esc($2(x.o))}</b></li>`).join("")}</ul>`:""}</div>`}).join("")+`</div>`}

const bar=(f,c)=>`<div class="bar"><i style="width:${Math.min(100,Math.max(0,f*100))}%;background:${f>1?"var(--coral)":c}"></i></div>`;

// ---------- views
const V={};
V.dashboard=()=>{
  const inc=actType("Income",M),exp=actType("Expense",M),sav=actType("Savings",M),left=inc-exp-sav;
  const pI=planInc(),pE=planExp(),pS=planSav();
  const msg=!S.income.some(x=>num(x.amount))&&!S.tx.length?"Welcome! Start on the Setup tab: add your income and a monthly budget for each category.":
    !inc?`No paychecks logged for ${mName(M)} yet — add them on the Transactions tab.`:
    left>=0?`You're in the green for ${mName(M)} — nice work!`:`You've spent more than came in this month. Check the red rows below.`;
  const rows=S.groups.map(g=>{const p=planGroup(g),a=actGroup(g,M);return{g,p,a}});
  const tile=(lab,a,p,col)=>`<div class="tile${a<0?" bad":""}" style="--c:${col}"><small>${lab}</small><b>${esc($(a))}</b><small>planned: ${esc($(p))}</small></div>`;
  const room=pI-pE-pS;
  return `<div class="tiles">${tile("Money in",inc,pI,"#6366f1")}${tile("Spent",exp,pE,"#f59e0b")}${tile("Saved",sav,pS,"#a855f7")}${tile("Left over",left,pI-pE-pS,left<0?"var(--neg)":"var(--pos)")}</div>
  <div class="status">${esc(msg)}</div>
  <div class="grid2">
   <div class="card"><h3>Spending by group · ${mName(M)}</h3><p class="hint">Red rows are over budget.</p>
    <table class="stack"><thead><tr><th>Group</th><th class="n">Planned</th><th class="n">Spent</th><th class="n">Left</th><th>% used</th></tr></thead><tbody>
    ${rows.map(r=>{const f=r.p?r.a/r.p:(r.a>0?1.01:0);return `<tr class="${r.a>r.p?"over":""}"><td><b>${esc(r.g)}</b></td><td class="n">${$(r.p)}</td><td class="n">${$(r.a)}</td><td class="n">${$(r.p-r.a)}</td><td>${bar(f,"var(--teal)")}</td></tr>`}).join("")}
    <tr class="tot"><td>Total</td><td class="n">${$(pE)}</td><td class="n">${$(exp)}</td><td class="n">${$(pE-exp)}</td><td>${pct(pE?exp/pE:0)}</td></tr></tbody></table></div>
   ${pie("Where I PLAN to spend (per month)",rows.map(r=>({label:r.g,value:r.p})),overspent())}
   ${pie(`Where my money ACTUALLY went in ${mName(M)}`,rows.map(r=>({label:r.g,value:r.a})))}
   ${pie("My paycheck split (plan)",[{label:"Bills & spending",value:pE,c:"#f59e0b"},{label:"Savings & investing",value:pS,c:"#a855f7"},{label:"Extra breathing room",value:Math.max(0,room),c:"#10b981"}])}
  </div>${room<0?`<p class="status" style="color:var(--red)">Your plan spends more than you earn by ${esc($(-room))}/month. Lower a few budgets on the Setup tab.</p>`:""}`};

let filt="";
V.transactions=()=>{
  const opts=(label,arr)=>{const n=named(arr);return n.length?`<optgroup label="${label}">${n.map(x=>`<option>${esc(x.name)}</option>`).join("")}</optgroup>`:""};
  const d=new Date(S.year,M-1,Math.min(today.getDate(),28));const dv=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const list=txIn(M).filter(t=>!filt||(t.desc+" "+t.cat).toLowerCase().includes(filt.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date));
  const tc={Income:"#6366f1",Expense:"#f59e0b",Savings:"#a855f7"};
  return importCard()+`<div class="card"><h2>Add a transaction</h2><p class="hint">Amounts are always positive. Savings deposits: pick the account name as the category.</p>
  <form id="txf" class="form"><div><label for="td">Date</label><input id="td" type="date" required value="${dv}"></div>
  <div class="wide"><label for="tdesc">Description</label><input id="tdesc" placeholder="e.g. Grocery store" required></div>
  <div class="wide"><label for="tcat">Category</label><select id="tcat" required>${opts("Income",S.income)}${opts("Expenses",S.expenses)}${opts("Savings",S.savings)}</select></div>
  <div><label for="tamt">Amount</label><input id="tamt" type="number" step="0.01" min="0" inputmode="decimal" required placeholder="0.00"></div>
  <button class="btn">Add</button>
  <div id="tdebtW" class="debtw" hidden><label for="tdebt">Paying off which debt? Its balance goes down by this amount.</label><select id="tdebt">${debtOpts("")}</select></div></form></div>
  <div class="card"><div class="row"><h2>${mName(M)} transactions</h2><input id="tq" style="max-width:260px" placeholder="Search…" value="${esc(filt)}"></div>
  ${list.length?`<table class="stack"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th class="n">Amount</th><th></th></tr></thead><tbody>
  ${list.map(t=>{const ty=typeOf(t.cat);return `<tr><td>${esc(new Date(t.date+"T00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"}))}</td><td>${esc(t.desc)}</td><td>${esc(t.cat)}${isDebtCat(t.cat)&&S.debts.some(d=>d.name)?`<select data-tdebt="${esc(t.id)}" class="mini" aria-label="Linked debt">${debtOpts(t.debt)}</select>`:t.debt?`<div class="hint" style="margin:0">→ ${esc(debtName(t.debt))}</div>`:""}</td><td><span class="tag" style="--c:${tc[ty]||"var(--neg)"}">${esc(ty)}</span></td><td class="n">${$2(t.amount)}</td><td><button class="x" data-del="${esc(t.id)}" aria-label="Delete">×</button></td></tr>`}).join("")}
  <tr class="tot"><td colspan="4">Money in ${esc($2(actType("Income",M)))} · Spent ${esc($2(actType("Expense",M)))} · Saved ${esc($2(actType("Savings",M)))}</td><td></td><td></td></tr></tbody></table>`
  :`<p class="empty">No transactions in ${mName(M)} ${S.year} yet.</p>`}</div>`};

// ---------- statement import (PDF + CSV), all in the browser
let IMP=null,impMsg="",impBusy=false;
const PDFJS="/vendor/pdfjs/"; // served from this site, not a public CDN
// hide account / card / routing numbers before anything is shown or saved: keep only the last 4 digits
const maskNums=t=>String(t).replace(/\d(?:[\s-]?\d){5,}/g,m=>"••••"+m.replace(/\D/g,"").slice(-4));
async function loadPdf(){
  if(!window.__pdfjs){const lib=await import(PDFJS+"pdf.min.mjs");
    globalThis.pdfjsWorker=await import(PDFJS+"pdf.worker.min.mjs"); // run in page: works on any host
    lib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.mjs";window.__pdfjs=lib}
  return window.__pdfjs}
async function pdfLines(file){
  const lib=await loadPdf();const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false});const doc=await task.promise;const out=[];
  for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent();
    const it=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width}));
    it.sort((a,b)=>b.y-a.y||a.x-b.x);const rows=[];
    for(const i of it){const r=rows.find(r=>Math.abs(r.y-i.y)<2.5);r?r.items.push(i):rows.push({y:i.y,items:[i]})}
    rows.sort((a,b)=>b.y-a.y).forEach(r=>{r.items.sort((a,b)=>a.x-b.x);let s="",end=null;
      for(const i of r.items){const g=end==null?0:i.x-end;s+=(end==null?"":g>6?"   ":g>.8?" ":"")+i.s;end=i.x+i.w}out.push(s)})}
  await task.destroy();return out}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const DATE_RE=/^\s*(?:(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?)(?![\d\/])/i;
const MONEY_RE=/\(?[-−]?\s?\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}\)?(?:\s?(?:CR|DR)\b|-(?!\d))?/gi;
const SKIP_RE=/beginning balance|ending balance|previous balance|new balance|opening balance|closing balance|^\s*total|subtotal|daily balance|minimum payment|payment due|credit limit|available credit|interest charge calc|balance forward/i;
const XFER_RE=/payment.{0,12}thank|autopay|auto pay|online payment|transfer (to|from)|online transfer|xfer|credit card payment|card payment|e-?payment|pymt|payment to/i;
const IN_RE=/payroll|direct dep|dir dep|salary|paycheck|deposit|refund|interest paid|zelle from|venmo cashout|cash out|reversal|reimburse/i;
const isoD=(y,m,d)=>`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
function toNum(t){const neg=/^\(|[-−]|\bCR\b|\)$/i.test(t.trim())&&!/\bDR\b/i.test(t);const v=parseFloat(t.replace(/[^\d.]/g,""));return{v,neg}}
function parseStatement(lines){
  const all=lines.join("\n"),years={};(all.match(/\b20\d\d\b/g)||[]).forEach(y=>years[y]=(years[y]||0)+1);
  const yr=+Object.keys(years).sort((a,b)=>years[b]-years[a])[0]||S.year;
  const card=/credit card|card ?member|minimum payment due|credit limit|new balance/i.test(all);
  let section=null;const rows=[];
  for(const ln of lines){
    const m=ln.match(DATE_RE),money=[...ln.matchAll(MONEY_RE)];
    if(!m||!money.length){const l=ln.toLowerCase();
      if(/deposits|credits|additions|money in/.test(l))section="in";
      else if(/withdrawals|debits|purchases|checks paid|fees|charges|subtractions|money out|card transactions/.test(l))section="out";continue}
    let y=m[3]?+m[3]:m[6]?+m[6]:yr;if(y<100)y+=2000;
    const mo=m[1]?+m[1]:MON[m[4].slice(0,3).toLowerCase()],d=m[1]?+m[2]:+m[5];if(!(mo>=1&&mo<=12&&d>=1&&d<=31))continue;
    const pick=money.length>=2?money[money.length-2]:money[0];
    let desc=ln.slice(m[0].length,pick.index).replace(DATE_RE,"").replace(MONEY_RE," ").replace(/\s{2,}/g," ").trim();
    if(!desc||SKIP_RE.test(desc))continue;
    const {v,neg}=toNum(pick[0]);if(!v)continue;
    let dir=card?(neg?"in":"out"):(neg?"out":section||(IN_RE.test(desc)?"in":"out"));
    rows.push({date:isoD(y,mo,d),desc:maskNums(desc),amount:v,dir})}
  return rows}
function parseCSV(text){
  const rows=[];let r=[],f="",q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];
    if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===","){r.push(f);f=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;r.push(f);rows.push(r);r=[];f=""}else f+=ch}
  if(f||r.length){r.push(f);rows.push(r)}
  const hi=rows.findIndex(r=>r.some(c=>/date/i.test(c)));if(hi<0)return[];
  const h=rows[hi].map(c=>c.trim().toLowerCase()),col=re=>h.findIndex(c=>re.test(c));
  const cD=col(/date/),cDe=col(/desc|payee|merchant|name|memo|details|transaction/),cA=col(/^amount|amount$/),cDb=col(/debit|withdraw|charge/),cCr=col(/credit|deposit/);
  const pd=s=>{s=(s||"").trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return isoD(m[1],m[2],m[3]);
    m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m)return isoD(m[3].length===2?"20"+m[3]:m[3],m[1],m[2]);return null};
  const data=rows.slice(hi+1).filter(r=>r.length>1&&pd(r[cD]));
  const raw=data.map(r=>{let a;if(cA>=0)a=parseFloat((r[cA]||"").replace(/[$,\s]/g,"").replace(/^\((.*)\)$/,"-$1"));
    else{const db=parseFloat((r[cDb]||"").replace(/[$,\s]/g,""))||0,cr=parseFloat((r[cCr]||"").replace(/[$,\s]/g,""))||0;a=cr?cr:-Math.abs(db)}
    return{date:pd(r[cD]),desc:(r[cDe]||"").trim().replace(/\s{2,}/g," "),a}}).filter(x=>x.a);
  const negs=raw.filter(x=>x.a<0).length,outNeg=cA<0||negs>=raw.length/2; // most rows are spending
  return raw.map(x=>({date:x.date,desc:maskNums(x.desc),amount:Math.abs(x.a),dir:(x.a<0)===outNeg?"out":"in"}))}
const STOP=new Set("POS DEBIT CARD PURCHASE ACH WEB ONLINE RECURRING CHECKCARD VISA MC SQ TST PP WWW COM INC LLC THE PAYMENT DES ID INDN CO ORIG".split(" "));
const keyOf=s=>String(s).toUpperCase().replace(/[^A-Z ]/g," ").split(/\s+/).filter(w=>w.length>1&&!STOP.has(w)).slice(0,2).join(" ");
const HINTS=[[/publix|kroger|aldi|walmart|wal-mart|target|whole foods|trader joe|safeway|costco|h-e-b|\bheb\b|wegmans|food lion|sprouts|grocery|harris teeter|winn.?dixie/i,["Groceries"]],
 [/mcdonald|starbucks|chick-fil|chipotle|doordash|uber ?eats|grubhub|restaurant|cafe|pizza|taco|dunkin|wendy|burger|subway|panera|sushi|grill|bar & /i,["Dining Out"]],
 [/shell|exxon|chevron|\bbp\b|sunoco|wawa|racetrac|quiktrip|circle k|marathon|speedway|7-eleven|citgo|\bgas\b|fuel/i,["Gas / Fuel"]],
 [/netflix|spotify|hulu|disney|apple\.com|itunes|youtube|prime video|audible|patreon|adobe|hbo|paramount|peacock|icloud/i,["Subscriptions"]],
 [/verizon|at&t|\batt\b|t-mobile|tmobile|cricket|mint mobile/i,["Phone"]],[/comcast|xfinity|spectrum|\bcox\b|frontier|fios|starlink/i,["Internet"]],
 [/duke energy|\bfpl\b|electric|power co|energy/i,["Electric"]],[/water|sewer/i,["Water / Sewer"]],
 [/geico|progressive|state farm|allstate|liberty mutual/i,["Auto Insurance"]],[/cvs|walgreens|pharmacy|rite aid/i,["Medical / Pharmacy"]],
 [/planet fit|gym|fitness|crossfit|orangetheory|equinox|ymca/i,["Gym"]],[/petsmart|petco|chewy|veterinar|\bvet\b/i,["Pets"]],
 [/\brent\b|apartment|mortgage|property m/i,["Rent / Mortgage"]],[/amazon|amzn/i,["Household Supplies","Miscellaneous"]],
 [/ulta|sephora|salon|barber|spa\b/i,["Personal Care"]]];
function guess(desc,dir){
  const k=keyOf(desc),ok=c=>c&&[...named(S.income),...named(S.expenses),...named(S.savings)].some(x=>x.name===c);
  if(ok(S.rules[k]))return S.rules[k];
  const past=S.tx.find(t=>keyOf(t.desc)===k&&k);if(past&&ok(past.cat))return past.cat;
  if(dir==="in"){const inc=named(S.income);return(inc.find(x=>/pay/i.test(x.name))||inc[0]||{}).name||""}
  for(const[re,cats]of HINTS)if(re.test(desc)){const c=cats.find(ok);if(c)return c}
  return""}
async function readStatement(files){
  files=[...files];const file=files[0];const imgs=files.filter(isImage);
  impBusy=true;impMsg=imgs.length?`Getting the screenshot reader ready… (first time only, about 3 MB)`:`Reading ${file.name}…`;render();
  try{let rows;
    if(imgs.length){let last=0;
      const pages=await ocrImages(imgs,(i,p)=>{const pct=Math.round((p||0)*100);if(i<0)return;if(pct-last>=10||pct===0||pct===100){last=pct;const el=view.querySelector(".imp-status");if(el)el.textContent=`Reading screenshot ${i+1} of ${imgs.length}… ${pct}%`}});
      rows=parseScreens(pages);
      if(!rows.length)throw new Error("Couldn't find transactions in that screenshot. Make sure the dates, names and amounts are clear and not cut off, or try a PDF or CSV from your bank.")}
    else if(/\.csv$/i.test(file.name)||file.type==="text/csv")rows=parseCSV(await file.text());
    else{const lines=await pdfLines(file);
      if(lines.join("").replace(/\s/g,"").length<80)throw new Error("This PDF has no readable text — it's probably a scanned image. Download the CSV version from your bank instead.");
      rows=parseStatement(lines)}
    if(!rows.length)throw new Error("Couldn't find any transactions in that file. If your bank offers a CSV download, try that instead.");
    IMP={file:imgs.length>1?`${imgs.length} screenshots`:file.name,shots:!!imgs.length,rows:rows.map(r=>{const xfer=XFER_RE.test(r.desc);
      const dup=S.tx.some(t=>t.date===r.date&&Math.abs(num(t.amount)-r.amount)<.005&&(keyOf(t.desc)===keyOf(r.desc)||t.desc===r.desc));
      return{...r,cat:xfer?"":guess(r.desc,r.dir),on:!xfer&&!dup,note:dup?"Already added":xfer?"Looks like a transfer or card payment":r.noDate?"No date found, please check":""}})};
    impMsg="";
  }catch(e){IMP=null;impMsg=/password/i.test(e&&e.name||"")?"This PDF is password-protected. Open it, save a copy without a password, and try again.":(e&&e.message&&!/import|fetch|module/i.test(e.message)?e.message:"Couldn't read that file. Check your internet connection (the PDF reader loads once) or try the CSV version.");console.error(e)}
  impBusy=false;render()}
// ---------- screenshots: on-device text recognition (Tesseract, served from this site)
const TESS="/vendor/tesseract/";
let tessLoad=null;
function loadTess(){if(window.Tesseract)return Promise.resolve(window.Tesseract);
  return tessLoad||(tessLoad=new Promise((ok,no)=>{const sc=document.createElement("script");sc.src=TESS+"tesseract.min.js";sc.onload=()=>ok(window.Tesseract);sc.onerror=()=>{tessLoad=null;no(new Error("Couldn't load the screenshot reader. Check your internet connection and try again."))};document.head.appendChild(sc)}))}
const isImage=f=>/^image\//.test(f.type)||/\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(f.name);
async function prepImage(file){ // grayscale, flip dark-mode screenshots to dark-on-light, enlarge small ones
  let bmp;try{bmp=await createImageBitmap(file)}catch(e){throw new Error(`Couldn't open ${file.name}. Use a PNG or JPG screenshot.`)}
  const k=Math.min(2,Math.max(1,1400/bmp.width)),c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
  const g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(bmp,0,0,c.width,c.height);bmp.close&&bmp.close();
  const im=g.getImageData(0,0,c.width,c.height),d=im.data;let sum=0;
  for(let i=0;i<d.length;i+=4){const y=.299*d[i]+.587*d[i+1]+.114*d[i+2];d[i]=d[i+1]=d[i+2]=y;sum+=y}
  if(sum/(d.length/4)<110)for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=255-d[i]}
  g.putImageData(im,0,0);return c}
async function ocrImages(files,progress){
  const T=await loadTess(),base=location.origin+TESS;
  let cur=0;const worker=await T.createWorker("eng",1,{workerPath:base+"worker.min.js",corePath:base+"core",langPath:base+"lang",workerBlobURL:false,
    logger:m=>{if(m.status==="recognizing text")progress(cur,m.progress);else if(/loading|initializ/.test(m.status||""))progress(-1,m.progress)}});
  await worker.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1"});
  const out=[];
  try{for(cur=0;cur<files.length;cur++){progress(cur,0);const canvas=await prepImage(files[cur]);const {data}=await worker.recognize(canvas);out.push(String(data.text||"").split(/\r?\n/));canvas.width=canvas.height=0}}
  finally{await worker.terminate()}
  return out}
const WEEKDAY="(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?,?\\s+";
const HDR_MON=new RegExp(`^(?:${WEEKDAY})?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?$`,"i");
const SMONEY=/([+-])?\s?\$?\s?(\d{1,3}(?:,\d{3})*\.\d{2})\b/g;
const SCREEN_SKIP=/available|balance|current|pending$|^pending\b|^search|^transactions?$|recent activity|see all|statement|^filter|^\d{1,2}:\d{2}(\s?[ap]m)?$|account ending|routing|^(checking|savings)\b.*\d{4}$/i;
function yearFor(mo){const t=new Date();return mo>t.getMonth()+2?t.getFullYear()-1:t.getFullYear()}
function screenDate(t){const now=new Date();
  if(/^today\b/i.test(t))return isoToday();
  if(/^yesterday\b/i.test(t)){now.setDate(now.getDate()-1);return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`}
  let m=t.match(HDR_MON);if(m){const mo=MON[m[1].toLowerCase()];return isoD(m[3]?+m[3]:yearFor(mo),mo,+m[2])}
  m=t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);if(m){let y=m[3]?+m[3]:yearFor(+m[1]);if(y<100)y+=2000;return isoD(y,+m[1],+m[2])}
  return null}
const LABELS=/^(food( & drink)?|drink|groceries|grocery|dining|restaurants?|entertainment|utilities|bills?( & utilities)?|pets?|gas|fuel|auto|transport(ation)?|travel|shopping|general merchandise|merchandise|health|medical|personal|personal care|services?|fees?|other|misc(ellaneous)?|income|deposit|paycheck|transfer|payment|subscriptions?|home|housing|rent|education|gifts?|charity|insurance|pending|posted|debit|credit|purchase)$/i;
const isLabel=t=>{const x=t.trim().replace(/\s+/g," ");return LABELS.test(x)||[...S.expenses,...S.income,...S.savings].some(e=>e.name&&e.name.toLowerCase()===x.toLowerCase())||S.groups.some(g=>g.toLowerCase()===x.toLowerCase())};
function parseScreens(pages){
  const rows=[];
  for(const lines of pages){let cur=null,pend=null;
    for(let raw of lines){let L=String(raw).replace(/[—–−]/g,"-").replace(/\bS(?=\d{1,3}(?:,\d{3})*\.\d{2}\b)/g,"$").replace(/\s{2,}/g," ").trim();
      if(!L||L.length<2){continue}
      const hd=screenDate(L);if(hd){cur=hd;pend=null;continue}
      if(SCREEN_SKIP.test(L)){continue}
      const dm=L.match(DATE_RE),money=[...L.matchAll(SMONEY)].filter(x=>/[$+-]/.test(x[0])||/\.\d{2}$/.test(x[2]));
      if(!money.length){if(/[a-z]{3}/i.test(L)&&!/^[\d\s.,$:/-]+$/.test(L))pend=L;continue}
      const a=money[0],v=parseFloat(a[2].replace(/,/g,""));if(!v){continue}
      let date=cur,desc=L.slice(0,a.index);
      if(dm){const mo=dm[1]?+dm[1]:MON[dm[4].slice(0,3).toLowerCase()],dd=dm[1]?+dm[2]:+dm[5];let y=dm[3]?+dm[3]:dm[6]?+dm[6]:yearFor(mo);if(y<100)y+=2000;
        if(mo>=1&&mo<=12&&dd>=1&&dd<=31){date=isoD(y,mo,dd);desc=desc.slice(dm[0].length)}}
      desc=desc.replace(SMONEY," ").replace(/[|•·]+/g," ").replace(/\s{2,}/g," ").trim();
      if(!/[a-z]{2}/i.test(desc)||(pend&&isLabel(desc)))desc=pend||desc;
      pend=null;if(!desc)continue;
      const dir=a[1]==="-"?"out":a[1]==="+"?"in":(IN_RE.test(desc)?"in":"out");
      rows.push({date:date||isoToday(),desc:maskNums(desc),amount:v,dir,noDate:!date})}}
  const seen=new Set();return rows.filter(r=>{const k=r.date+"|"+r.amount.toFixed(2)+"|"+keyOf(r.desc);if(seen.has(k))return false;seen.add(k);return true})} // overlapping screenshots
const IMP_ACK="cayo-import-warning-ok";
function openImport(){const pick=()=>document.getElementById("imp").click();
  let ok=false;try{ok=localStorage.getItem(IMP_ACK)==="1"}catch(e){}
  if(ok)return pick();
  ask("Before you upload a statement",
    "How it works: the file or screenshot is read on this device, in your browser. Only the transactions you approve are saved (date, description, amount). The file is never uploaded or kept.\n\nSafeguards: account, card and routing numbers in descriptions are hidden as ••••1234, and the app can only send data to your own account.\n\nPlease don't upload documents that contain sensitive information like full bank account or routing numbers, card numbers or your Social Security number. For screenshots, crop out your account number and balance first. The safest choice is a transactions-only CSV from your bank.",
    ()=>{try{localStorage.setItem(IMP_ACK,"1")}catch(e){}pick()},"I understand, choose file","Cancel")}
function importCard(){
  const intro=`<div class="card" style="border:2px dashed var(--lav)"><div class="row"><div><h2>Import a bank statement</h2>
  <p class="hint" style="margin:4px 0 0">Upload a PDF statement, a CSV download, or screenshots of your banking app (you can pick several). You'll check every transaction before it's added.</p></div>
  <button class="btn" id="impBtn" type="button" ${impBusy?"disabled":""}>${impBusy?"Reading…":"Choose statement"}</button><input id="imp" type="file" accept=".pdf,.csv,application/pdf,text/csv,image/*" multiple hidden></div>
  <div class="warnbox" role="note"><b>Before you upload: protect your banking information</b>
  <ul><li><b>How it works:</b> the file or screenshot is read on this device, inside your browser. Only the date, description and amount of the transactions you approve are saved to your account. The file itself is never uploaded, stored or kept after it's read.</li>
  <li><b>Safeguards:</b> long numbers in descriptions (account, card and routing numbers) are hidden as ••••1234 before anything is saved, and the app can only send data to your own account.</li>
  <li><b>Please don't upload documents with sensitive information</b> such as full bank account or routing numbers, card numbers or your Social Security number. Safeguards reduce risk but can't catch everything.</li>
  <li><b>Screenshots:</b> crop out your account number and balance before uploading, and include only the list of transactions.</li>
  <li><b>Safest option:</b> download a <b>transactions-only CSV</b> from your bank's website, or black out account details before uploading. Delete the file from your device when you're done.</li></ul></div>
  ${impMsg?`<p class="status imp-status" style="margin:12px 0 0">${esc(impMsg)}</p>`:""}</div>`;
  if(!IMP)return intro;
  const R=IMP.rows,on=R.filter(r=>r.on),miss=on.filter(r=>!r.cat).length;
  const opts=v=>`<option value="">Pick a category…</option>`+[["Income",S.income],["Expenses",S.expenses],["Savings",S.savings]].map(([l,a])=>{const n=named(a);return n.length?`<optgroup label="${l}">${n.map(x=>`<option ${x.name===v?"selected":""}>${esc(x.name)}</option>`).join("")}</optgroup>`:""}).join("");
  return `<div class="card" style="border:2px solid var(--lav)"><div class="row"><div><h2>Review ${R.length} transactions</h2><p class="hint" style="margin:4px 0 0">From ${esc(IMP.file)}.${IMP.shots?" Screenshots are read by text recognition, so double-check names, amounts and dates.":""} Uncheck anything you don't want. Categories are guesses: fix any that are wrong and the app remembers next time.</p></div>
  <div class="row" style="margin:0"><button class="btn ghost small" data-imp="all">Select all</button><button class="btn ghost small" data-imp="none">Select none</button></div></div>
  <div class="scroll"><table class="edit stack stack-lg" style="min-width:760px;table-layout:fixed"><colgroup><col style="width:44px"><col style="width:160px"><col><col style="width:110px"><col style="width:200px"><col style="width:170px"></colgroup><thead><tr><th></th><th>Date</th><th>Description</th><th class="n">Amount</th><th>Category</th><th>Note</th></tr></thead><tbody>
  ${R.map((r,i)=>`<tr style="${r.on?"":"opacity:.5"}"><td><input type="checkbox" data-ik="${i}.on" ${r.on?"checked":""} style="width:22px;min-height:22px" aria-label="Include"></td>
  <td><input type="date" data-ik="${i}.date" value="${esc(r.date)}"></td><td><input data-ik="${i}.desc" value="${esc(r.desc)}"></td>
  <td><input type="number" step="0.01" data-ik="${i}.amount" value="${esc(r.amount)}" style="text-align:right"></td>
  <td><select data-ik="${i}.cat" ${r.on&&!r.cat?'style="border-color:var(--coral)"':""}>${opts(r.cat)}</select></td>
  <td><small style="color:var(--mute)">${r.dir==="in"?"money in":"money out"}${r.note?` · <b style="color:var(--coral)">${esc(r.note)}</b>`:""}${+r.date.slice(0,4)!==S.year&&!r.date.startsWith(`${S.year-1}-12`)?` · <b style="color:var(--coral)">not ${S.year}</b>`:""}</small></td></tr>`).join("")}</tbody></table></div>
  <div class="row" style="margin:14px 0 0"><span class="hint" style="margin:0">${on.length} selected${miss?` · <b style="color:var(--red)">${miss} still need a category</b>`:""}</span>
  <div class="row" style="margin:0"><button class="btn ghost" data-imp="cancel">Cancel</button><button class="btn" data-imp="add" ${!on.length||miss?"disabled style='opacity:.5'":""}>Add ${on.length} transactions</button></div></div></div>`}

V.monthly=()=>{
  const inc=named(S.income),ex=named(S.expenses),sv=named(S.savings);
  const ti=sum(inc.map(x=>x.amount)),ta=sum(inc.map(x=>act(x.name,M)));
  const eb=sum(ex.map(x=>x.budget)),ea=sum(ex.map(x=>act(x.name,M)));
  const sb=sum(sv.map(x=>x.contrib)),sa=sum(sv.map(x=>act(x.name,M)));
  return `<div class="card" style="--th:var(--teal)"><h2>${mName(M)} summary</h2><p class="hint">Difference: plus (+) is always good.</p>
  <table class="stack"><thead><tr><th>Line</th><th class="n">Budgeted</th><th class="n">Actual</th><th class="n">Difference</th></tr></thead><tbody>
  <tr><td>Income</td><td class="n">${$(ti)}</td><td class="n">${$(ta)}</td><td class="n">${sign(ta-ti)}</td></tr>
  <tr><td>Expenses</td><td class="n">${$(eb)}</td><td class="n">${$(ea)}</td><td class="n">${sign(eb-ea)}</td></tr>
  <tr><td>Savings</td><td class="n">${$(sb)}</td><td class="n">${$(sa)}</td><td class="n">${sign(sa-sb)}</td></tr>
  <tr class="tot"><td>Left over</td><td class="n">${$(ti-eb-sb)}</td><td class="n">${$(ta-ea-sa)}</td><td class="n">${sign((ta-ea-sa)-(ti-eb-sb))}</td></tr></tbody></table></div>
  <div class="card" style="--th:var(--teal)"><h3>Income</h3><table class="stack"><thead><tr><th>Source</th><th class="n">Budgeted</th><th class="n">Actual</th><th class="n">Difference</th></tr></thead><tbody>
  ${inc.map(x=>{const a=act(x.name,M);return `<tr><td>${esc(x.name)}</td><td class="n">${$2(x.amount)}</td><td class="n">${$2(a)}</td><td class="n">${sign(a-num(x.amount),2)}</td></tr>`}).join("")}
  <tr class="tot"><td>Total income</td><td class="n">${$2(ti)}</td><td class="n">${$2(ta)}</td><td class="n">${$2(ta-ti)}</td></tr></tbody></table></div>
  <div class="card" style="--th:var(--coral)"><h3>Expenses</h3><p class="hint">Red rows are over budget.</p><table class="stack"><thead><tr><th>Category</th><th>Group</th><th class="n">Budgeted</th><th class="n">Actual</th><th class="n">Remaining</th><th>% used</th></tr></thead><tbody>
  ${ex.map(x=>{const a=act(x.name,M),b=num(x.budget);return `<tr class="${a>b?"over":""}"><td>${esc(x.name)}</td><td>${esc(x.group)}</td><td class="n">${$2(b)}</td><td class="n">${$2(a)}</td><td class="n">${$2(b-a)}</td><td>${b?bar(a/b,"var(--accent)"):(a?"over":"")}</td></tr>`}).join("")}
  <tr class="tot"><td>Total expenses</td><td></td><td class="n">${$2(eb)}</td><td class="n">${$2(ea)}</td><td class="n">${$2(eb-ea)}</td><td>${pct(eb?ea/eb:0)}</td></tr></tbody></table></div>
  <div class="card" style="--th:var(--lav)"><h3>Savings & investing</h3><table class="stack"><thead><tr><th>Account</th><th class="n">Budgeted</th><th class="n">Actual</th><th class="n">Difference</th></tr></thead><tbody>
  ${sv.map(x=>{const a=act(x.name,M);return `<tr><td>${esc(x.name)}</td><td class="n">${$2(x.contrib)}</td><td class="n">${$2(a)}</td><td class="n">${sign(a-num(x.contrib),2)}</td></tr>`}).join("")}
  <tr class="tot"><td>Total savings</td><td class="n">${$2(sb)}</td><td class="n">${$2(sa)}</td><td class="n">${$2(sa-sb)}</td></tr></tbody></table></div>`};

V.annual=()=>{
  const ms=[...Array(12)].map((_,i)=>i+1),T=tracked();
  const sec=(label,arr,bud,good,col)=>{const n=named(arr);const tot=ms.map(m=>sum(n.map(x=>act(x.name,m))));const ta=sum(tot),tb=sum(n.map(x=>num(x[bud])*T));
    return `<tr class="sec-h" style="--c:${col}"><td colspan="16">${label}</td></tr>
    ${n.map(x=>{const v=ms.map(m=>act(x.name,m)),t=sum(v),b=num(x[bud])*T;return `<tr class="sec" style="--c:${col}"><td>${esc(x.name)}</td>${v.map(a=>`<td class="n${bud==="budget"&&a>num(x.budget)&&a>0?" neg":""}">${$(a)}</td>`).join("")}<td class="n"><b>${$(t)}</b></td><td class="n">${$(b)}</td><td class="n">${sign(good==="under"?b-t:t-b)}</td></tr>`}).join("")}
    <tr class="tot sec-t" style="--c:${col}"><td>Total ${label.toLowerCase()}</td>${tot.map(v=>`<td class="n">${$(v)}</td>`).join("")}<td class="n">${$(ta)}</td><td class="n">${$(tb)}</td><td class="n">${$(good==="under"?tb-ta:ta-tb)}</td></tr>`};
  const left=ms.map(m=>actType("Income",m)-actType("Expense",m)-actType("Savings",m));
  const csec=(label,arr,bud,good,col)=>{const n=named(arr);const mt=sum(n.map(x=>act(x.name,M))),yt=sum(n.map(x=>sum(ms.map(m=>act(x.name,m))))),yb=sum(n.map(x=>num(x[bud])*T));
    return `<tr class="sec-h" style="--c:${col}"><td colspan="5">${label}</td></tr>${n.map(x=>{const a=act(x.name,M),t=sum(ms.map(m=>act(x.name,m))),b=num(x[bud])*T;
      return `<tr class="sec" style="--c:${col}"><td>${esc(x.name)}</td><td class="n${bud==="budget"&&a>num(x.budget)&&a>0?" neg":""}">${$(a)}</td><td class="n"><b>${$(t)}</b></td><td class="n">${$(b)}</td><td class="n">${sign(good==="under"?b-t:t-b)}</td></tr>`}).join("")}
    <tr class="tot sec-t" style="--c:${col}"><td>Total ${label.toLowerCase()}</td><td class="n">${$(mt)}</td><td class="n">${$(yt)}</td><td class="n">${$(yb)}</td><td class="n">${$(good==="under"?yb-yt:yt-yb)}</td></tr>`};
  const compact=`<div class="c12"><p class="hint">Showing ${mName(M)} plus the year so far. Pick another month at the top, or use a wider screen to see all 12 months side by side.</p>
    <table class="stack ann"><thead><tr><th></th><th class="n">${mAbbr(M)}</th><th class="n">Year total</th><th class="n">Budget</th><th class="n">Variance</th></tr></thead><tbody>
    ${csec("Income",S.income,"amount","over","#6366f1")}${csec("Expenses",S.expenses,"budget","under","#f59e0b")}${csec("Savings",S.savings,"contrib","over","#a855f7")}
    <tr class="tot"><td>Net left over</td><td class="n">${sign((M?left[M-1]:actType("Income",0)-actType("Expense",0)-actType("Savings",0)))}</td><td class="n">${sign(sum(left))}</td><td></td><td></td></tr></tbody></table></div>`;
  return `<div class="card"><h2>${S.year} at a glance</h2><p class="hint">Budget column covers the months you track (${MONTHS[S.start-1]}–December). Red month cells = over that category's monthly budget.</p>
  ${compact}<div class="scroll g12"><table class="grid12" style="min-width:940px"><thead><tr><th></th>${MAB.map(m=>`<th class="n">${m}</th>`).join("")}<th class="n">Total</th><th class="n">Budget</th><th class="n">Variance</th></tr></thead><tbody>
  ${sec("Income",S.income,"amount","over","#6366f1")}${sec("Expenses",S.expenses,"budget","under","#f59e0b")}${sec("Savings",S.savings,"contrib","over","#a855f7")}
  <tr class="tot" style="--x:0"><td>Net left over</td>${left.map(v=>`<td class="n">${sign(v)}</td>`).join("")}<td class="n">${sign(sum(left))}</td><td></td><td></td></tr></tbody></table></div></div>
  <div class="grid2">${pie("Year-to-date spending by group",S.groups.map(g=>({label:g,value:actGroup(g,null)})))}${pie("Year plan by group (monthly × months tracked)",S.groups.map(g=>({label:g,value:planGroup(g)*T})))}</div>`};

V.savings=()=>{
  const now=today.getFullYear()>S.year?12:today.getFullYear()<S.year?0:today.getMonth()+1;
  const done=Math.max(0,Math.min(12,now)-S.start+1);
  const rows=named(S.savings).map(x=>{let b=num(x.balance);const r=num(x.ret)/100,c=num(x.contrib),p=[];
    for(let m=1;m<=12;m++){if(m<S.start){p.push(null);continue}b=b*(1+r/12)+c;p.push(b)}
    const actual=sum(txIn(null).filter(t=>t.cat===x.name).map(t=>t.amount)),plan=c*done;
    return{x,p,end:p[11],actual,plan,est:num(x.balance)+actual}});
  const T=k=>sum(rows.map(r=>r[k]));
  return `<div class="card" style="--th:var(--lav)"><h2>Savings & investment tracker</h2><p class="hint">Projected month-end balance = last month × (1 + yearly return ÷ 12) + monthly deposit. Change balances and deposits on the Setup tab.</p>
  ${rows.length?`<div class="c12"><p class="hint">Showing ${mName(M)}. Pick another month at the top, or use a wider screen to see all 12 months.</p><table class="stack"><thead><tr><th>Account</th><th class="n">Start</th><th class="n">End of ${mAbbr(M)}</th><th class="n">Year-end</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.x.name)}</td><td class="n">${$(r.x.balance)}</td><td class="n">${r.p[M-1]==null?"–":$(r.p[M-1])}</td><td class="n">${$(r.end)}</td></tr>`).join("")}
  <tr class="tot"><td>Total</td><td class="n">${$(sum(S.savings.map(x=>x.balance)))}</td><td class="n">${M<S.start?"–":$(sum(rows.map(r=>r.p[M-1])))}</td><td class="n">${$(T("end"))}</td></tr></tbody></table></div>
  <div class="scroll g12"><table class="grid12" style="min-width:900px"><thead><tr><th>Account</th><th class="n">Start</th>${MAB.map(m=>`<th class="n">${m}</th>`).join("")}</tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.x.name)}</td><td class="n">${$(r.x.balance)}</td>${r.p.map(v=>`<td class="n">${v==null?"":$(v)}</td>`).join("")}</tr>`).join("")}
  <tr class="tot"><td>Total</td><td class="n">${$(sum(S.savings.map(x=>x.balance)))}</td>${MAB.map((_,i)=>`<td class="n">${i+1<S.start?"":$(sum(rows.map(r=>r.p[i])))}</td>`).join("")}</tr></tbody></table></div>`:`<p class="empty">Add savings accounts on the Setup tab.</p>`}</div>
  <div class="grid2"><div class="card" style="--th:var(--lav)"><h3>Am I on track?</h3><p class="hint">Plan to date = monthly deposit × months so far. Log deposits as transactions using the account name.</p>
  <table class="stack"><thead><tr><th>Account</th><th class="n">Year-end (projected)</th><th class="n">Deposited</th><th class="n">Plan to date</th><th class="n">Ahead / behind</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.x.name)}</td><td class="n">${$(r.end)}</td><td class="n">${$(r.actual)}</td><td class="n">${$(r.plan)}</td><td class="n">${sign(r.actual-r.plan)}</td></tr>`).join("")}
  <tr class="tot"><td>Total</td><td class="n">${$(T("end"))}</td><td class="n">${$(T("actual"))}</td><td class="n">${$(T("plan"))}</td><td class="n">${$(T("actual")-T("plan"))}</td></tr></tbody></table></div>
  ${pie("Where my savings live (projected year-end)",rows.map(r=>({label:r.x.name,value:r.end})))}</div>`};

function dataCard(){return `<div class="card"><h3>Your data</h3><p class="hint">${USER?`Signed in as <b>${esc(USER.email)}</b>. Every change saves to your account automatically.`:`Not signed in: this budget lives only in this browser. <button class="linkbtn" id="gosign">Sign in to sync it</button>`}</p><p class="hint">Back up to a file, restore it on another device, or start fresh.</p>${(()=>{const l=snapshots();return l.length?`<div class="snaps"><b>Saved copies on this device</b><p class="hint" style="margin:2px 0 8px">Made automatically before this device's budget was replaced. Restoring one makes it your current budget (the current one is saved as a copy first).</p>${l.map((x,i)=>`<div class="snap"><span>${esc(when(x.at))} · ${esc(x.reason)} · ${esc(x.year)} budget, ${x.n} transaction${x.n===1?"":"s"}</span><button class="btn ghost small" data-snap="${i}">Restore</button></div>`).join("")}</div>`:""})()}
  <div class="row" style="justify-content:flex-start"><button class="btn" id="bk">Back up (.json)</button><button class="btn ghost" id="csv">Export transactions (.csv)</button>
  <label class="btn ghost" style="display:inline-flex;align-items:center">Restore backup<input id="rs" type="file" accept=".json,application/json" hidden></label>
  <button class="btn ghost" id="cp">Copy backup text</button><button class="btn ghost" id="reset" style="color:var(--red)">Clear everything</button></div><p id="dmsg" class="hint"></p></div>`}
// ---------- render + events
const view=document.getElementById("view"),msel=document.getElementById("month");
const fillMonths=()=>{if(msel.dataset.y==String(S.year))return;msel.dataset.y=S.year;msel.innerHTML=`<option value="0">December ${S.year-1}</option>`+MONTHS.map((m,i)=>`<option value="${i+1}">${m} ${S.year}</option>`).join("")};fillMonths();
const cur=()=>{const h=location.hash.slice(1);return V[h]?h:"dashboard"};
function render(){
  document.getElementById("yr").textContent=S.year;fillMonths();msel.value=M;
  document.body.classList.toggle("locked",GATE!=="app");showSync();
  if(GATE!=="app"){view.innerHTML=GATE==="boot"?`<p class="empty">Loading your budget…</p>`:V.login();return}
  const c=cur();document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+c));
  try{view.innerHTML=(NOTE?`<p class="status">${esc(NOTE)}</p>`:"")+V[c]()}catch(e){view.innerHTML=`<p class="empty">Something went wrong drawing this tab. Try Setup → Back up, then Clear everything.</p>`;console.error(e)}
}
addEventListener("hashchange",()=>{NOTE="";render();scrollTo(0,0)});
msel.addEventListener("change",()=>{M=+msel.value;render()});

const dlg=document.getElementById("dlg");
function ask(t,m,yes,yesL="OK",noL="Cancel",no){const Y=document.getElementById("dlgYes"),N=document.getElementById("dlgNo");
  document.getElementById("dlgT").textContent=t;document.getElementById("dlgM").textContent=m;Y.textContent=yesL;N.textContent=noL;
  Y.onclick=()=>{dlg.close();yes()};N.onclick=()=>{dlg.close();no&&no()};dlg.oncancel=e=>{if(no)e.preventDefault()};dlg.showModal()}

function setK(k,v){const p=k.split(".");let o=S;for(let i=0;i<p.length-1;i++)o=o[p[i]];
  const last=p[p.length-1],old=o[last];o[last]=v;
  if(p.length===3&&last==="name"&&old&&v!==old) S.tx.forEach(t=>{if(t.cat===old)t.cat=v});
  if(p[0]==="groups"&&old&&v!==old) S.expenses.forEach(x=>{if(x.group===old)x.group=v});}
view.addEventListener("change",e=>{const el=e.target,k=el.dataset.k;if(!k)return;
  let v=el.value;if(el.type==="number")v=v===""?null:Number(v);if(k==="start"||k==="year")v=Number(v)||(k==="year"?S.year:1);
  setK(k,v);save();render()});
view.addEventListener("input",e=>{if(e.target.id==="tq"){filt=e.target.value;const p=e.target.selectionStart;render();const q=document.getElementById("tq");q.focus();q.setSelectionRange(p,p)}});
view.addEventListener("submit",e=>{if(e.target.id!=="txf")return;e.preventDefault();
  const g=id=>document.getElementById(id).value;
  S.tx.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:g("td"),desc:g("tdesc").trim(),cat:g("tcat"),amount:Math.abs(Number(g("tamt"))),...(!document.getElementById("tdebtW").hidden&&g("tdebt")?{debt:g("tdebt")}:{})});
  const keep=g("tcat"),keepD=g("td");save();
  const d=new Date(keepD+"T00:00");if(d.getFullYear()===S.year)M=d.getMonth()+1;render();
  document.getElementById("tcat").value=keep;document.getElementById("td").value=keepD;document.getElementById("tdesc").focus()});
view.addEventListener("click",e=>{const b=e.target.closest("button,[data-add]");if(!b)return;
  if(b.dataset.imp){const a=b.dataset.imp;
    if(a==="all"||a==="none")IMP.rows.forEach(r=>r.on=a==="all");
    else if(a==="cancel")IMP=null;
    else if(a==="add"){const add=IMP.rows.filter(r=>r.on&&r.cat&&r.date&&num(r.amount)>0);
      add.forEach((r,i)=>{S.tx.push({id:Date.now().toString(36)+i+Math.random().toString(36).slice(2,5),date:r.date,desc:maskNums(r.desc),cat:r.cat,amount:Math.abs(num(r.amount)),...(isDebtCat(r.cat)&&matchDebt(r.desc)?{debt:matchDebt(r.desc)}:{})});const k=keyOf(r.desc);if(k)S.rules[k]=r.cat});
      const ms={};add.forEach(r=>{const y=+r.date.slice(0,4),mo=+r.date.slice(5,7);const m=y===S.year?mo:(y===S.year-1&&mo===12)?0:null;if(m!=null)ms[m]=(ms[m]||0)+1});
      const top=Object.keys(ms).sort((x,y)=>ms[y]-ms[x])[0];if(top!=null)M=+top;
      impMsg=`Added ${add.length} transactions.`;IMP=null;save()}
    render();return}
  if(b.dataset.del){S.tx=S.tx.filter(t=>t.id!==b.dataset.del);save();render()}
  else if(b.dataset.add){const a=b.dataset.add;S[a].push(a==="groups"?"New group":a==="income"?{name:"",amount:null}:a==="expenses"?{name:"",group:"",budget:null}:a==="savings"?{name:"",balance:null,contrib:null,ret:null}:{name:"",balance:null,apr:null,min:null,extra:null,payoff:""});save();render()}
  else if(b.dataset.rm){const[a,i]=b.dataset.rm.split(".");S[a].splice(+i,1);save();render()}
  else if(b.id==="bk"||b.id==="csv"){const isC=b.id==="csv";
    const data=isC?"Date,Description,Category,Type,Amount\n"+S.tx.map(t=>[t.date,t.desc,t.cat,typeOf(t.cat),t.amount].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n"):JSON.stringify(S,null,1);
    const url=URL.createObjectURL(new Blob([data],{type:isC?"text/csv":"application/json"}));const a=document.createElement("a");
    a.href=url;a.download=isC?`transactions-${S.year}.csv`:`budget-backup-${S.year}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    document.getElementById("dmsg").textContent="Download started. If nothing happened, use “Copy backup text” instead."}
  else if(b.id==="cp"){navigator.clipboard.writeText(JSON.stringify(S)).then(()=>document.getElementById("dmsg").textContent="Copied! Paste it into a note to keep it safe.",()=>document.getElementById("dmsg").textContent="Couldn't copy here — try the Back up button.")}
  else if(b.id==="reset"){ask("Clear everything?","This deletes all transactions and setup numbers and starts a fresh blank template. Back up first if you might want them.",()=>{snapshot("Before clearing everything");const seen=S._cloudSeen;S=DEFAULT();if(USER)S._owner=USER.id;S._cloudSeen=seen;save();render()})}});
view.addEventListener("change",e=>{const el=e.target;
  if(el.id==="imp"&&el.files[0]){const f=[...el.files];el.value="";readStatement(f);return}
  if(el.dataset.ik&&IMP){const[i,f]=el.dataset.ik.split(".");const r=IMP.rows[+i];
    r[f]=f==="on"?el.checked:f==="amount"?num(el.value):el.value;
    if(f==="cat"&&el.value){const k=keyOf(r.desc);IMP.rows.forEach(o=>{if(o!==r&&!o.cat&&k&&keyOf(o.desc)===k)o.cat=el.value})}
    render()}});
view.addEventListener("change",e=>{if(e.target.id!=="rs")return;const f=e.target.files[0];if(!f)return;
  f.text().then(t=>{const d=JSON.parse(t);if(!d||!Array.isArray(d.tx)||!Array.isArray(d.expenses))throw 0;
    ask("Restore this backup?","It replaces everything currently in this budget.",()=>{const o=S._owner;snapshot("Before restoring a backup file");const seen=S._cloudSeen;S=ensureIds(Object.assign(DEFAULT(),d));S._owner=o;S._cloudSeen=seen;save();render()})})
  .catch(()=>{document.getElementById("dmsg").textContent="That file isn't a budget backup."})});
// ---------- debts: view/edit mode + payments linked from transactions
let DEBT_EDIT=null,DRAFT=null;
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const isoToday=()=>{const t=new Date();return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`};
function ensureIds(o){(o.debts||[]).forEach(d=>{if(!d.id)d.id=newId()});return o}
ensureIds(S);
const debtPays=d=>S.tx.filter(t=>t.debt===d.id&&(!d.asOf||t.date>d.asOf));
const debtPaid=d=>sum(debtPays(d).map(t=>t.amount));
const debtNow=d=>Math.max(0,num(d.balance)-debtPaid(d));
const debtName=id=>(S.debts.find(d=>d.id===id)||{}).name||"";
const matchDebt=desc=>{const s=String(desc).toLowerCase();const d=S.debts.find(d=>d.name&&d.name.trim().length>2&&s.includes(d.name.trim().toLowerCase()));return d?d.id:""};
const isDebtCat=c=>groupOf(c)==="Debt";
function payoff(d){const B=debtNow(d),P=num(d.min)+num(d.extra),r=num(d.apr)/100/12;
  if(!B)return"Paid off";if(!P)return"–";if(r&&P<=B*r)return"Never at this payment";
  const n=r?Math.ceil(-Math.log(1-r*B/P)/Math.log(1+r)):Math.ceil(B/P);const t=new Date();t.setMonth(t.getMonth()+n);
  return t.toLocaleDateString("en-US",{month:"short",year:"numeric"})}
const monthsTo=ym=>{const [y,m]=String(ym).split("-").map(Number);const t=new Date();return (y-t.getFullYear())*12+(m-(t.getMonth()+1))};
const ymLabel=ym=>{const [y,m]=String(ym).split("-").map(Number);return new Date(y,m-1,1).toLocaleDateString("en-US",{month:"short",year:"numeric"})};
function paceMonths(d){const B=debtNow(d),P=num(d.min),r=num(d.apr)/100/12;
  if(!B)return 0;if(!P||(r&&P<=B*r))return Infinity;return r?Math.ceil(-Math.log(1-r*B/P)/Math.log(1+r)):Math.ceil(B/P)}
const monthsSince=iso=>{if(!iso)return 0;const [y,m,dd]=iso.split("-").map(Number),t=new Date();return Math.max(0,(t.getFullYear()-y)*12+(t.getMonth()+1-m)-(t.getDate()<dd?1:0))};
function debtStatus(d){const n=paceMonths(d);if(n===Infinity)return["Off track","neg"];
  const due=num(d.min)*monthsSince(d.asOf),paid=debtPaid(d);
  if(due&&paid<due-0.5)return["Behind","neg"];if(paid>due+0.5&&paid>0)return["Ahead","pos"];return["On track","pos"]}
function payoffCell(d){if(!debtNow(d))return`<b class="pos">Paid off</b>`;
  const n=paceMonths(d),date=n===Infinity?"Never":(()=>{const t=new Date();t.setMonth(t.getMonth()+n);return t.toLocaleDateString("en-US",{month:"short",year:"numeric"})})();
  const [label,c]=debtStatus(d);
  return `<span class="pay"><b>${esc(date)}</b><span class="tag" style="--c:var(--${c})">${label}</span></span>`}
const debtOpts=sel=>`<option value="">Not linked to a debt</option>`+S.debts.filter(d=>d.name).map(d=>`<option value="${esc(d.id)}" ${d.id===sel?"selected":""}>${esc(d.name)}</option>`).join("");

V.debt=()=>{
  const d=S.debts,owed=sum(d.map(debtNow)),paid=sum(d.map(debtPaid)),start=sum(d.map(x=>x.balance)),ti=sum(d.map(x=>debtNow(x)*num(x.apr)/100/12));
  const fmtD=s=>s?new Date(s+"T00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"start";
  const edit=x=>{const v=DRAFT,f=(k,type="number",extra="")=>`<input data-dk="${k}" type="${type}" ${type==="number"?'step="0.01" inputmode="decimal"':""} value="${esc(v[k]??"")}" ${extra}>`;
    return `<tr class="dedit"><td colspan="9"><div class="dform">
    <label>Debt name ${f("name","text",'placeholder="e.g. Amex card" required')}</label>
    <label>Balance ${f("balance")}</label><label>Balance as of ${f("asOf","date")}</label>
    <label>APR % ${f("apr")}</label><label>Minimum payment ${f("min")}</label></div>
    <p class="hint" style="margin:10px 0">Use the balance from your latest statement. Payments you log <b>after</b> the “as of” date come off it automatically.</p>
    <div class="row" style="margin:0"><span>${x?`<button class="btn ghost small" data-ddel="${esc(x.id)}" style="color:var(--neg)">Delete debt</button>`:""}</span>
    <span class="row" style="margin:0"><button class="btn ghost small" data-dcancel="1">Cancel</button><button class="btn small" data-dsave="1">Save</button></span></div></td></tr>`};
  const view=x=>{const now=debtNow(x),pays=debtPays(x),p=num(x.balance)?Math.min(1,debtPaid(x)/num(x.balance)):0;
    return `<tr><td><b>${esc(x.name||"Unnamed debt")}</b><div class="bar" style="margin-top:6px;max-width:160px">${`<i style="width:${p*100}%;background:var(--pos)"></i>`}</div></td>
    <td class="n">${$2(x.balance)}<div class="hint" style="margin:0;font-size:12px">as of ${esc(fmtD(x.asOf))}</div></td>
    <td class="n">${$2(debtPaid(x))}<div class="hint" style="margin:0;font-size:12px">${pays.length} payment${pays.length===1?"":"s"}</div></td>
    <td class="n"><b>${$2(now)}</b></td><td class="n ${num(x.apr)>7?"neg":""}">${x.apr==null||x.apr===""?"–":esc(num(x.apr).toFixed(2))+"%"}</td>
    <td class="n">${$2(x.min)}</td><td class="n">${$2(now*num(x.apr)/100/12)}</td>
    <td>${payoffCell(x)}</td><td><button class="btn ghost small" data-dedit="${esc(x.id)}" ${DEBT_EDIT?"disabled":""}>Edit</button></td></tr>`};
  const rows=d.map(x=>DEBT_EDIT===x.id?edit(x):view(x)).join("")+(DEBT_EDIT==="new"?edit(null):"");
  return `<div class="tiles"><div class="tile" style="--c:var(--neg)"><small>Owed now</small><b>${esc($(owed))}</b><small>started at ${esc($(start))}</small></div>
  <div class="tile" style="--c:var(--pos)"><small>Paid off so far</small><b>${esc($(paid))}</b><small>from linked payments</small></div>
  <div class="tile" style="--c:var(--warn)"><small>Interest this month</small><b>${esc($(ti))}</b><small>estimated</small></div></div>
  <div class="card"><div class="row"><h2>Debt tracker</h2><button class="btn small" data-add="debts" ${DEBT_EDIT?"disabled":""}>+ Add debt</button></div>
  <p class="hint">Link a payment to a debt on the Transactions tab and its balance goes down on its own. Interest = balance now × APR ÷ 12. The payoff date is worked out from the balance now and the minimum payment, so it moves earlier on its own when you log extra payments. <b>Ahead</b> = you've paid more than the minimums due since the balance date; <b>Behind</b> = less; <b>Off track</b> = the minimum doesn't cover the interest.</p>
  ${d.length||DEBT_EDIT?`<div class="scroll"><table class="stack stack-lg" style="min-width:900px"><thead><tr><th>Debt</th><th class="n">Starting balance</th><th class="n">Paid since</th><th class="n">Balance now</th><th class="n">APR</th><th class="n">Minimum payment</th><th class="n">Interest / mo</th><th>Payoff date</th><th></th></tr></thead><tbody>${rows}
  ${d.length?`<tr class="tot"><td>Total</td><td class="n">${$2(start)}</td><td class="n">${$2(paid)}</td><td class="n">${$2(owed)}</td><td></td><td class="n">${$2(sum(d.map(x=>x.min)))}</td><td class="n">${$2(ti)}</td><td></td><td></td></tr>`:""}</tbody></table></div>`
  :`<p class="empty">No debts added. Lucky you, or tap “Add debt”.</p>`}</div>
  <div class="grid2">${pie("Who I owe now",d.map(x=>({label:x.name||"Unnamed",value:debtNow(x)})))}
  <div class="card"><h3>Which debt first?</h3><table><tbody>
  <tr><td><span class="tag" style="--c:var(--neg)">APR above 7%</span></td><td>Pay these down first, after essentials and any employer retirement match.</td></tr>
  <tr><td><span class="tag" style="--c:var(--warn)">APR 4%–7%</span></td><td>Split extra money between paying debt and investing; keep emergency cash first.</td></tr>
  <tr><td><span class="tag" style="--c:var(--pos)">APR below 4%</span></td><td>Investing can make more sense, but keep every payment and plan for cash-flow hiccups.</td></tr></tbody></table></div></div>`};

view.addEventListener("input",e=>{const k=e.target.dataset.dk;if(!k||!DRAFT)return;const v=e.target.value;DRAFT[k]=e.target.type==="number"?(v===""?null:Number(v)):v});
view.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.add==="debts"){e.stopImmediatePropagation();DEBT_EDIT="new";DRAFT={id:newId(),name:"",balance:null,asOf:isoToday(),apr:null,min:null,extra:null,payoff:""};render();setTimeout(()=>{const n=view.querySelector('[data-dk="name"]');n&&n.focus()});return}
  if(b.dataset.dedit){DEBT_EDIT=b.dataset.dedit;DRAFT={...S.debts.find(d=>d.id===DEBT_EDIT)};render();return}
  if(b.dataset.dcancel){DEBT_EDIT=null;DRAFT=null;render();return}
  if(b.dataset.dsave){if(!String(DRAFT.name||"").trim()){const n=view.querySelector('[data-dk="name"]');n.style.borderColor="var(--neg)";n.focus();return}
    DRAFT.name=DRAFT.name.trim();const i=S.debts.findIndex(d=>d.id===DRAFT.id);i>=0?S.debts[i]=DRAFT:S.debts.push(DRAFT);DEBT_EDIT=null;DRAFT=null;save();render();return}
  if(b.dataset.ddel){const id=b.dataset.ddel;ask("Delete this debt?","Payments linked to it stay in your transactions but won't be linked anymore.",()=>{S.debts=S.debts.filter(d=>d.id!==id);S.tx.forEach(t=>{if(t.debt===id)delete t.debt});DEBT_EDIT=null;DRAFT=null;save();render()},"Delete");return}},true);
view.addEventListener("change",e=>{const el=e.target;
  if(el.dataset.tdebt){const t=S.tx.find(t=>t.id===el.dataset.tdebt);if(t){el.value?t.debt=el.value:delete t.debt;save();render()}return}
  if(el.id==="tcat")syncDebtField()});
view.addEventListener("input",e=>{if(e.target.id==="tdesc")syncDebtField(true)});
function syncDebtField(fromDesc){const w=document.getElementById("tdebtW");if(!w)return;const show=isDebtCat(document.getElementById("tcat").value)&&S.debts.some(d=>d.name);
  w.hidden=!show;const s=document.getElementById("tdebt");if(show&&(!s.value||fromDesc)){const m=matchDebt(document.getElementById("tdesc").value);if(m)s.value=m}}

let SE=null,SD=null; // section being edited + its draft copy
const SET_SECS={income:"Income (monthly, take-home)",expenses:"Expense categories",savings:"Savings & investment accounts",groups:"Spending groups (pie slices)"};
function setupHead(sec,title){const on=SE===sec;
  return `<div class="row"><h3>${esc(title)}</h3><span class="row" style="margin:0">${on?`<button class="btn ghost small" data-scancel="1">Cancel</button><button class="btn small" data-ssave="1">Save</button>`:`<button class="btn ghost small" data-sedit="${sec}" ${SE?"disabled":""}>Edit</button>`}</span></div>`}
V.setup=()=>{
  const di=(k,v,type="text",ph="")=>`<input data-sd="${k}" type="${type}" ${type==="number"?'step="0.01" inputmode="decimal"':""} value="${esc(v??"")}" placeholder="${esc(ph)}">`;
  const rm=i=>`<td style="width:44px"><button class="x" data-srm="${i}" aria-label="Remove">×</button></td>`;
  const addBtn=`<button class="btn ghost small" data-sadd="1" style="margin-top:10px">+ Add row</button>`;
  const editing=sec=>SE===sec?`<p class="hint">Make your changes, then press <b>Save</b>. Renaming a category also renames it on past transactions.</p>`:"";
  // general
  const gen=SE==="general"?`<div class="grid2"><label>Budget year ${di("year",SD.year,"number")}</label><label>Start tracking in <select data-sd="start">${MONTHS.map((m,i)=>`<option value="${i+1}" ${i+1===+SD.start?"selected":""}>${m}</option>`).join("")}</select></label></div>`
    :`<table><tbody><tr><td>Budget year</td><td class="n"><b>${esc(S.year)}</b></td></tr><tr><td>Start tracking in</td><td class="n"><b>${MONTHS[S.start-1]}</b></td></tr></tbody></table>`;
  // income
  const inc=SE==="income"?`<table class="edit sgrid"><thead><tr><th>Source</th><th class="n">Monthly amount</th><th></th></tr></thead><tbody>${SD.map((x,i)=>`<tr><td>${di(i+".name",x.name)}</td><td>${di(i+".amount",x.amount,"number","0.00")}</td>${rm(i)}</tr>`).join("")}</tbody></table>${addBtn}`
    :`<table class="stack"><thead><tr><th>Source</th><th class="n">Monthly amount</th></tr></thead><tbody>${named(S.income).map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${$2(x.amount)}</td></tr>`).join("")||`<tr><td colspan="2" class="empty">No income yet. Press Edit to add it.</td></tr>`}<tr class="tot"><td>Total</td><td class="n">${$2(planInc())}</td></tr></tbody></table>`;
  // expenses
  const gsel=(i,v)=>`<select data-sd="${i}.group"><option value=""></option>${S.groups.map(g=>`<option ${g===v?"selected":""}>${esc(g)}</option>`).join("")}</select>`;
  const exp=SE==="expenses"?`<div class="scroll"><table class="edit sgrid" style="min-width:520px"><thead><tr><th>Category</th><th>Group</th><th class="n">Monthly budget</th><th></th></tr></thead><tbody>${SD.map((x,i)=>`<tr><td>${di(i+".name",x.name)}</td><td>${gsel(i,x.group)}</td><td>${di(i+".budget",x.budget,"number","0.00")}</td>${rm(i)}</tr>`).join("")}</tbody></table></div>${addBtn}`
    :`<table class="stack"><thead><tr><th>Category</th><th>Group</th><th class="n">Monthly budget</th></tr></thead><tbody>${named(S.expenses).map(x=>`<tr><td>${esc(x.name)}</td><td><span class="hint" style="margin:0">${esc(x.group||"–")}</span></td><td class="n">${$2(x.budget)}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td></td><td class="n">${$2(planExp())}</td></tr></tbody></table>`;
  // savings
  const sav=SE==="savings"?`<div class="scroll"><table class="edit sgrid" style="min-width:600px"><thead><tr><th>Account</th><th class="n">Balance at start</th><th class="n">Monthly deposit</th><th class="n">Yearly return %</th><th></th></tr></thead><tbody>${SD.map((x,i)=>`<tr><td>${di(i+".name",x.name)}</td><td>${di(i+".balance",x.balance,"number","0.00")}</td><td>${di(i+".contrib",x.contrib,"number","0.00")}</td><td>${di(i+".ret",x.ret,"number","optional")}</td>${rm(i)}</tr>`).join("")}</tbody></table></div>${addBtn}`
    :`<table class="stack"><thead><tr><th>Account</th><th class="n">Balance at start</th><th class="n">Monthly deposit</th><th class="n">Yearly return</th></tr></thead><tbody>${named(S.savings).map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${$2(x.balance)}</td><td class="n">${$2(x.contrib)}</td><td class="n">${x.ret==null||x.ret===""?"–":esc(num(x.ret))+"%"}</td></tr>`).join("")||`<tr><td colspan="4" class="empty">No accounts yet. Press Edit to add one.</td></tr>`}<tr class="tot"><td>Total</td><td class="n">${$2(sum(S.savings.map(x=>x.balance)))}</td><td class="n">${$2(planSav())}</td><td></td></tr></tbody></table>`;
  // groups
  const dot=i=>`<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${PAL[i%PAL.length]};margin-right:10px"></i>`;
  const grp=SE==="groups"?`<table class="edit"><tbody>${SD.map((g,i)=>`<tr><td style="width:24px">${dot(i)}</td><td>${di(i+".v",g.v)}</td>${rm(i)}</tr>`).join("")}</tbody></table>${addBtn}`
    :`<div class="chips">${S.groups.map((g,i)=>`<span>${dot(i)}${esc(g)}</span>`).join("")}</div>`;
  const card=(sec,title,body,extra="")=>`<div class="card${SE===sec?" editing":""}">${setupHead(sec,title)}${editing(sec)}${extra}${body}</div>`;
  return `<div class="card${SE==="general"?" editing":""}">${setupHead("general","Budget setup")}<p class="hint">Fill this in once and everything else updates from here.</p>${gen}</div>
  ${card("income",SET_SECS.income,inc)}${card("expenses",SET_SECS.expenses,exp)}${card("savings",SET_SECS.savings,sav)}${card("groups",SET_SECS.groups,grp)}
  ${dataCard()}`};

function startEdit(sec){SE=sec;
  SD=sec==="general"?{year:S.year,start:S.start}:sec==="groups"?S.groups.map((v,i)=>({v,k:i})):S[sec].map((x,i)=>({...x,__k:i}))}
let NOTE="";
async function switchYear(ny,start){
  clearTimeout(pushT);pushT=null;if(USER&&SYNC==="saving")await push();
  snapshot(`Your ${S.year} budget, before switching to ${ny}`);
  try{localStorage.setItem(KEY+"-y"+S.year,JSON.stringify(S))}catch(e){}
  let next=null;
  try{if(USER){const r=await pull(ny);if(r){next=fromCloud(r.data);next._cloudSeen=num(r.data._updated)}}
    else{const l=JSON.parse(localStorage.getItem(KEY+"-y"+ny)||"null");if(l)next=fromCloud(l)}}catch(e){NOTE="Couldn't reach your account to switch years. Nothing was changed.";SE=null;SD=null;render();return}
  const o=S;SE=null;SD=null;
  if(next){S=next;S._owner=o._owner;NOTE=`Switched to your ${ny} budget. Your ${o.year} budget is still saved; change the year back to return to it.`;saveLocal()}
  else{S=ensureIds({...DEFAULT(),groups:o.groups,income:o.income,expenses:o.expenses,savings:o.savings,debts:o.debts,rules:o.rules,year:ny,start,tx:[],_owner:o._owner,_cloudSeen:0});
    NOTE=`Started a new ${ny} budget with the same categories and accounts (no transactions yet). Your ${o.year} budget is still saved; change the year back to return to it.`;save()}
  M=(new Date().getFullYear()===ny)?new Date().getMonth()+1:S.start;render()}
function commitEdit(){
  if(SE==="general"){const ny=Number(SD.year)||S.year,st=Math.min(12,Math.max(1,Number(SD.start)||1));
    if(ny!==S.year){switchYear(ny,st);return}S.start=st}
  else if(SE==="groups"){const rows=SD.map(r=>({...r,v:String(r.v||"").trim()})).filter(r=>r.v);
    rows.forEach(r=>{const old=S.groups[r.k];if(r.k!=null&&old&&old!==r.v)S.expenses.forEach(x=>{if(x.group===old)x.group=r.v})});
    S.groups=rows.map(r=>r.v)}
  else{const rows=SD.map(r=>({...r,name:String(r.name||"").trim()})).filter(r=>r.name||Object.keys(r).some(k=>!["name","__k","group"].includes(k)&&r[k]!=null&&r[k]!==""));
    rows.forEach(r=>{const old=r.__k!=null&&S[SE][r.__k]?S[SE][r.__k].name:"";
      if(old&&r.name&&old!==r.name){S.tx.forEach(t=>{if(t.cat===old)t.cat=r.name});for(const k in S.rules)if(S.rules[k]===old)S.rules[k]=r.name}
      delete r.__k});
    S[SE]=rows}
  SE=null;SD=null;save();render()}
view.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.snap!=null){const x=snapshots()[+b.dataset.snap];if(!x)return;
    ask("Restore this copy?",`This makes the ${x.year} budget from ${when(x.at)} (${x.n} transactions) your current budget and saves it to your account. Your current budget is kept as a copy first.`,
      ()=>{snapshot("Before restoring an earlier copy");const seen=x.year===S.year?S._cloudSeen:undefined,own=S._owner;S=fromCloud(x.data);S._owner=own;
        if(seen!=null)S._cloudSeen=seen;else delete S._cloudSeen;NOTE=`Restored the copy from ${when(x.at)}.`;save();render();if(USER&&seen==null)resolveConflictIfNeeded()},"Restore");return}
  if(b.id==="impBtn"){openImport();return}
  if(b.dataset.sedit){startEdit(b.dataset.sedit);render();return}
  if(b.dataset.scancel){SE=null;SD=null;render();return}
  if(b.dataset.ssave){commitEdit();return}
  if(b.dataset.sadd&&SD){SD.push(SE==="groups"?{v:""}:SE==="income"?{name:"",amount:null}:SE==="expenses"?{name:"",group:"",budget:null}:{name:"",balance:null,contrib:null,ret:null});render();
    const ins=view.querySelectorAll('.editing tr:last-child input');ins[0]&&ins[0].focus();return}
  if(b.dataset.srm!=null&&SD){SD.splice(+b.dataset.srm,1);render();return}});
const setDraft=el=>{const k=el.dataset.sd;if(!k||!SD)return;let v=el.value;if(el.type==="number")v=v===""?null:Number(v);
  if(SE==="general"){SD[k]=v;return}const [i,f]=k.split(".");SD[+i][f]=v};
view.addEventListener("input",e=>setDraft(e.target));
view.addEventListener("change",e=>setDraft(e.target));
addEventListener("beforeunload",e=>{if(SE||DEBT_EDIT){e.preventDefault();e.returnValue=""}});

// ---------- cloud sync (Supabase): sign-in + one saved budget per person per year
const SUPA_URL="https://etstlrbcsodcvsfshafr.supabase.co";
const SUPA_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV0c3RscmJjc29kY3ZzZnNoYWZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDA2OTYsImV4cCI6MjExMTk3NjY5Nn0.kjel97tmHIe0TmfX80BajUK0hhslxdwxlPX4K7FNrzQ"; // public anon key: safe in the browser, data is protected by row-level security
const SUPA_LIB="/vendor/supabase.js"; // served from this site (copied from npm @supabase/supabase-js 2.45.4 at build time)
const MODE_KEY=KEY+"-mode";
let supa=null,USER=null,GATE="boot",SYNC="",pushT=null,pushing=false,again=false,loginMsg="",sentTo="";
const getMode=()=>{try{return localStorage.getItem(MODE_KEY)}catch(e){return null}};
const setMode=v=>{try{v?localStorage.setItem(MODE_KEY,v):localStorage.removeItem(MODE_KEY)}catch(e){}};
const hasContent=d=>d.tx.length||d.debts.length||d.income.some(x=>num(x.amount))||d.expenses.some(x=>num(x.budget))||d.savings.some(x=>num(x.balance)||num(x.contrib));
const fromCloud=d=>{const o=Object.assign(DEFAULT(),d);o.rules=o.rules||{};return ensureIds(o)};

function showSync(){
  const el=document.getElementById("sync"),ac=document.getElementById("acct"),foot=document.getElementById("foot");
  const label={saving:"Saving…",saved:"Saved",offline:"Offline: saved on this device",error:"Not synced",conflict:"Needs your choice",local:"Device only"}[SYNC]||"";
  el.hidden=GATE!=="app"||!label;el.textContent=label;el.className="chip"+(/offline|error|local|conflict/.test(SYNC)?" warn":SYNC==="saved"?" ok":"");
  ac.hidden=GATE!=="app";ac.textContent=USER?"Sign out":"Sign in";
  foot.innerHTML=USER?"Your budget saves to your account and syncs across your devices. Use <b>Setup → Back up</b> for an extra copy any time."
    :"This budget is saved in this browser only. Sign in to keep it safe and use it on your other devices."}

function loadLib(){return new Promise((ok,no)=>{if(window.supabase)return ok();const sc=document.createElement("script");
  sc.src=SUPA_LIB;sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)})}

const SNAP_KEY=KEY+"-snapshots";
const snapshots=()=>{try{return JSON.parse(localStorage.getItem(SNAP_KEY)||"[]")}catch(e){return[]}};
function snapshot(reason,data=S){try{if(!data||!hasContent(data))return;const l=snapshots(),d=JSON.parse(JSON.stringify(data));
  if(l[0]&&JSON.stringify(l[0].data)===JSON.stringify(d))return;
  l.unshift({at:Date.now(),reason,year:d.year,n:d.tx.length,data:d});localStorage.setItem(SNAP_KEY,JSON.stringify(l.slice(0,8)))}catch(e){}}
const when=ms=>ms?new Date(ms).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"an unknown time";
const sameBudget=(a,b)=>{const c=o=>JSON.stringify({...o,_owner:0,_updated:0,_cloudSeen:0});return c(a)===c(b)};
let conflictOpen=false;
async function resolveConflict(cloud){
  if(conflictOpen)return;conflictOpen=true;
  if(!cloud){try{const r=await pull(S.year);if(!r){conflictOpen=false;return push(true)}cloud=fromCloud(r.data)}catch(e){conflictOpen=false;return}}
  SYNC="conflict";showSync();
  ask("Two different versions of your budget",
    `Your ${cloud.year} budget was changed on another device (last saved ${when(cloud._updated)}), and this device has changes that aren't in your account yet (last edited ${when(S._updated)}).\n\nWhich version do you want to keep? The other one is saved as a copy on this device, so you can restore it later from Setup → Your data.`,
    ()=>{conflictOpen=false;snapshot("This device's version, before loading the other device's");S=cloud;S._owner=USER.id;S._cloudSeen=num(cloud._updated);saveLocal();SYNC="saved";render()},
    "Use the other device's version","Keep this device's version",
    ()=>{conflictOpen=false;snapshot("The other device's version, before keeping this one",cloud);S._cloudSeen=num(cloud._updated);push(true)})}
async function resolveConflictIfNeeded(){try{const r=await pull(S.year);if(r)S._cloudSeen=num(r.data._updated);push(true)}catch(e){}}
function queuePush(){if(!USER)return;SYNC="saving";showSync();clearTimeout(pushT);pushT=setTimeout(push,900)}
async function push(force){
  if(!USER||conflictOpen)return;if(pushing){again=true;return}pushing=true;pushT=null;
  const snap=JSON.parse(JSON.stringify(S));
  if(!force){ // never overwrite a version saved by another device since this one last synced
    const {data:r,error:e0}=await supa.from("budgets").select("u:data->_updated").eq("year",snap.year).maybeSingle();
    if(e0){pushing=false;SYNC=navigator.onLine===false?"offline":"error";showSync();return}
    if(r&&num(r.u)&&num(r.u)!==num(S._cloudSeen)){pushing=false;again=false;resolveConflict();return}}
  snap._cloudSeen=snap._updated;
  const {error}=await supa.from("budgets").upsert({user_id:USER.id,year:snap.year,data:snap},{onConflict:"user_id,year"});
  if(!error&&S.year===snap.year){S._cloudSeen=snap._updated;saveLocal()}
  pushing=false;SYNC=error?(navigator.onLine===false?"offline":"error"):"saved";if(error)console.error(error);showSync();
  if(again){again=false;push()}}
async function pull(year){
  const {data,error}=await supa.from("budgets").select("data,updated_at").eq("year",year).maybeSingle();
  if(error)throw error;return data}

let signingIn=null;
function onSignedIn(user){
  if(USER&&USER.id===user.id&&(GATE==="app"||signingIn))return signingIn;
  signingIn=doSignIn(user).finally(()=>{signingIn=null});return signingIn}
async function doSignIn(user){
  USER=user;setMode("cloud");GATE="boot";render();
  try{
    const mine=!S._owner||S._owner===user.id;
    if(!mine){S=DEFAULT()}                                   // someone else's budget was cached on this device
    const remote=await pull(S.year);
    const finish=()=>{S._owner=user.id;saveLocal();GATE="app";SYNC="saved";render()};
    if(!remote){S._owner=user.id;finish();await push(true);return}   // first sign-in: upload what's on this device
    const cloud=fromCloud(remote.data),seen=num(cloud._updated);
    const dirty=hasContent(S)&&!sameBudget(S,cloud)&&num(S._updated)>num(S._cloudSeen); // edits here the account doesn't have
    const moved=seen!==num(S._cloudSeen);                                               // account changed since this device last synced
    if(!dirty){if(hasContent(S)&&!sameBudget(S,cloud))snapshot("Before loading your account's copy");S=cloud;S._cloudSeen=seen;finish();return}
    if(!moved){finish();push();return}                                                  // safe: account unchanged, send this device's edits
    S._owner=user.id;saveLocal();GATE="app";render();resolveConflict(cloud);
  }catch(e){console.error(e);GATE="app";SYNC="error";render()}}

function signedOut(){USER=null;if(getMode()!=="local"){GATE="login"}SYNC=getMode()==="local"?"local":"";render()}

async function bootCloud(){
  const h=location.hash+"&"+location.search;if(/error_description=/.test(h)){loginMsg=decodeURIComponent((h.match(/error_description=([^&]*)/)||[])[1]||"").replace(/\+/g," ")+". Please request a new link.";history.replaceState(null,"",location.pathname)}
  try{await loadLib();
    supa=window.supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{flowType:"implicit",persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    supa.auth.onAuthStateChange((ev,session)=>{setTimeout(()=>{if(session&&session.user)onSignedIn(session.user);else if(ev==="SIGNED_OUT")signedOut()},0)});
    const {data:{session}}=await supa.auth.getSession();
    if(/access_token=/.test(location.hash))history.replaceState(null,"",location.pathname+"#dashboard");
    if(session&&session.user)onSignedIn(session.user);else signedOut();
  }catch(e){console.error(e);supa=null;GATE="app";SYNC="local";
    loginMsg="Couldn't reach the sign-in service, so this budget is only being saved on this device for now.";render()}}

V.login=()=>`<div class="login"><div class="card">
  <h2>Cayo Budgets</h2><p class="hint">Sign in with Google or your email. Your budget saves to your account and syncs across your phone and computer.</p>
  ${loginMsg?`<p class="status" style="color:var(--red)">${esc(loginMsg)}</p>`:""}
  ${sentTo?`<div class="status">Check <b>${esc(sentTo)}</b> for your sign-in link and open it on this device. It can take a minute; check spam too.</div>
    <form id="codef"><label for="code" class="hint" style="margin:0">Got a 6-digit code instead? Enter it here:</label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"><button class="btn">Verify code</button></form>
    <button class="linkbtn" id="resend">Use a different email</button>`
  :`<button class="btn ghost gbtn" id="google" type="button"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
  <div class="or"><span>or use your email</span></div>
  <form id="loginf"><label for="em" class="hint" style="margin:0">Email</label><input id="em" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn">Email me a sign-in link</button></form>`}
  <p class="hint" style="margin:18px 0 0">Just trying it out? <button class="linkbtn" id="nolog">Use without an account</button> (saved on this device only).</p></div></div>`;

view.addEventListener("submit",async e=>{
  if(e.target.id==="loginf"){e.preventDefault();const em=document.getElementById("em").value.trim(),b=e.target.querySelector("button");
    if(!supa){loginMsg="The sign-in service isn't reachable right now. Try again in a moment.";render();return}
    b.disabled=true;b.textContent="Sending…";
    const {error}=await supa.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname}});
    if(error){loginMsg=/rate limit|too many/i.test(error.message)?"Too many sign-in emails were sent recently. The free email service only sends a few per hour, so please try again in a little while.":/seconds/i.test(error.message)?"Please wait a minute before asking for another link.":error.message;sentTo=""}else{loginMsg="";sentTo=em}render()}
  if(e.target.id==="codef"){e.preventDefault();const code=document.getElementById("code").value.replace(/\s/g,"");if(!code)return;
    const {error}=await supa.auth.verifyOtp({email:sentTo,token:code,type:"email"});
    if(error){loginMsg="That code didn't work. Check it, or use the link in the email.";render()}}});
document.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;
  if(t.id==="google"){if(!supa){loginMsg="The sign-in service isn't reachable right now. Try again in a moment.";render();return}
    t.disabled=true;fetch(SUPA_URL+"/auth/v1/settings",{headers:{apikey:SUPA_KEY}}).then(r=>r.json()).catch(()=>({})).then(async cfg=>{
      if(cfg.external&&cfg.external.google===false){loginMsg="Google sign-in isn't switched on yet. Use your email for now.";render();return}
      const {error}=await supa.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});
      if(error){loginMsg=error.message;render()}});return}
  if(t.id==="nolog"){setMode("local");GATE="app";SYNC="local";loginMsg="";render()}
  else if(t.id==="resend"){sentTo="";loginMsg="";render()}
  else if(t.id==="gosign"||(t.id==="acct"&&!USER)){if(!supa){loginMsg="The sign-in service isn't reachable right now. Your budget is still saved on this device.";}setMode(null);GATE="login";render()}
  else if(t.id==="acct"&&USER){ask("Sign out?","Your budget stays safe in your account. It will be removed from this device until you sign in again.",async()=>{
    clearTimeout(pushT);if(SYNC==="saving")await push();await supa.auth.signOut();try{localStorage.removeItem(KEY);localStorage.removeItem(SNAP_KEY);Object.keys(localStorage).filter(k=>k.startsWith(KEY+"-y")).forEach(k=>localStorage.removeItem(k))}catch(e){}S=DEFAULT();USER=null;setMode(null);GATE="login";SYNC="";sentTo="";render()},"Sign out")}});
addEventListener("online",()=>{if(USER&&/offline|error/.test(SYNC))push()});
document.addEventListener("visibilitychange",async()=>{
  if(document.visibilityState!=="visible"||!USER||pushT||pushing||GATE!=="app")return;
  try{const r=await pull(S.year);if(!r||num(r.data._updated)===num(S._cloudSeen)||view.contains(document.activeElement))return;
    const cloud=fromCloud(r.data);
    if(num(S._updated)>num(S._cloudSeen)&&!sameBudget(S,cloud))return resolveConflict(cloud);
    snapshot("Before loading changes from another device");S=cloud;S._owner=USER.id;S._cloudSeen=num(r.data._updated);saveLocal();render()}catch(e){}});
const themeBtn=document.getElementById("theme");
const curTheme=()=>document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
const paintTheme=()=>{const d=curTheme()==="dark";themeBtn.innerHTML=`<span class="wide-only">${d?"Light mode":"Dark mode"}</span><span class="narrow-only">${d?"Light":"Dark"}</span>`;themeBtn.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode")};
themeBtn.addEventListener("click",()=>{const t=curTheme()==="dark"?"light":"dark";document.documentElement.dataset.theme=t;try{localStorage.setItem("cayo-theme",t)}catch(e){}paintTheme()});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",paintTheme);paintTheme();
GATE=getMode()==="local"?"app":"boot";SYNC=getMode()==="local"?"local":"";
render();bootCloud();
}
