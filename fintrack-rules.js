/* FinTrack VN — QUY TẮC DÙNG CHUNG VỚI MONEYNOTE (bản điện thoại và máy tính cùng nạp tệp này, sau script chính).
 * Hai app đọc/ghi chung một sổ nên tên danh mục, hạn mức danh mục và cách làm sạch số phải giống nhau.
 * Nguồn: moneynote-cats.js và phần "ngân sách theo danh mục" trong moneynote.html. MoneyNote đổi thì sửa theo ở đây.
 */
(function(){
const $=id=>document.getElementById(id);
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();

/* ── 1. Danh mục: thêm nhóm mới, đổi tên cũ sang tên MoneyNote đang dùng ── */
const OUT=[['Con cái','users'],['Nhà cửa','tool'],['Phí ngân hàng','bank'],['Thuế, giấy tờ','file'],['Việc online','mon']],
      IN=[['Kinh doanh online','cart'],['Hoàn tiền','undo']];
[[DOMAIN_CATS.personal.out,OUT],[DOMAIN_CATS.personal.in,IN]].forEach(([arr,L])=>L.forEach(([name,ic])=>{
  CAT_ICONS[name]=I[ic]||I.clip;if(arr.some(x=>x[0]===name))return;
  const k=arr.findIndex(x=>x[0]==='Khác');arr.splice(k<0?arr.length:k,0,[name,CAT_ICONS[name]])}));
const REN=new Map([['Thu nhập online','Tăng ca'],['Chăm sóc cá nhân','Làm đẹp'],['Biếu tặng / Từ thiện','Quà, từ thiện'],['Công việc online','Việc online'],['Thu nhập tăng ca','Tăng ca'],['Lợi nhuận đầu tư','Lãi đầu tư'],['Được tặng / cho','Được tặng'],['Bán đồ / thanh lý','Bán đồ']]);
/* Chỉ đổi trường category (giao dịch, định kỳ…) và khoá của bảng hạn mức — không đụng tên/mô tả người dùng tự gõ */
function renameCats(){
  let n=0;
  ['transactions','recurring'].forEach(k=>(db[k]||[]).forEach(t=>{if(t&&REN.has(t.category)){t.category=REN.get(t.category);n++}}));
  const cb=db.catBudgets;if(cb&&typeof cb==='object')Object.keys(cb).forEach(k=>{if(!REN.has(k))return;const m=REN.get(k);cb[m]=(+cb[m]||0)+(+cb[k]||0);delete cb[k];n++});
  return n}

/* ── 2. Số tiền phải là số: tệp nhập hoặc bản cũ có thể lưu "1.500.000" dạng chữ, cộng vào sẽ thành nối chữ ── */
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const s=String(v==null?'':v).trim();if(/^-?\d+(\.\d{1,2})?$/.test(s))return Math.round(parseFloat(s));
  const n=parseInt(s.replace(/[^\d]/g,''),10);return isFinite(n)?(/^[-−]/.test(s)?-n:n):0};
function cleanNumbers(){
  let n=0;const fix=(o,k)=>{if(o&&(typeof o[k]!=='number'||!isFinite(o[k]))){o[k]=num(o[k]);n++}};
  (db.transactions||[]).forEach(t=>fix(t,'amount'));(db.recurring||[]).forEach(t=>fix(t,'amount'));
  if(db.budgets)Object.keys(db.budgets).forEach(k=>fix(db.budgets,k));
  return n}

let dirty=false;
function applyRules(){
  if(typeof db==='undefined'||!db)return false;let n=0;
  try{n=renameCats()+cleanNumbers()}catch(e){console.warn('rules',e)}
  if(n)dirty=true;
  /* chỉ lưu khi đã nối máy chủ: pushToCloud gộp với bản mới nhất trước khi ghi nên không đẩy dữ liệu cũ lên */
  if(dirty&&window._origSave&&!window._ftFrozen){dirty=false;save()}
  return n>0}
const _ra=window.renderAll;window.renderAll=function(){applyRules();return _ra.apply(this,arguments)};

/* ── 3. Mô tả → danh mục mới. Chỉ những cụm chắc nghĩa; không chắc thì trả về '' ── */
const B=(re,c)=>[new RegExp('(?<![a-z0-9])(?:'+re+')(?![a-z])'),c];
const R={out:[
  B('phi (?:dv |dich vu )?(?:sms|tin nhan)|sms banking|phi thuong nien|phi (?:quan ly|duy tri) (?:tk|tai khoan|the)|phi (?:chuyen doi )?tra gop|phi (?:tre han|cham|phat)|phat cham|lai cham|lai qua han|phi (?:chuyen (?:tien|khoan)|ck|gd|giao dich)|phi rut tien|phi (?:ngoai te|chuyen doi ngoai te?)|phi ngan hang','Phí ngân hàng'),
  B('(?<!bim )bim(?! bim)|ta (?:giay|quan|dan|bim)|mua ta|sua (?:bot|cho (?:be|con))|do choi|(?:quan ao|do|giay|dep) (?:cho )?(?:be|con|tre em|so sinh)|con cung|bibo\\s?mart|kids\\s?plaza','Con cái'),
  B('(?:tien|doi|binh|mua) gas|(?:tien|phi|gom|do) rac|phi ve sinh|(?:phi|tien) (?:quan ly )?chung cu|phi (?:quan ly|dich vu chung cu|dv chung cu)|pql|giup viec|(?:ve sinh|sua|bom ga) may lanh|sua (?:nha|ong nuoc|dien nuoc|mai)|chong dot|chong tham|giat (?:ui|say|la|do)','Nhà cửa'),
  B('khac dau|cong chung|chung thuc|sao y|truoc ba|(?:nop|dong|tien) thue(?! (?:nha|phong|tro|xe|mat bang|van phong|kho|may|do))|thue (?:tncn|dat|mon bai|gtgt)|an phi|le phi','Thuế, giấy tờ'),
  B('quang cao (?:facebook|fb|google|gg|tik\\s?tok|zalo|shopee)|(?:chay|tien) (?:ads?|quang cao)|(?:facebook|facebk|meta|google|tik\\s?tok)(?![a-z]).*(?<![a-z])ads?|facebk|ten mien|hosting|domain|chatgpt|openai|claude|anthropic|canva|capcut|google workspace|(?:tien|phi|mua) phan mem','Việc online')],
 in:[
  B('hoan tien|hoan tra|refund|cash\\s?back','Hoàn tiền'),
  B('ban hang(?: online)?|kinh doanh online|tien hang|tien don hang|doanh thu (?:shopee|tik\\s?tok|online)|affiliate|tiep thi lien ket|adsense|ban (?:ebook|khoa hoc|tai lieu)','Kinh doanh online')]};
window.ftNewCat=function(desc,flow){
  const s=String(desc||'').normalize('NFC').toLowerCase(),n=nz(s).replace(/\s+/g,' ').trim();if(!n)return '';
  const x=(R[flow]||[]).find(y=>y[0].test(n));if(!x)return '';
  if(x[1]==='Thuế, giấy tờ'&&/thuê/.test(s)&&!/thuế/.test(s))return '';
  return x[1]};

/* ── 4. Hạn mức theo danh mục (db.catBudgets, MoneyNote cũng đọc) ── */
const lims=()=>Object.entries(db.catBudgets&&typeof db.catBudgets==='object'?db.catBudgets:{}).map(([c,b])=>[c,+b||0]).filter(x=>x[1]>0);
const outOf=list=>(list||[]).filter(t=>t.group==='personal'&&t.flow==='out'&&!t.debtPay);
const byCat=list=>{const o={};outOf(list).forEach(t=>{const c=t.category||'Khác';o[c]=(o[c]||0)+(+t.amount||0)});return o};
const usage=mTx=>{const bc=byCat(mTx);return lims().map(([c,b])=>({c,b,s:bc[c]||0,p:Math.round((bc[c]||0)/b*100)})).sort((x,y)=>y.p-x.p)};
const _rb=window.renderBudget;window.renderBudget=function(mTx){
  const r=_rb.apply(this,arguments),el=$('budget-list'),L=usage(mTx);
  if(el&&L.length)el.insertAdjacentHTML('beforeend','<div style="font-size:13px;font-weight:700;color:var(--muted);padding:12px 16px 0">Theo danh mục</div>'+L.map(x=>{
    const col=x.p>=100?'var(--red)':x.p>=85?'#e67e22':'var(--green)';
    return '<div class="budget-item"><div class="budget-row"><span class="budget-name">'+escH(x.c)+'</span><span class="budget-pct" style="color:'+col+'">'+x.p+'%'+(x.p>=100?' · Vượt '+fmtK(x.s-x.b):x.p>=85?' · Sắp vượt':'')+'</span></div><div class="bar-bg"><div class="bar-fill" style="width:'+Math.min(100,x.p)+'%;background:'+col+'"></div></div><div class="budget-sub"><span>'+fmtK(x.s)+' đã dùng</span><span>Hạn mức: '+fmtK(x.b)+'</span></div></div>'}).join(''));
  return r};
const _al=window.renderAlerts;window.renderAlerts=function(mTx){
  const r=_al.apply(this,arguments),sec=$('alert-section'),list=$('alert-list'),L=usage(mTx).filter(x=>x.p>=85);
  if(!sec||!list||!L.length)return r;
  if(sec.style.display==='none')list.innerHTML='';sec.style.display='';
  list.insertAdjacentHTML('beforeend',L.map(x=>'<div class="alert-item"><div class="alert-dot" style="background:'+(x.p>=100?'var(--red)':'#e67e22')+'"></div><div><b>'+escH(x.c)+'</b> '+(x.p>=100?'đã vượt hạn mức '+fmtK(x.s-x.b):'đã dùng '+x.p+'% · còn '+fmtK(x.b-x.s))+'</div></div>').join(''));
  try{syncAlertHead()}catch(e){}
  return r};

function limitForm(){
  const box=$('settings-budget');if(!box)return;
  let host=$('ft-catbud');
  if(!host){const btn=box.querySelector('[onclick="saveBudget()"]');if(!btn)return;
    btn.parentElement.insertAdjacentHTML('beforebegin','<div class="sec-head" style="padding-top:14px"><span class="sec-head-title">Hạn mức theo danh mục</span></div><div class="card" id="ft-catbud"></div>');host=$('ft-catbud')}
  const cb=db.catBudgets||{},T=db.transactions||[],m=curMonth(),p1=getPrevMonth(m),p2=getPrevMonth(p1),p3=getPrevMonth(p2);
  const cur=byCat(T.filter(t=>monthOf(t.date)===m)),old=byCat(T.filter(t=>[p1,p2,p3].includes(monthOf(t.date))));
  const names=DOMAIN_CATS.personal.out.map(c=>c[0]);[...Object.keys(cb),...Object.keys(old),...Object.keys(cur)].forEach(c=>{if(!names.includes(c))names.push(c)});
  host.innerHTML=names.map(c=>{const a=Math.round((old[c]||0)/3),v=+cb[c]?formatMoney(+cb[c]):'';
    return '<div class="set-row" style="align-items:center;gap:10px"><div style="flex:1;min-width:0"><div class="set-t">'+escH(c)+'</div><div style="font-size:13px;color:var(--muted);margin-top:2px">'+([a?'TB 3 tháng '+fmtK(a):'',cur[c]?'Tháng này '+fmtK(cur[c]):''].filter(Boolean).join(' · ')||'Chưa có chi')+'</div></div><input class="form-input" data-cat="'+escH(c)+'" data-was="'+v+'" aria-label="Hạn mức '+escH(c)+'" type="text" inputmode="numeric" placeholder="Không đặt" value="'+v+'" style="width:132px;flex:0 0 auto;text-align:right"></div>'}).join('');
  host.querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>{const n=parseMoney(i.value);i.value=n?formatMoney(n):''}));
}
const _rs=window.renderSettings;window.renderSettings=function(){const r=_rs.apply(this,arguments);try{limitForm()}catch(e){console.warn('limit form',e)}return r};
const _sb=window.saveBudget;window.saveBudget=function(){
  /* chỉ ghi ô vừa sửa, để không đè hạn mức MoneyNote đặt trong lúc form đang mở */
  const cb=Object.assign({},db.catBudgets&&typeof db.catBudgets==='object'?db.catBudgets:{});
  document.querySelectorAll('#ft-catbud input').forEach(i=>{if(i.value===i.dataset.was)return;const n=parseMoney(i.value);if(n)cb[i.dataset.cat]=n;else delete cb[i.dataset.cat];i.dataset.was=i.value});
  if(db.catBudgets||Object.keys(cb).length)db.catBudgets=cb;
  return _sb.apply(this,arguments)};

/* ── 5. Trường do MoneyNote quản lý: nhắc khi sửa khoản đã có, vì MoneyNote sẽ đặt lại theo số của nó ── */
function ownNote(after,id,show){let n=$(id);const a=$(after);if(!a)return;
  if(!n){a.insertAdjacentHTML('afterend','<div id="'+id+'" style="font-size:13px;color:var(--muted);margin:0 0 10px;line-height:1.45"></div>');n=$(id)}
  n.textContent=show?(after==='in-fee-preview'?'Phí, lãi và số kỳ đã trả':'Phí')+' của khoản này nên sửa bên MoneyNote. Số sửa ở đây có thể bị MoneyNote đặt lại.':''}
const _oi=window.openInstForm;window.openInstForm=function(id){const r=_oi.apply(this,arguments);ownNote('in-fee-preview','ft-own-inst',!!id);return r};
const _od=window.openDebtForm;window.openDebtForm=function(i){const r=_od.apply(this,arguments);ownNote('d-fee-preview','ft-own-debt',typeof i==='number');return r};

if(applyRules()||lims().length)try{window.renderAll()}catch(e){}
let k=0;(function wait(){if(!dirty)return;if(window._origSave){applyRules();return}if(++k<60)setTimeout(wait,1000)})();
})();
