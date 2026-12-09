import { signSession,verifySession,json,cookie,clearCookie,id,audit } from "../_lib/security.js";

const ADMIN_EMAIL="singbless89@gmail.com";
const COLLECTIONS=new Set(["leads","clients","projects","documents","tasks","campaigns","expenses","income","automations","social_posts","notes","activities"]);
const now=()=>new Date().toISOString();
const safeText=(v,max=500)=>String(v??"").trim().slice(0,max);
const parse=(v,fallback={})=>{try{return JSON.parse(v)}catch{return fallback}};
const getSession=async(req,env)=>{const t=(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_session="))?.slice(14);return verifySession(t,env.AUTH_SECRET)};
const originOK=req=>{const origin=req.headers.get("Origin");return !origin||origin===new URL(req.url).origin};
async function githubToken(env){
  // Fine-grained PAT is an optional server-side credential. Never expose it to the browser.
  if(env.GITHUB_FINE_GRAINED_TOKEN) return env.GITHUB_FINE_GRAINED_TOKEN;
  const appId=env.GITHUB_APP_ID,installation=env.GITHUB_INSTALLATION_ID,privateKey=env.GITHUB_APP_PRIVATE_KEY;
  if(!appId||!installation||!privateKey) throw new Error("GitHub App credentials are not configured");
  const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
  const pem=privateKey.replace(/\\n/g,"\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const der=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const iat=Math.floor(Date.now()/1000)-30, header=b64({alg:"RS256",typ:"JWT"}), body=b64({iss:appId,iat,exp:iat+540});
  const unsigned=header+"."+body, sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
  const jwt=unsigned+"."+btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
  const r=await fetch("https://api.github.com/app/installations/"+installation+"/access_tokens",{method:"POST",headers:{authorization:"Bearer "+jwt,accept:"application/vnd.github+json","x-github-api-version":"2022-11-28","user-agent":"AEmet-Command-Centre"}});
  if(!r.ok) throw new Error("GitHub installation token request failed ("+r.status+")");
  return (await r.json()).token;
}
async function githubRequest(env,path,options={}){
  const token=await githubToken(env);
  const r=await fetch("https://api.github.com/repos/BLESSTech-X/.com"+path,{...options,headers:{authorization:"Bearer "+token,accept:"application/vnd.github+json","content-type":"application/json","x-github-api-version":"2022-11-28","user-agent":"AEmet-Command-Centre",...(options.headers||{})}});
  const data=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(data.message||"GitHub request failed ("+r.status+")");
  return data;
}
function base64url(value){
  const bytes=typeof value==="string"?new TextEncoder().encode(value):new Uint8Array(value);
  let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary).replace(/=/g,"").replaceAll("+","-").replaceAll("/","_");
}
async function googleAccessToken(env,scope){
  if(!env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error("Google service account credentials are not configured");
  const account=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  if(!account.client_email||!account.private_key) throw new Error("Google service account JSON is missing client_email or private_key");
  const pem=account.private_key.replaceAll("-----BEGIN PRIVATE KEY-----","").replaceAll("-----END PRIVATE KEY-----","").replaceAll("\n","").replaceAll("\r","").replaceAll(" ","");
  const der=Uint8Array.from(atob(pem),x=>x.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const issued=Math.floor(Date.now()/1000);
  const head=base64url(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const body=base64url(JSON.stringify({iss:account.client_email,scope,aud:"https://oauth2.googleapis.com/token",iat:issued,exp:issued+3600}));
  const unsigned=head+"."+body;
  const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
  const assertion=unsigned+"."+base64url(signature);
  const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error_description||data.error||"Google OAuth token request failed");
  return data.access_token;
}
function isoDate(daysAgo){
  const d=new Date();d.setUTCDate(d.getUTCDate()-daysAgo);return d.toISOString().slice(0,10);
}
async function googleAnalyticsReport(env,range){
  const property=String(env.GA4_PROPERTY_ID||"").replace("properties/","");
  const start=range==="all"?"2000-01-01":range==="7d"?"7daysAgo":range==="90d"?"90daysAgo":range==="365d"?"365daysAgo":"30daysAgo";
  const end="yesterday";
  const token=await googleAccessToken(env,"https://www.googleapis.com/auth/analytics.readonly");
  const call=async(dimensions,metrics,limit=10)=>{
    const response=await fetch("https://analyticsdata.googleapis.com/v1beta/properties/"+encodeURIComponent(property)+":runReport",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({dateRanges:[{startDate:start,endDate:end}],dimensions:dimensions.map(name=>({name})),metrics:metrics.map(name=>({name})),limit,keepEmptyRows:false})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error?.message||"Google Analytics report failed");
    return data;
  };
  const [overview,channels,pages]=await Promise.all([
    call([],["activeUsers","sessions","screenPageViews","eventCount"],1),
    call(["sessionDefaultChannelGroup"],["sessions","activeUsers"],8),
    call(["pagePath"],["screenPageViews","activeUsers"],10)
  ]);
  const values=overview.rows?.[0]?.metricValues||[];
  const metrics={users:Number(values[0]?.value||0),sessions:Number(values[1]?.value||0),pageViews:Number(values[2]?.value||0),events:Number(values[3]?.value||0)};
  return {metrics,channels:(channels.rows||[]).map(r=>({name:r.dimensionValues?.[0]?.value||"Other",sessions:Number(r.metricValues?.[0]?.value||0),users:Number(r.metricValues?.[1]?.value||0)})),pages:(pages.rows||[]).map(r=>({path:r.dimensionValues?.[0]?.value||"/",views:Number(r.metricValues?.[0]?.value||0),users:Number(r.metricValues?.[1]?.value||0)}))};
}
async function searchConsoleReport(env,range){
  if(!env.GSC_SITE_URL) throw new Error("Search Console site URL is not configured");
  const token=await googleAccessToken(env,"https://www.googleapis.com/auth/webmasters.readonly");
  const start=range==="7d"?isoDate(7):range==="90d"?isoDate(90):range==="365d"||range==="all"?isoDate(480):isoDate(30);
  const end=isoDate(3);
  const site=encodeURIComponent(env.GSC_SITE_URL);
  const response=await fetch("https://searchconsole.googleapis.com/webmasters/v3/sites/"+site+"/searchAnalytics/query",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({startDate:start,endDate:end,dimensions:["query"],rowLimit:10})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error?.message||"Search Console report failed");
  const totals=(data.rows||[]).reduce((a,r)=>({clicks:a.clicks+(r.clicks||0),impressions:a.impressions+(r.impressions||0)}),{clicks:0,impressions:0});
  return {totals,queries:(data.rows||[]).map(r=>({query:r.keys?.[0]||"",clicks:r.clicks||0,impressions:r.impressions||0,ctr:r.ctr||0,position:r.position||0}))};
}
async function sendBrevoEmail(env,{to,subject,htmlContent,textContent}){
  if(!env.EMAIL_API_KEY||!env.EMAIL_FROM_ADDRESS) throw new Error("Brevo email credentials or sender address are not configured");
  const recipients=(Array.isArray(to)?to:[to]).map(x=>String(x||"").trim()).filter(Boolean);
  if(!recipients.length||recipients.length>5||recipients.some(x=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))) throw new Error("Provide between one and five valid recipient email addresses");
  const response=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":env.EMAIL_API_KEY,"content-type":"application/json","accept":"application/json"},body:JSON.stringify({sender:{name:env.EMAIL_FROM_NAME||"AEmet Systems",email:env.EMAIL_FROM_ADDRESS},to:recipients.map(email=>({email})),subject:String(subject||"AEmet Systems notification").slice(0,180),htmlContent:String(htmlContent||"").slice(0,30000),textContent:String(textContent||"").slice(0,10000)})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.message||"Email provider rejected the message");
  return data;
}
function parseBlogMarkdown(raw,path,sha){
  const match=raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const front=match?match[1]:"",body=match?match[2]:raw,meta={};
  const lines=front.split(/\r?\n/);
  for(let i=0;i<lines.length;i++){
    const line=lines[i],m=line.match(/^([a-zA-Z_]+):\s*(.*)$/);if(!m)continue;
    const key=m[1],value=m[2].trim();
    if(key==="excerpt"&&(value===">-"||value===">"||value==="|")){
      const parts=[];while(i+1<lines.length&&/^\s+/.test(lines[i+1]))parts.push(lines[++i].trim());meta[key]=parts.join(" ");continue;
    }
    if(value==="true"||value==="false")meta[key]=value==="true";
    else if(value.startsWith('"')){try{meta[key]=JSON.parse(value)}catch{meta[key]=value.replace(/^"|"$/g,"")}}
    else if(value.startsWith("'"))meta[key]=value.replace(/^'|'$/g,"");
    else meta[key]=value;
  }
  return {path,sha,title:meta.title||path.split("/").pop().replace(/\.md$/,""),date:meta.date||"",image:meta.image||"",excerpt:meta.excerpt||"",category:meta.category||"Business Tips",author:meta.author||"AEmet Systems",published:meta.published!==false,body};
}
function blogMarkdown(data){
  const q=v=>JSON.stringify(String(v??""));
  return "---\ntitle: "+q(data.title)+"\ndate: "+q(data.date||new Date().toISOString())+"\nimage: "+q(data.image||"")+"\nexcerpt: "+q(data.excerpt||"")+"\ncategory: "+q(data.category||"Business Tips")+"\nauthor: "+q(data.author||"Barack Blessings")+"\npublished: "+(data.published===false?"false":"true")+"\n---\n"+String(data.body||"").trim()+"\n";
}
function decodeBase64(s){const bin=atob(s.replace(/\n/g,""));const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return new TextDecoder().decode(bytes)}
function encodeBase64(s){const bytes=new TextEncoder().encode(s);let bin="";for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(bin)}
async function contentRead(env){
  const f=await githubRequest(env,"/contents/data.json?ref=main");
  return {data:JSON.parse(decodeBase64(f.content)),sha:f.sha};
}
async function contentWrite(env,data,sha,message){
  const content=JSON.stringify(data,null,2)+"\n";
  return githubRequest(env,"/contents/data.json",{method:"PUT",body:JSON.stringify({message:message||"Update AEmet website content from Command Centre",content:encodeBase64(content),sha,branch:"main"})});
}
async function api(context){
  const {request,env}=context, url=new URL(request.url), rawPath=context.params.path, parts=(Array.isArray(rawPath)?rawPath:(typeof rawPath==="string"?rawPath.split("/"):[])).filter(Boolean);
  const route=parts.join("/"), method=request.method;
  if(route==="health"&&method==="GET") return json({ok:true,service:"AEmet Command Centre API",time:now(),database:!!env.DB,media:"github-uploads",authConfigured:!!(env.AUTH_SECRET&&env.ADMIN_PASSWORD),githubConfigured:!!(env.GITHUB_FINE_GRAINED_TOKEN||(env.GITHUB_APP_ID&&env.GITHUB_INSTALLATION_ID&&env.GITHUB_APP_PRIVATE_KEY))});
  if(route==="auth/login"&&method==="POST"){
    if(!originOK(request)) return json({error:"Invalid request origin"},403);
    if(!env.AUTH_SECRET||!env.ADMIN_PASSWORD) return json({error:"Login is not configured yet. Add AUTH_SECRET and ADMIN_PASSWORD as Cloudflare secrets."},503);
    if(!env.DB) return json({error:"Database binding DB is missing. Apply the database migration and add the binding."},503);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown", key="login:"+ip, time=Math.floor(Date.now()/60000);
    const rate=await env.DB.prepare("SELECT attempts,window_started_at FROM rate_limits WHERE key=?").bind(key).first();
    if(rate&&rate.window_started_at===time&&rate.attempts>=8) return json({error:"Too many attempts. Wait one minute and try again."},429);
    await env.DB.prepare("INSERT INTO rate_limits(key,attempts,window_started_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started_at=excluded.window_started_at THEN attempts+1 ELSE 1 END,window_started_at=excluded.window_started_at").bind(key,time).run();
    const input=await request.json().catch(()=>({}));
    const email=safeText(input.email,254).toLowerCase(), password=String(input.password||"");
    const valid=email===ADMIN_EMAIL.toLowerCase()&&password===env.ADMIN_PASSWORD;
    if(!valid) return json({error:"Email or password is incorrect."},401);
    await env.DB.prepare("DELETE FROM rate_limits WHERE key=?").bind(key).run();
    const token=await signSession({email,role:"owner",exp:Date.now()+12*60*60*1000},env.AUTH_SECRET);
    await audit(env.DB,email,"auth.login",null,null,"Owner signed in");
    return json({ok:true,user:{email,role:"owner"}},200,{"set-cookie":cookie("aemet_session",token,43200)});
  }
  if(route==="auth/logout"&&method==="POST"){
    if(!originOK(request)) return json({error:"Invalid request origin"},403);
    const s=await getSession(request,env); if(s&&env.DB) await audit(env.DB,s.email,"auth.logout");
    return json({ok:true},200,{"set-cookie":clearCookie("aemet_session")});
  }
  // Decap CMS GitHub OAuth popup flow. Client ID is public; the client secret stays in Cloudflare.
  if(route==="decap/auth"&&method==="GET"){
    const clientId="Ov23lilLW5H1WBiLIsCh";
    if(!env.GITHUB_OAUTH_CLIENT_SECRET) return new Response("Decap OAuth is not configured. Add GITHUB_OAUTH_CLIENT_SECRET in Cloudflare Pages secrets.",{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
    const state=crypto.randomUUID();
    const redirectUri=new URL("/api/decap/callback",url.origin).toString();
    const authorize=new URL("https://github.com/login/oauth/authorize");
    authorize.searchParams.set("client_id",clientId);
    authorize.searchParams.set("redirect_uri",redirectUri);
    authorize.searchParams.set("scope","public_repo");
    authorize.searchParams.set("state",state);
    return new Response(null,{status:302,headers:{location:authorize.toString(),"set-cookie":"decap_oauth_state="+state+"; Path=/api/decap; HttpOnly; Secure; SameSite=Lax; Max-Age=600","cache-control":"no-store"}});
  }
  if(route==="decap/callback"&&method==="GET"){
    const params=url.searchParams;
    if(params.get("error")) return new Response("<!doctype html><title>GitHub sign-in failed</title><p>GitHub authorization was cancelled or denied. Close this window and try again.</p>",{status:400,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","set-cookie":"decap_oauth_state=; Path=/api/decap; HttpOnly; Secure; SameSite=Lax; Max-Age=0"}});
    const stateCookie=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("decap_oauth_state="))?.slice("decap_oauth_state=".length);
    const state=params.get("state"),code=params.get("code");
    const clearState="decap_oauth_state=; Path=/api/decap; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
    if(!state||!stateCookie||state!==stateCookie||!code) return new Response("Invalid or expired GitHub authorization state. Close this window and try again.",{status:400,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","set-cookie":clearState}});
    if(!env.GITHUB_OAUTH_CLIENT_SECRET) return new Response("Decap OAuth is not configured.",{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","set-cookie":clearState}});
    const exchange=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{accept:"application/json","content-type":"application/json"},body:JSON.stringify({client_id:"Ov23lilLW5H1WBiLIsCh",client_secret:env.GITHUB_OAUTH_CLIENT_SECRET,code,redirect_uri:new URL("/api/decap/callback",url.origin).toString(),state})});
    const tokenData=await exchange.json().catch(()=>({}));
    if(!exchange.ok||!tokenData.access_token) return new Response("GitHub token exchange failed. Check the OAuth app credentials and callback URL.",{status:502,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","set-cookie":clearState}});
    const ghHeaders={authorization:"Bearer "+tokenData.access_token,accept:"application/vnd.github+json","x-github-api-version":"2022-11-28","user-agent":"AEmet-Decap-CMS"};
    const [userResponse,repoResponse]=await Promise.all([
      fetch("https://api.github.com/user",{headers:ghHeaders}),
      fetch("https://api.github.com/repos/BLESSTech-X/.com",{headers:ghHeaders})
    ]);
    const user=await userResponse.json().catch(()=>({})),repoInfo=await repoResponse.json().catch(()=>({}));
    if(!userResponse.ok||!repoResponse.ok||!repoInfo.permissions?.push) return new Response("This GitHub account does not have write access to BLESSTech-X/.com.",{status:403,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","set-cookie":clearState}});
    const payload=JSON.stringify({token:tokenData.access_token,provider:"github"}).replace(/</g,"\\u003c");
    const html="<!doctype html><html><head><meta charset=\"utf-8\"><title>GitHub connected</title></head><body><p>GitHub connected. This window will close.</p><script>if(window.opener){window.opener.postMessage('authorization:github:success:'+JSON.stringify("+payload+"),'https://aemetsys.pages.dev');window.close()}else{document.body.textContent='Authentication complete. You may close this window.'}</script></body></html>";
    return new Response(html,{status:200,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'","set-cookie":clearState}});
  }
  const session=await getSession(request,env);
  if(!session) return json({error:"Authentication required",code:"AUTH_REQUIRED"},401);
  if(["POST","PUT","PATCH","DELETE"].includes(method)&&!originOK(request)) return json({error:"Invalid request origin"},403);
  if(!env.DB) return json({error:"Database binding DB is not configured."},503);
  if(route==="auth/me"&&method==="GET") return json({ok:true,user:{email:session.email,role:session.role}});
  if(route==="blog"&&method==="GET"){
    try{
      const directory=await githubRequest(env,"/contents/content/blog?ref=main");
      const files=(Array.isArray(directory)?directory:[]).filter(x=>x.type==="file"&&x.name.endsWith(".md")).slice(0,100);
      const items=await Promise.all(files.map(async file=>{
        const detail=await githubRequest(env,"/contents/"+file.path.split("/").map(encodeURIComponent).join("/")+"?ref=main");
        return parseBlogMarkdown(decodeBase64(detail.content),file.path,detail.sha);
      }));
      return json({items:items.sort((a,b)=>String(b.date).localeCompare(String(a.date)))});
    }catch(e){return json({error:e.message,code:"BLOG_READ_FAILED"},503);}
  }
  if(route==="blog"&&method==="POST"){
    const input=await request.json().catch(()=>({})),data=input.data||{};
    if(!safeText(data.title,180)||!safeText(data.body,50000)) return json({error:"Article title and body are required."},400);
    const date=safeText(data.date,40)||now().slice(0,10);
    const slug=safeText(data.title,120).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"article";
    const path="content/blog/"+date.slice(0,10)+"-"+slug+".md";
    try{
      const result=await githubRequest(env,"/contents/"+path.split("/").map(encodeURIComponent).join("/"),{method:"PUT",body:JSON.stringify({message:"Publish blog article: "+safeText(data.title,100),content:encodeBase64(blogMarkdown(data)),branch:"main"})});
      await audit(env.DB,session.email,"blog.create","blog",path,safeText(data.title,160));
      return json({ok:true,path,commit:result.commit?.sha||null},201);
    }catch(e){return json({error:e.message,code:"BLOG_CREATE_FAILED"},409);}
  }
  if(route==="blog"&&method==="PUT"){
    const input=await request.json().catch(()=>({})),data=input.data||{},path=safeText(input.path,240);
    if(!path.startsWith("content/blog/")||!path.endsWith(".md")||!input.sha) return json({error:"A valid blog path and current SHA are required."},400);
    if(!safeText(data.title,180)||!safeText(data.body,50000)) return json({error:"Article title and body are required."},400);
    try{
      const result=await githubRequest(env,"/contents/"+path.split("/").map(encodeURIComponent).join("/"),{method:"PUT",body:JSON.stringify({message:"Update blog article: "+safeText(data.title,100),content:encodeBase64(blogMarkdown(data)),sha:input.sha,branch:"main"})});
      await audit(env.DB,session.email,"blog.update","blog",path,safeText(data.title,160));
      return json({ok:true,path,commit:result.commit?.sha||null});
    }catch(e){return json({error:e.message,code:"BLOG_UPDATE_FAILED"},409);}
  }
  if(route==="blog"&&method==="DELETE"){
    const input=await request.json().catch(()=>({})),path=safeText(input.path,240);
    if(!path.startsWith("content/blog/")||!path.endsWith(".md")||!input.sha) return json({error:"A valid blog path and current SHA are required."},400);
    try{
      const result=await githubRequest(env,"/contents/"+path.split("/").map(encodeURIComponent).join("/"),{method:"DELETE",body:JSON.stringify({message:"Delete blog article",sha:input.sha,branch:"main"})});
      await audit(env.DB,session.email,"blog.delete","blog",path,"Deleted blog article");
      return json({ok:true,commit:result.commit?.sha||null});
    }catch(e){return json({error:e.message,code:"BLOG_DELETE_FAILED"},409);}
  }
  if(route==="cms-config"&&method==="GET"){
    try{
      const file=await githubRequest(env,"/contents/admin/config.yml?ref=main");
      const raw=decodeBase64(file.content);
      const read=(pattern,fallback="")=>raw.match(pattern)?.[1]?.trim()||fallback;
      return json({settings:{
        repo:read(/^  repo:\s*(.+)$/m,"BLESSTech-X/.com"),
        branch:read(/^  branch:\s*(.+)$/m,"main"),
        base_url:read(/^  base_url:\s*(.+)$/m,"https://aemetsys.pages.dev"),
        auth_endpoint:read(/^  auth_endpoint:\s*(.+)$/m,"api/decap/auth"),
        site_url:read(/^site_url:\s*(.+)$/m,"https://aemetsys.pages.dev"),
        media_folder:read(/^media_folder:\s*(.+)$/m,"uploads"),
        public_folder:read(/^public_folder:\s*(.+)$/m,"/uploads"),
        publish_mode:read(/^publish_mode:\s*(.+)$/m,"simple")
      },sha:file.sha,source:"admin/config.yml on main"});
    }catch(e){return json({error:e.message,code:"CMS_CONFIG_READ_FAILED"},503);}
  }
  if(route==="cms-config"&&method==="PUT"){
    const input=await request.json().catch(()=>({})),v=input.settings||{};
    const clean=(x,max=180)=>safeText(x,max).replace(/[\r\n]/g,"");
    const repoName=clean(v.repo,120),branch=clean(v.branch,40),baseUrl=clean(v.base_url,300),siteUrl=clean(v.site_url,300);
    const mediaFolder=clean(v.media_folder,120),publicFolder=clean(v.public_folder,120),publishMode=clean(v.publish_mode,40);
    if(repoName!=="BLESSTech-X/.com"||branch!=="main") return json({error:"This workspace is locked to BLESSTech-X/.com on main."},400);
    for(const value of [baseUrl,siteUrl]){try{const u=new URL(value);if(u.protocol!=="https:")throw new Error();}catch{return json({error:"Enter valid HTTPS website URLs."},400);}}
    if(!/^[a-zA-Z0-9_./-]+$/.test(mediaFolder)||!/^\/[a-zA-Z0-9_./-]*$/.test(publicFolder)||!["simple","editorial_workflow"].includes(publishMode)) return json({error:"Check the media folder, public folder and publishing mode."},400);
    try{
      const file=await githubRequest(env,"/contents/admin/config.yml?ref=main");
      let raw=decodeBase64(file.content);
      const replace=(pattern,value)=>{if(!pattern.test(raw))throw new Error("CMS configuration is missing a required setting.");raw=raw.replace(pattern,(_,prefix)=>prefix+value);};
      replace(/^(  repo:\s*).+$/m,repoName);
      replace(/^(  branch:\s*).+$/m,branch);
      replace(/^(  base_url:\s*).+$/m,baseUrl);
      replace(/^(site_url:\s*).+$/m,siteUrl);
      replace(/^(media_folder:\s*).+$/m,mediaFolder);
      replace(/^(public_folder:\s*).+$/m,publicFolder);
      replace(/^(publish_mode:\s*).+$/m,publishMode);
      const result=await githubRequest(env,"/contents/admin/config.yml",{method:"PUT",body:JSON.stringify({message:"Update CMS settings from AEmet Command Centre",content:encodeBase64(raw),sha:file.sha,branch:"main"})});
      await audit(env.DB,session.email,"cms.config.update","cms","admin/config.yml","Updated CMS settings");
      return json({ok:true,commit:result.commit?.sha||null});
    }catch(e){return json({error:e.message,code:"CMS_CONFIG_UPDATE_FAILED"},409);}
  }
  if(route==="content"&&method==="GET"){
    try{const x=await contentRead(env);return json({ok:true,data:x.data,sha:x.sha,source:"GitHub main"});}
    catch(e){return json({error:e.message,code:"GITHUB_NOT_READY"},503);}
  }
  if(route==="content"&&method==="PUT"){
    if(!originOK(request)) return json({error:"Invalid request origin"},403);
    const input=await request.json().catch(()=>({}));
    if(!input.data||typeof input.data!=="object"||Array.isArray(input.data)) return json({error:"Content must be a JSON object."},400);
    if(!input.sha) return json({error:"Missing content version SHA. Reload before saving."},409);
    try{const result=await contentWrite(env,input.data,input.sha,safeText(input.message,120)||"Update website content in Command Centre");await audit(env.DB,session.email,"content.publish","website","data.json","Published website content to main");return json({ok:true,commit:result.commit?.sha||null,contentUrl:result.content?.html_url||null});}
    catch(e){return json({error:e.message,code:"PUBLISH_FAILED"},409);}
  }
  if(route==="notifications/email"&&method==="POST"){
    const input=await request.json().catch(()=>({}));
    try{
      const result=await sendBrevoEmail(env,{to:input.to,subject:input.subject,htmlContent:input.htmlContent,textContent:input.textContent});
      await audit(env.DB,session.email,"notification.email",null,null,"Email sent to "+(Array.isArray(input.to)?input.to.join(","):input.to));
      return json({ok:true,messageId:result.messageId||null});
    }catch(e){return json({error:e.message},503);}
  }
  if(route==="integrations"&&method==="GET") return json({items:[
    {id:"github",name:env.GITHUB_FINE_GRAINED_TOKEN?"GitHub Fine-grained Token":"GitHub App",configured:!!(env.GITHUB_FINE_GRAINED_TOKEN||(env.GITHUB_APP_ID&&env.GITHUB_INSTALLATION_ID&&env.GITHUB_APP_PRIVATE_KEY)),purpose:"Read and publish website content and CMS settings to main"},
    {id:"database",name:"Cloudflare D1",configured:!!env.DB,purpose:"Business records and audit history"},
    {id:"media",name:"Decap CMS · GitHub uploads",configured:!!(env.GITHUB_FINE_GRAINED_TOKEN||(env.GITHUB_APP_ID&&env.GITHUB_INSTALLATION_ID&&env.GITHUB_APP_PRIVATE_KEY)),purpose:"Website image storage shared with Decap CMS"},
    {id:"analytics",name:"Google Analytics 4",configured:!!(env.GA4_PROPERTY_ID&&env.GOOGLE_SERVICE_ACCOUNT_JSON),purpose:"Website traffic and conversion reporting"},
    {id:"search",name:"Google Search Console",configured:!!(env.GSC_SITE_URL&&env.GOOGLE_SERVICE_ACCOUNT_JSON),purpose:"Search performance and indexing"},
    {id:"email",name:"Email delivery",configured:!!env.EMAIL_API_KEY,purpose:"Notifications and document delivery"},
    {id:"meta",name:"Meta platforms",configured:!!env.META_ACCESS_TOKEN,purpose:"Social publishing and reporting"},
    {id:"tiktok",name:"TikTok",configured:!!env.TIKTOK_ACCESS_TOKEN,purpose:"Social publishing and reporting"}
  ]});
  if(route==="analytics"&&method==="GET"){
    const range=["7d","30d","90d","365d","all"].includes(url.searchParams.get("range"))?url.searchParams.get("range"):"30d";
    const result={range,connected:false,searchConnected:false,analytics:null,search:null,errors:[]};
    if(env.GA4_PROPERTY_ID&&env.GOOGLE_SERVICE_ACCOUNT_JSON){try{result.analytics=await googleAnalyticsReport(env,range);result.connected=true}catch(e){result.errors.push("GA4: "+e.message)}}
    if(env.GSC_SITE_URL&&env.GOOGLE_SERVICE_ACCOUNT_JSON){try{result.search=await searchConsoleReport(env,range);result.searchConnected=true}catch(e){result.errors.push("Search Console: "+e.message)}}
    result.message=result.connected||result.searchConnected?"Live provider data retrieved.":"Analytics adapters are ready for credentials. No sample figures are shown as live data.";
    return json(result);
  }
  if(route==="export"&&method==="GET"){
    const records=await env.DB.prepare("SELECT id,collection,title,status,data_json,created_at,updated_at FROM records ORDER BY collection,created_at").all();
    const settings=await env.DB.prepare("SELECT key,value_json,updated_at FROM workspace_settings ORDER BY key").all();
    const logs=await env.DB.prepare("SELECT actor,action,collection,record_id,summary,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 5000").all();
    const media=await env.DB.prepare("SELECT id,filename,content_type,object_key,size_bytes,created_at FROM media_assets ORDER BY created_at DESC").all();
    const payload={exported_at:now(),workspace:"AEmet Systems",records:(records.results||[]).map(x=>({...x,data:parse(x.data_json),data_json:undefined})),settings:(settings.results||[]).map(x=>({...x,value:parse(x.value_json),value_json:undefined})),audit_logs:logs.results||[],media_assets:media.results||[]};
    return new Response(JSON.stringify(payload,null,2),{headers:{"content-type":"application/json; charset=utf-8","content-disposition":'attachment; filename="aemet-command-centre-backup.json"',"cache-control":"no-store","x-content-type-options":"nosniff"}});
  }
  if(route==="audit"&&method==="GET"){
    const rows=await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100").all();return json({items:rows.results||[]});
  }
  // Website images use the same GitHub uploads/ folder configured in Decap CMS.
  // This makes Command Centre and Decap share one repository-backed media library.
  if(route==="media"&&method==="GET"){
    try{
      let files=[];
      try{files=await githubRequest(env,"/contents/uploads?ref=main");}
      catch(e){if(!/not found/i.test(e.message))throw e;}
      const items=(Array.isArray(files)?files:[]).filter(f=>f.type==="file"&&/^uploads\//.test(f.path)&&/\.(jpe?g|png|webp|gif)$/i.test(f.name)).map(f=>({
        id:f.name,filename:f.name,content_type:/\.png$/i.test(f.name)?"image/png":/\.webp$/i.test(f.name)?"image/webp":/\.gif$/i.test(f.name)?"image/gif":"image/jpeg",
        size_bytes:f.size||0,path:f.path,url:"/uploads/"+encodeURIComponent(f.name),sha:f.sha
      })).sort((a,b)=>a.filename.localeCompare(b.filename));
      return json({items,storage:"decap-github",folder:"uploads"});
    }catch(e){return json({error:"Could not read the Decap media folder in GitHub: "+e.message,code:"DECAP_MEDIA_READ_FAILED"},503);}
  }
  if(route==="media"&&method==="POST"){
    const form=await request.formData(),file=form.get("file");
    if(!file||typeof file.arrayBuffer!=="function")return json({error:"Choose an image to upload."},400);
    if(file.size>10*1024*1024)return json({error:"Maximum image size is 10 MB."},413);
    if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type))return json({error:"Only JPG, PNG, WebP and GIF images are supported."},415);
    const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"})[file.type];
    const original=safeText(file.name,120).replace(/\.[^.]+$/,"").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase().slice(0,55)||"image";
    const filename=original+"-"+crypto.randomUUID().slice(0,8)+"."+ext,path="uploads/"+filename;
    try{
      const bytes=new Uint8Array(await file.arrayBuffer());let binary="";
      for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
      const result=await githubRequest(env,"/contents/"+path.split("/").map(encodeURIComponent).join("/"),{
        method:"PUT",body:JSON.stringify({message:"Upload website image: "+filename,content:btoa(binary),branch:"main"})
      });
      await audit(env.DB,session.email,"media.upload","media",filename,"Uploaded image to Decap uploads folder");
      return json({ok:true,storage:"decap-github",item:{id:filename,filename,content_type:file.type,size_bytes:file.size,path,url:"/uploads/"+encodeURIComponent(filename),sha:result.content?.sha||null}},201);
    }catch(e){return json({error:"Could not save image to the Decap GitHub media folder: "+e.message,code:"DECAP_MEDIA_UPLOAD_FAILED"},502);}
  }
  if(parts[0]==="media"&&parts.length===2&&method==="DELETE"){
    const filename=decodeURIComponent(parts[1]);
    if(filename!==filename.split("/").pop()||!/^[a-zA-Z0-9._-]+\.(jpe?g|png|webp|gif)$/i.test(filename))return json({error:"Invalid media filename."},400);
    try{
      const file=await githubRequest(env,"/contents/uploads/"+encodeURIComponent(filename)+"?ref=main");
      const result=await githubRequest(env,"/contents/uploads/"+encodeURIComponent(filename),{method:"DELETE",body:JSON.stringify({message:"Delete website image: "+filename,sha:file.sha,branch:"main"})});
      await audit(env.DB,session.email,"media.delete","media",filename,"Deleted image from Decap uploads folder");
      return json({ok:true,commit:result.commit?.sha||null});
    }catch(e){return json({error:"Could not delete image from the Decap media folder: "+e.message,code:"DECAP_MEDIA_DELETE_FAILED"},409);}
  }
  if(parts[0]==="records"&&(parts.length===2||parts.length===3)){
    const collection=parts[1];
    if(!COLLECTIONS.has(collection)) return json({error:"Unknown collection."},404);
    if(parts.length===2&&method==="GET"){
      const rows=await env.DB.prepare("SELECT id,title,status,data_json,created_at,updated_at FROM records WHERE collection=? ORDER BY updated_at DESC LIMIT 500").bind(collection).all();
      return json({items:(rows.results||[]).map(r=>({...r,data:parse(r.data_json)}))});
    }
    if(parts.length===2&&method==="POST"){
      if(!originOK(request)) return json({error:"Invalid request origin"},403);
      const input=await request.json().catch(()=>({})), data=input.data||{};
      if(typeof data!=="object"||Array.isArray(data)) return json({error:"Record data must be an object."},400);
      const rid=id(collection.slice(0,3)), title=safeText(data.title||data.name||data.client_name||data.subject||data.number||"Untitled",180), status=safeText(data.status||"active",40), stamp=now();
      await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(rid,collection,title,status,JSON.stringify(data),stamp,stamp).run();
      await audit(env.DB,session.email,"record.create",collection,rid,title);
      if(collection==="leads"&&env.LEAD_NOTIFY_EMAIL&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){
        try{await sendBrevoEmail(env,{to:env.LEAD_NOTIFY_EMAIL,subject:"New AEmet enquiry: "+title,textContent:"A new enquiry has been recorded. Contact: "+safeText(data.name,120)+". Business: "+safeText(data.business,120)+". Service: "+safeText(data.service,120)+". Phone: "+safeText(data.phone,80)+"."});}catch(e){await audit(env.DB,"system","notification.failed","leads",rid,e.message);}
      }
      return json({ok:true,item:{id:rid,collection,title,status,data,created_at:stamp,updated_at:stamp}},201);
    }
    if(parts.length===3){
      const rid=parts[2], row=await env.DB.prepare("SELECT * FROM records WHERE id=? AND collection=?").bind(rid,collection).first();
      if(!row) return json({error:"Record not found."},404);
      if(method==="GET") return json({item:{...row,data:parse(row.data_json)}});
      if(method==="PUT"){
        if(!originOK(request)) return json({error:"Invalid request origin"},403);
        const input=await request.json().catch(()=>({})), data=input.data||{};
        if(typeof data!=="object"||Array.isArray(data)) return json({error:"Record data must be an object."},400);
        const title=safeText(data.title||data.name||data.client_name||data.subject||data.number||row.title,180), status=safeText(data.status||row.status,40), stamp=now();
        await env.DB.prepare("UPDATE records SET title=?,status=?,data_json=?,updated_at=? WHERE id=? AND collection=?").bind(title,status,JSON.stringify(data),stamp,rid,collection).run();
        await audit(env.DB,session.email,"record.update",collection,rid,title);
        return json({ok:true,item:{id:rid,collection,title,status,data,updated_at:stamp}});
      }
      if(method==="DELETE"){
        await env.DB.prepare("DELETE FROM records WHERE id=? AND collection=?").bind(rid,collection).run();
        await audit(env.DB,session.email,"record.delete",collection,rid,row.title);
        return json({ok:true});
      }
    }
  }
  if(route==="documents/next-number"&&method==="POST"){
    const input=await request.json().catch(()=>({})), prefix=["QUO","INV","REC","CTR"].includes(input.prefix)?input.prefix:"QUO";
    await env.DB.prepare("INSERT OR IGNORE INTO document_sequences(prefix,next_number) VALUES(?,1)").bind(prefix).run();
    const row=await env.DB.prepare("UPDATE document_sequences SET next_number=next_number+1 WHERE prefix=? RETURNING next_number-1 AS number").bind(prefix).first();
    return json({number:prefix+"-"+String(row.number).padStart(4,"0")});
  }
  return json({error:"API route not found.",route},404);
}
export async function onRequest(context){
  try{return await api(context)}catch(e){return json({error:e.message||"Unexpected server error."},500)}
}
