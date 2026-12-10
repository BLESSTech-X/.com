const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64u = (value) => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));

export async function signSession(payload, secret) {
  const body=b64u(enc.encode(JSON.stringify(payload)));
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,enc.encode(body));
  return body+"."+b64u(sig);
}
export async function verifySession(token, secret) {
  try {
    if(!token||!secret) return null;
    const [body,sig]=token.split(".");
    if(!body||!sig) return null;
    const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    const valid=await crypto.subtle.verify("HMAC",key,unb64u(sig),enc.encode(body));
    if(!valid) return null;
    const payload=JSON.parse(new TextDecoder().decode(unb64u(body)));
    if(!payload.exp||payload.exp<Date.now()||!payload.email) return null;
    return payload;
  } catch { return null; }
}
export async function verifyPassword(password, encoded) {
  try {
    const [saltText,hashText]=String(encoded||"").split(".");
    if(!saltText||!hashText) return false;
    const salt=unb64u(saltText), expected=unb64u(hashText);
    const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
    const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:310000,hash:"SHA-256"},material,256);
    const actual=new Uint8Array(bits);
    if(actual.length!==expected.length) return false;
    let diff=0; for(let i=0;i<actual.length;i++) diff|=actual[i]^expected[i];
    return diff===0;
  } catch { return false; }
}
export function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff",...headers}});
}
export function cookie(name,value,age=43200) {
  return name+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+age;
}
export function clearCookie(name) {
  return name+"=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}
export function id(prefix="rec") {
  return prefix+"_"+crypto.randomUUID().replace(/-/g,"").slice(0,16);
}
export async function audit(db,actor,action,collection=null,recordId=null,summary="") {
  await db.prepare("INSERT INTO audit_logs(id,actor,action,collection,record_id,summary,created_at) VALUES(?,?,?,?,?,?,?)")
    .bind(id("aud"),actor,action,collection,recordId,String(summary).slice(0,500),new Date().toISOString()).run();
}

export async function hashPassword(password) {
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:310000,hash:"SHA-256"},material,256);
  return b64u(salt)+"."+b64u(bits);
}
