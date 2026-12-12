// Encrypts plan.html into a password-gated index.html.
// Usage: PASSWORD=... node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';

const pw = process.env.PASSWORD;
if (!pw) { console.error('Set PASSWORD'); process.exit(1); }
const ITER = 600000;
const b64 = b => Buffer.from(b).toString('base64');
const salt = c.getRandomValues(new Uint8Array(16));
const iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(readFileSync('plan.html', 'utf8')));
const data = JSON.stringify({ s: b64(salt), i: b64(iv), c: b64(ct), n: ITER });

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f29a12">
<meta name="robots" content="noindex">
<title>Kashi and Kolkata</title>
<link href="https://fonts.googleapis.com/css2?family=Yatra+One&family=Hind:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:linear-gradient(#f7b23b,#f29a12);color:#1d0f05;font:17px/1.5 Hind,system-ui,sans-serif;display:grid;place-items:center;padding:24px}
form{width:100%;max-width:380px;background:#fff;border-radius:20px;padding:28px 24px;box-shadow:0 12px 32px rgba(0,0,0,.16);display:grid;gap:14px}
h1{font:400 34px/1.05 "Yatra One",Georgia,serif;margin:0}
p{margin:0;color:#5b5047}
input[type=password]{font:inherit;font-size:18px;padding:12px 14px;border:2px solid #ecdfcf;border-radius:12px;width:100%;min-height:48px}
input:focus-visible,button:focus-visible{outline:3px solid #0d3f4c;outline-offset:2px}
label{display:flex;gap:10px;align-items:center;min-height:44px;font-size:16px}
label input{width:20px;height:20px;accent-color:#0d3f4c}
button{font:inherit;font-weight:700;font-size:18px;min-height:50px;border:0;border-radius:12px;background:#0d3f4c;color:#fff;cursor:pointer}
button:disabled{opacity:.7}
#err{color:#c8102e;font-weight:600;min-height:1.5em}
</style>
</head>
<body>
<form id="f" autocomplete="off">
<h1>Kashi and Kolkata</h1>
<p>This trip plan is private. Enter the password to open it.</p>
<input type="password" id="pw" placeholder="Password" aria-label="Password" autofocus required>
<label><input type="checkbox" id="rem" checked> Remember on this device</label>
<button id="go">Open the plan</button>
<div id="err" role="alert"></div>
</form>
<script type="application/json" id="d">${data}</script>
<script>
{
const D=JSON.parse(document.getElementById('d').textContent);
const u=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
const K='kk-key';
const show=async key=>{
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:u(D.i)},key,u(D.c));
  const html=new TextDecoder().decode(pt);
  document.open();document.write(html);document.close();
};
const derive=async pw=>{
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:u(D.s),iterations:D.n,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['decrypt']);
};
(async()=>{
  let saved=null;try{saved=localStorage.getItem(K)}catch(e){}
  if(saved){try{const k=await crypto.subtle.importKey('raw',u(saved),'AES-GCM',false,['decrypt']);await show(k);return}catch(e){try{localStorage.removeItem(K)}catch(_){}}}
})();
document.getElementById('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=document.getElementById('go'),err=document.getElementById('err');
  btn.disabled=true;btn.textContent='Opening…';err.textContent='';
  try{
    const key=await derive(document.getElementById('pw').value);
    if(document.getElementById('rem').checked){
      const raw=new Uint8Array(await crypto.subtle.exportKey('raw',key));
      try{localStorage.setItem(K,btoa(String.fromCharCode(...raw)))}catch(_){}
    }
    await show(key);
  }catch(x){
    try{localStorage.removeItem(K)}catch(_){}
    err.textContent='Wrong password. Try again.';btn.disabled=false;btn.textContent='Open the plan';
  }
});
}
</script>
</body>
</html>
`;
writeFileSync('index.html', page);
console.log('index.html written,', page.length, 'bytes');
