const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');
const T={'.html':'text/html;charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png'};
exports.serve=(clean)=>new Promise(ok=>{const s=http.createServer((q,r)=>{let p=q.url.split('?')[0];
 if(clean&&p.endsWith('.html')){r.writeHead(308,{location:p.slice(0,-5)});return r.end()}
 if(p==='/')p='/index.html';let f=path.join(ROOT,p);if(clean&&!path.extname(f))f+='.html';
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain','cache-control':'no-cache'});r.end(fs.readFileSync(f))});s.listen(0,()=>ok({s,base:'http://localhost:'+s.address().port}))});
// fake cloud shared between contexts
exports.cloud={docs:{},user:null,writes:0,rejected:[]};
exports.ctx=async(b,o={})=>{const cl=o.cloud||exports.cloud;const c=await b.newContext({timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',viewport:o.vp||{width:1280,height:900},serviceWorkers:o.sw?'allow':'block'});
 if(!o.nofake){await c.exposeFunction('__get',k=>cl.docs[k]||null);
 await c.exposeFunction('__set',(k,v,m)=>{const n=Object.assign({},m?cl.docs[k]:{},v);const sz=Buffer.byteLength(JSON.stringify(n));if(sz>1048576){cl.rejected.push([k,sz]);throw new Error('invalid-argument: Document exceeds the maximum allowed size of 1,048,576 bytes')}cl.docs[k]=n;cl.writes++});
 await c.route(/gstatic\.com\/firebasejs/,r=>{const u=r.request().url();let js;
  if(u.includes('firebase-app'))js='export const initializeApp=()=>({})';
  else if(u.includes('firestore'))js=`export const getFirestore=()=>({});export const doc=(d,...p)=>p.join('/');const S=v=>({exists:()=>!!v,data:()=>v});export const getDoc=async k=>S(await window.__get(k));export const setDoc=async(k,v,o)=>window.__set(k,JSON.parse(JSON.stringify(v)),!!(o&&o.merge));export const serverTimestamp=()=>0;export const onSnapshot=(k,f)=>{let l='';const t=async()=>{const v=await window.__get(k);const s=JSON.stringify(v);if(s!==l){l=s;f(S(v))}};t();setInterval(t,300)};`;
  else js=`const U=()=>{const u=sessionStorage.getItem('__uid');return u?{uid:u,email:u+'@t.vn'}:null};export const getAuth=()=>({get currentUser(){return U()}});export const onAuthStateChanged=(a,f)=>{setTimeout(()=>f(U()),0);return()=>{}};export const signInWithEmailAndPassword=async(a,e)=>sessionStorage.setItem('__uid',e.split('@')[0]);export const createUserWithEmailAndPassword=signInWithEmailAndPassword;export const signOut=async()=>sessionStorage.removeItem('__uid');export const updatePassword=async()=>{};export const reauthenticateWithCredential=async()=>{};export const EmailAuthProvider={credential:()=>({})};export const sendPasswordResetEmail=async()=>{};`;
  r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:js})})}
 await c.route(u=>u.hostname!=='localhost'&&!/firebasejs/.test(u.pathname),r=>r.abort());
 return c};
exports.launch=()=>chromium.launch();exports.sleep=ms=>new Promise(r=>setTimeout(r,ms));
