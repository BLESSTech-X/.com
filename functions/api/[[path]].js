import { signSession,verifySession,hashPassword,verifyPassword,json,cookie,clearCookie,id,audit } from "../_lib/security.js";

const ADMIN_EMAIL="singbless89@gmail.com";
const COLLECTIONS=new Set(["leads","clients","projects","documents","tasks","campaigns","expenses","income","automations","social_posts","notes","activities","reviews","customer_services"]);
const now=()=>new Date().toISOString();
const safeText=(v,max=500)=>String(v??"").trim().slice(0,max);
const customerEmailKey=v=>String(v||"").trim().toLowerCase();
const customerPhoneKey=v=>{let n=String(v||"").replace(/\D/g,"");if(n.startsWith("260")&&n.length===12)return n;if(n.startsWith("0")&&n.length===10)return "260"+n.slice(1);if(n.length===9)return "260"+n;return n;};
const parse=(v,fallback={})=>{try{return JSON.parse(v)}catch{return fallback}};
const getSession=async(req,env)=>{const t=(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_session="))?.slice(14);return verifySession(t,env.AUTH_SECRET)};
const originOK=req=>{const origin=req.headers.get("Origin");return !origin||origin===new URL(req.url).origin};
let cachedGitHubInstallationToken="",cachedGitHubTokenExpires=0,githubTokenPromise=null;
async function githubToken(env){
  // Fine-grained PAT is an optional server-side credential. Never expose it to the browser.
  if(env.GITHUB_FINE_GRAINED_TOKEN) return env.GITHUB_FINE_GRAINED_TOKEN;
  if(cachedGitHubInstallationToken&&Date.now()<cachedGitHubTokenExpires-60000) return cachedGitHubInstallationToken;
  if(githubTokenPromise) return githubTokenPromise;
  githubTokenPromise=(async()=>{
    const appId=env.GITHUB_APP_ID,installation=env.GITHUB_INSTALLATION_ID,privateKey=env.GITHUB_APP_PRIVATE_KEY;
    if(!appId||!installation||!privateKey) throw new Error("GitHub App credentials are not configured");
    const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/=/g,"").replace(/\\+/g,"-").replace(/\\//g,"_");
    const pem=privateKey.replace(/\\\\n/g,"\\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\\s/g,"");
    const der=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
    const iat=Math.floor(Date.now()/1000)-30,header=b64({alg:"RS256",typ:"JWT"}),body=b64({iss:appId,iat,exp:iat+540});
    const unsigned=header+"."+body,sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
    const jwt=unsigned+"."+btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=/g,"").replace(/\\+/g,"-").replace(/\\//g,"_");
    const response=await fetch("https://api.github.com/app/installations/"+installation+"/access_tokens",{method:"POST",headers:{authorization:"Bearer "+jwt,accept:"application/vnd.github+json","x-github-api-version":"2022-11-28","user-agent":"AEmet-Command-Centre"}});
    if(!response.ok) throw new Error("GitHub installation token request failed ("+response.status+")");
    const data=await response.json();
    if(!data.token) throw new Error("GitHub installation token response was invalid");
    cachedGitHubInstallationToken=data.token;
    cachedGitHubTokenExpires=data.expires_at?Date.parse(data.expires_at):Date.now()+45*60*1000;
    return cachedGitHubInstallationToken;
  })();
  try{return await githubTokenPromise;}finally{githubTokenPromise=null;}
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
async function googleAnalyticsReport(env,range,propertyOverride=""){
  const property=String(propertyOverride||env.GA4_PROPERTY_ID||"").replace("properties/","");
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
  // Public, anonymous engagement counters for published website content.
  if(route==="engagement"&&(method==="GET"||method==="POST")){
    if(!env.DB)return json({error:"Engagement storage is temporarily unavailable."},503);
    const input=method==="POST"?await request.json().catch(()=>({})):Object.fromEntries(url.searchParams.entries());
    const type=safeText(input.type,12),target=safeText(input.id,100),action=safeText(input.action,12);
    if(!["article","service"].includes(type)||! /^[a-zA-Z0-9_-]{1,100}$/.test(target))return json({error:"Choose a valid article or service."},400);
    const token=safeText(request.headers.get("X-AEmet-Visitor"),120);
    if(token.length<16)return json({error:"A visitor identifier is required."},400);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown";
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token+"|"+ip));
    const visitorHash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
    if(method==="POST"){
      if(!originOK(request))return json({error:"Invalid request origin."},403);
      if(action==="like")await env.DB.prepare("INSERT OR IGNORE INTO site_engagement(target_type,target_id,action,visitor_hash,created_at) VALUES(?,?, 'like',?,?)").bind(type,target,visitorHash,now()).run();
      else if(action==="unlike")await env.DB.prepare("DELETE FROM site_engagement WHERE target_type=? AND target_id=? AND action='like' AND visitor_hash=?").bind(type,target,visitorHash).run();
      else if(action==="share")await env.DB.prepare("INSERT OR IGNORE INTO site_engagement(target_type,target_id,action,visitor_hash,created_at) VALUES(?,?, 'share',?,?)").bind(type,target,visitorHash,now()).run();
      else return json({error:"Unsupported engagement action."},400);
    }
    const rows=await env.DB.prepare("SELECT action,COUNT(*) AS total FROM site_engagement WHERE target_type=? AND target_id=? GROUP BY action").bind(type,target).all();
    const counts={likes:0,shares:0};for(const row of rows.results||[])if(row.action==="like")counts.likes=Number(row.total||0);else if(row.action==="share")counts.shares=Number(row.total||0);
    const own=await env.DB.prepare("SELECT 1 AS liked FROM site_engagement WHERE target_type=? AND target_id=? AND action='like' AND visitor_hash=?").bind(type,target,visitorHash).first();
    return json({ok:true,counts,liked:!!own});
  }
  // Public customer reviews are moderated before they appear on the website.
  if(route==="reviews"&&method==="GET"){
    if(!env.DB)return json({error:"Reviews are temporarily unavailable."},503);
    const rows=await env.DB.prepare("SELECT id,data_json,created_at FROM records WHERE collection=? AND status=? ORDER BY created_at DESC LIMIT 100").bind("reviews","approved").all();
    return json({items:(rows.results||[]).map(row=>({id:row.id,...parse(row.data_json),created_at:row.created_at}))});
  }
  if(route==="reviews"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB)return json({error:"Reviews are temporarily unavailable. Please try again later."},503);
    const input=await request.json().catch(()=>({}));
    if(safeText(input.website,200))return json({ok:true,message:"Thank you. Your review has been received."},201);
    const name=safeText(input.name,70),review=safeText(input.text,1200),rating=Number(input.rating);
    const avatar=String(input.avatar||"");
    if(name.length<2||review.length<8||!Number.isInteger(rating)||rating<1||rating>5)return json({error:"Please add your name, a review of at least 8 characters and a star rating."},400);
    if(avatar&&(avatar.length>460000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)))return json({error:"The profile photo is invalid or too large. Choose a smaller image."},400);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown",key="review:"+ip,window=Math.floor(Date.now()/3600000);
    const limit=await env.DB.prepare("SELECT attempts,window_started_at FROM rate_limits WHERE key=?").bind(key).first();
    if(limit&&limit.window_started_at===window&&limit.attempts>=4)return json({error:"You have submitted several reviews recently. Please try again later."},429);
    await env.DB.prepare("INSERT INTO rate_limits(key,attempts,window_started_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started_at=excluded.window_started_at THEN attempts+1 ELSE 1 END,window_started_at=excluded.window_started_at").bind(key,window).run();
    const rid=id("rev"),stamp=now(),data={name,avatar,rating,text:review,role:"Customer"};
    await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(rid,"reviews",name,"pending",JSON.stringify(data),stamp,stamp).run();
    return json({ok:true,message:"Thank you! Your review has been sent for approval."},201);
  }
  // Public website enquiries are stored in the existing D1 leads collection.
  if(route==="enquiries"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB)return json({error:"Enquiry saving is temporarily unavailable. Please use WhatsApp instead."},503);
    const input=await request.json().catch(()=>({}));
    // Quietly accept bot submissions without storing them.
    if(safeText(input.company_website,200))return json({ok:true,message:"Thank you. Your enquiry has been received."},201);
    const name=safeText(input.name,120),email=safeText(input.email,254).toLowerCase(),phone=safeText(input.phone,50);
    const business=safeText(input.business,140),service=safeText(input.service,140)||"General enquiry",message=safeText(input.message,3000);
    const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if(name.length<2||!email||!validEmail||phone&&phone.replace(/\D/g,"").length<7||message.length<8)
      return json({error:"Please enter your name, a valid email address, and a little more detail about what you need."},400);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown",key="lead:"+ip,window=Math.floor(Date.now()/3600000);
    const limit=await env.DB.prepare("SELECT attempts,window_started_at FROM rate_limits WHERE key=?").bind(key).first();
    if(limit&&limit.window_started_at===window&&limit.attempts>=6)return json({error:"Too many enquiries were submitted from this connection. Please try again later or contact us on WhatsApp."},429);
    await env.DB.prepare("INSERT INTO rate_limits(key,attempts,window_started_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started_at=excluded.window_started_at THEN attempts+1 ELSE 1 END,window_started_at=excluded.window_started_at").bind(key,window).run();
    const stamp=now(),leadId=id("lead");
    const source={
      channel:safeText(input.utm_medium,100)||(safeText(input.referrer,500)?"referral":"direct"),
      source:safeText(input.utm_source,120)||(safeText(input.referrer,500)?"referral":"direct"),
      campaign:safeText(input.utm_campaign,160),
      content:safeText(input.utm_content,160),
      term:safeText(input.utm_term,160),
      referrer:safeText(input.referrer,500),
      landing_page:safeText(input.landing_page,500),
      entry_point:safeText(input.entry_point,100)||"contact_form"
    };
    const serviceImage=safeText(input.service_image,1000),servicePrice=safeText(input.service_price,160),serviceDescription=safeText(input.service_description,5000),serviceFeatures=Array.isArray(input.service_features)?input.service_features.slice(0,12).map(x=>safeText(x,240)).filter(Boolean):[],serviceGallery=Array.isArray(input.service_gallery)?input.service_gallery.slice(0,6).map(x=>safeText(x,1000)).filter(x=>/^https:\/\//i.test(x)):[];
    let data={name,email,phone,business,service,service_id:safeText(input.service_id,120),service_image:/^https:\/\//i.test(serviceImage)?serviceImage:"",service_price:servicePrice,service_description:serviceDescription,service_features:serviceFeatures,service_gallery:serviceGallery,message,status:"new",assigned_to:"",next_follow_up:"",source,submitted_at:stamp};
    let customerId="",identityReview=false;
    if(email||phone){
      const existing=await env.DB.prepare("SELECT id,data_json FROM records WHERE collection='clients' ORDER BY updated_at DESC LIMIT 1000").all();
      const matches=new Map();
      for(const row of existing.results||[]){const customer=parse(row.data_json,{}),emailMatch=!!email&&customerEmailKey(customer.email)===customerEmailKey(email),phoneMatch=!!phone&&customerPhoneKey(customer.phone)===customerPhoneKey(phone);if(emailMatch||phoneMatch)matches.set(row.id,row);}
      if(matches.size===1)customerId=[...matches.keys()][0];
      else if(matches.size===0){
        customerId=id("cli");
        const customerData={name,business,email,phone,source:source.source||"Website",lead_id:leadId,service,created_at:stamp};
        await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'clients',?,'active',?,?,?,?)").bind(customerId,name,JSON.stringify(customerData),customerId,stamp,stamp).run();
      }else identityReview=true;
    }
    data={...data,customer_id:customerId,identity_review_required:identityReview};
    const title=safeText(name+" — "+service,180);
    await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'leads',?,'new',?,?,?,?)")
      .bind(leadId,title,JSON.stringify(data),customerId,stamp,stamp).run();
    await audit(env.DB,"public","lead.created","leads",leadId,title);
    // Notifications are supplementary; a missing optional notifications table must not lose the lead.
    try{await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'staff','','',?,?,?,?)")
      .bind(id("ntf"),"New website enquiry",name+" · "+service,"/command-center.html#clients",stamp).run();}catch{}
    // A verified email link securely activates a customer workspace and attaches this enquiry.
    let accountActivationSent=false,accountActivationMessage="";
    if(env.AUTH_SECRET&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){
      try{
        let account=await env.DB.prepare("SELECT id,status FROM client_accounts WHERE email=?").bind(email).first();
        if(!account){
          const randomSecret=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
          const accountId=id("client"),passwordHash=await hashPassword(randomSecret);
          try{
            await env.DB.prepare("INSERT INTO client_accounts(id,full_name,email,phone,password_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,'pending',?,?)").bind(accountId,name,email,phone,passwordHash,stamp,stamp).run();
            account={id:accountId,status:"pending"};
          }catch(e){
            if(!/unique|constraint/i.test(e.message))throw e;
            account=await env.DB.prepare("SELECT id,status FROM client_accounts WHERE email=?").bind(email).first();
          }
        }
        if(account&&(account.status==="active"||account.status==="pending")){
          const activationToken=await signSession({role:"client_activation",clientId:account.id,leadId,email,needsPassword:account.status!=="active",exp:Date.now()+30*60*1000},env.AUTH_SECRET);
          const activationUrl=new URL("/client-activate.html",request.url);activationUrl.searchParams.set("token",activationToken);
          const firstName=name.split(/\s+/)[0];
          const serviceHtml=safeText(service,140).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
          await sendBrevoEmail(env,{to:email,subject:"Your AEmet workspace is ready to activate",htmlContent:'<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#142a43"><div style="background:#071629;padding:24px;border-radius:14px 14px 0 0;color:#fff"><strong style="font-size:20px">AEmet Systems</strong><div style="color:#9bc8ec;font-size:12px;margin-top:5px">YOUR DIGITAL WORKSPACE</div></div><div style="padding:26px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 14px 14px"><h2 style="margin:0 0 12px">Hello '+firstName.replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]))+',</h2><p>We have received your '+serviceHtml+' enquiry. We have also prepared your free AEmet workspace so you can keep your requests, project updates and conversations together.</p><p style="margin:24px 0"><a href="'+activationUrl.toString()+'" style="display:inline-block;background:#1769d2;color:#fff;text-decoration:none;padding:14px 20px;border-radius:9px;font-weight:bold">Activate my workspace</a></p><p style="font-size:13px;color:#64748b">This secure link expires in 30 minutes. If you did not request this, you can ignore this email.</p><p style="font-size:12px;color:#64748b">AEmet Systems · Lusaka, Zambia</p></div></div>',textContent:"Hello "+firstName+",\n\nWe received your "+service+" enquiry and prepared your free AEmet workspace. Activate it using this secure link (expires in 30 minutes):\n"+activationUrl.toString()+"\n\nAEmet Systems"});
          accountActivationSent=true;
        }
      }catch(e){accountActivationMessage="Your enquiry is saved, but we could not send the workspace activation email. AEmet can still follow up.";try{await audit(env.DB,"system","client.activation_email_failed","leads",leadId,e.message);}catch{}}
    }else accountActivationMessage="Your enquiry is saved. Workspace activation email is temporarily unavailable; AEmet will follow up.";
    if(env.LEAD_NOTIFY_EMAIL&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){
      try{await sendBrevoEmail(env,{to:env.LEAD_NOTIFY_EMAIL,subject:"New AEmet enquiry: "+title,textContent:"Name: "+name+"\nService: "+service+"\nPhone: "+phone+"\nEmail: "+email+"\nBusiness: "+business+"\nService image: "+data.service_image+"\nService price: "+servicePrice+"\nService details: "+serviceDescription+"\nMessage: "+message+"\nSource: "+source.source+" / "+source.channel+"\nCampaign: "+source.campaign});}
      catch(e){try{await audit(env.DB,"system","notification.failed","leads",leadId,e.message);}catch{}}
    }
    return json({ok:true,message:accountActivationSent?"Your enquiry is in. Check your email for a secure link to activate your free AEmet workspace.":(accountActivationMessage||"Your enquiry has been received. AEmet Systems will contact you soon."),accountActivationSent,accountActivationMessage,id:leadId},201);
  }
  // Public email verification activates a customer account and imports the enquiry into their workspace.
  if(route==="client/activate"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB||!env.AUTH_SECRET)return json({error:"Workspace activation is temporarily unavailable."},503);
    const input=await request.json().catch(()=>({})),token=String(input.token||""),claims=await verifySession(token,env.AUTH_SECRET);
    if(!claims||claims.role!=="client_activation"||!claims.clientId||!claims.leadId||!claims.email)return json({error:"This activation link is invalid or has expired. Please submit your enquiry again or contact AEmet."},400);
    const account=await env.DB.prepare("SELECT id,full_name,email,phone,status,customer_id FROM client_accounts WHERE id=? AND email=?").bind(claims.clientId,claims.email).first();
    if(!account||!["active","pending"].includes(account.status))return json({error:"This customer account is unavailable. Please contact AEmet Systems."},404);
    if(account.status==="pending"){
      const password=String(input.password||"");
      if(password.length<10||password.length>128)return json({error:"Create a password with at least 10 characters."},400);
      const passwordHash=await hashPassword(password);
      await env.DB.prepare("UPDATE client_accounts SET password_hash=?,status='active',updated_at=? WHERE id=? AND status='pending'").bind(passwordHash,now(),account.id).run();
    }
    const lead=await env.DB.prepare("SELECT id,data_json,customer_id FROM records WHERE id=? AND collection='leads'").bind(claims.leadId).first();
    if(!lead)return json({error:"Your enquiry could not be found. Please contact AEmet Systems."},404);
    const data=parse(lead.data_json,{});
    if(String(data.email||"").toLowerCase()!==account.email.toLowerCase())return json({error:"The activation link does not match this enquiry."},403);
    if(lead.customer_id&&!account.customer_id)await env.DB.prepare("UPDATE client_accounts SET customer_id=?,updated_at=? WHERE id=? AND customer_id=''").bind(lead.customer_id,now(),account.id).run();
    if(lead.customer_id&&account.customer_id&&lead.customer_id!==account.customer_id)data.identity_review_required=true;
    data.customer_id=lead.customer_id||account.customer_id||data.customer_id||"";
    if(data.client_id!==account.id){
      const requestId=id("req"),stamp=now(),subject="Quotation enquiry: "+safeText(data.service,140);
      await env.DB.prepare("INSERT INTO client_requests(id,client_id,subject,message,request_type,service_id,service_name,service_image,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?, 'open',?,?)").bind(requestId,account.id,subject,safeText(data.message,3000),"service",safeText(data.service_id,100),safeText(data.service,140),safeText(data.service_image,1000),stamp,stamp).run();
      await env.DB.prepare("INSERT INTO client_request_messages(id,request_id,sender_role,sender_name,message,created_at) VALUES(?,?,'client',?,?,?)").bind(id("msg"),requestId,account.full_name,safeText(data.message,3000),stamp).run();
      data.client_id=account.id;data.client_request_id=requestId;data.account_linked_at=stamp;
      await env.DB.prepare("UPDATE records SET data_json=?,customer_id=CASE WHEN customer_id='' THEN ? ELSE customer_id END,updated_at=? WHERE id=? AND collection='leads'").bind(JSON.stringify(data),data.customer_id||"",stamp,lead.id).run();
      try{await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'staff','',?,?,?,?,?)").bind(id("ntf"),requestId,"New verified quotation request",account.full_name+" · "+subject,"/command-center.html#clients",stamp).run();}catch{}
    }
    const tokenSession=await signSession({id:account.id,email:account.email,role:"client",exp:Date.now()+30*24*60*60*1000},env.AUTH_SECRET);
    return json({ok:true,message:"Your AEmet workspace is active. Opening your dashboard…"},200,{"set-cookie":cookie("aemet_client_session",tokenSession,2592000)});
  }
  // Public customer account creation and sign-in and sign-in. These routes never use the staff session.
  if(route==="client/register"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB||!env.AUTH_SECRET)return json({error:"Client accounts are not configured yet. Please try again later."},503);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown",key="client-register:"+ip,time=Math.floor(Date.now()/3600000);
    const rate=await env.DB.prepare("SELECT attempts,window_started_at FROM rate_limits WHERE key=?").bind(key).first();
    if(rate&&rate.window_started_at===time&&rate.attempts>=5)return json({error:"Too many registration attempts. Please try again later."},429);
    await env.DB.prepare("INSERT INTO rate_limits(key,attempts,window_started_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started_at=excluded.window_started_at THEN attempts+1 ELSE 1 END,window_started_at=excluded.window_started_at").bind(key,time).run();
    const input=await request.json().catch(()=>({}));
    const fullName=safeText(input.fullName,100),email=safeText(input.email,254).toLowerCase(),phone=safeText(input.phone,40),password=String(input.password||"");
    if(fullName.length<2||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Enter your name and a valid email address."},400);
    if(phone.replace(/\D/g,"").length<7)return json({error:"Enter a valid phone number so AEmet can contact you."},400);
    if(password.length<10||password.length>128)return json({error:"Your password must be at least 10 characters."},400);
    const existing=await env.DB.prepare("SELECT id FROM client_accounts WHERE email=?").bind(email).first();
    if(existing)return json({error:"An account with this email already exists. Sign in instead."},409);
    const stamp=now(),accountId=id("client"),passwordHash=await hashPassword(password);
    const roomId=id("cli"),roomData={name:fullName,email,phone,business:"",source:"Portal registration",portal_account_id:accountId,created_at:stamp};
    try{
      await env.DB.batch([
        env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'clients',?,'active',?,?,?,?)").bind(roomId,fullName,JSON.stringify(roomData),roomId,stamp,stamp),
        env.DB.prepare("INSERT INTO client_accounts(id,full_name,email,phone,password_hash,status,customer_id,created_at,updated_at) VALUES(?,?,?,?,?,'active',?,?,?)").bind(accountId,fullName,email,phone,passwordHash,roomId,stamp,stamp)
      ]);
    }catch(e){if(/unique|constraint/i.test(e.message))return json({error:"An account with this email already exists. Sign in instead."},409);throw e;}
    const token=await signSession({id:accountId,email,role:"client",exp:Date.now()+30*24*60*60*1000},env.AUTH_SECRET);
    return json({ok:true,user:{id:accountId,fullName,email,phone,role:"client"}},201,{"set-cookie":cookie("aemet_client_session",token,2592000)});
  }
  if(route==="client/login"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB||!env.AUTH_SECRET)return json({error:"Client sign-in is temporarily unavailable."},503);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown",key="client-login:"+ip,time=Math.floor(Date.now()/60000);
    const rate=await env.DB.prepare("SELECT attempts,window_started_at FROM rate_limits WHERE key=?").bind(key).first();
    if(rate&&rate.window_started_at===time&&rate.attempts>=8)return json({error:"Too many sign-in attempts. Wait one minute and try again."},429);
    await env.DB.prepare("INSERT INTO rate_limits(key,attempts,window_started_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started_at=excluded.window_started_at THEN attempts+1 ELSE 1 END,window_started_at=excluded.window_started_at").bind(key,time).run();
    const input=await request.json().catch(()=>({})),email=safeText(input.email,254).toLowerCase(),password=String(input.password||"");
    const account=await env.DB.prepare("SELECT id,full_name,email,phone,password_hash,status FROM client_accounts WHERE email=?").bind(email).first();
    if(!account||account.status!=="active"||!await verifyPassword(password,account.password_hash))return json({error:"Email or password is incorrect."},401);
    await env.DB.prepare("DELETE FROM rate_limits WHERE key=?").bind(key).run();
    await env.DB.prepare("UPDATE client_accounts SET last_login_at=?,updated_at=? WHERE id=?").bind(now(),now(),account.id).run();
    const token=await signSession({id:account.id,email:account.email,role:"client",exp:Date.now()+30*24*60*60*1000},env.AUTH_SECRET);
    return json({ok:true,user:{id:account.id,fullName:account.full_name,email:account.email,phone:account.phone,role:"client"}},200,{"set-cookie":cookie("aemet_client_session",token,2592000)});
  }
  if(route==="client/logout"&&method==="POST"){
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    return json({ok:true},200,{"set-cookie":clearCookie("aemet_client_session")});
  }
  if(route==="health"&&method==="GET") return json({ok:true,service:"AEmet Command Centre API",time:now(),database:!!env.DB,media:"github-uploads",authConfigured:!!(env.AUTH_SECRET&&env.ADMIN_PASSWORD),clientActivationConfigured:!!(env.DB&&env.AUTH_SECRET&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS),githubConfigured:!!(env.GITHUB_FINE_GRAINED_TOKEN||(env.GITHUB_APP_ID&&env.GITHUB_INSTALLATION_ID&&env.GITHUB_APP_PRIVATE_KEY))});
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
  // Customer-only API. Ownership is always checked against the authenticated account ID.
  if(route.startsWith("client/")){
    const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_client_session="))?.slice("aemet_client_session=".length);
    const client=context.data?.client||await verifySession(token,env.AUTH_SECRET);
    if(!client||client.role!=="client"||!client.id)return json({error:"Please sign in to your client account.",code:"CLIENT_AUTH_REQUIRED"},401);
    if(!env.DB)return json({error:"Client portal database is unavailable."},503);
    if(["POST","PUT","PATCH","DELETE"].includes(method)&&!originOK(request))return json({error:"Invalid request origin."},403);
    const account=await env.DB.prepare("SELECT id,full_name,email,phone,avatar_url,status,created_at,last_login_at FROM client_accounts WHERE id=?").bind(client.id).first();
    if(!account||account.status!=="active")return json({error:"This account is not active."},403,{"set-cookie":clearCookie("aemet_client_session")});
    if(route==="client/notifications"&&method==="GET"){const rows=await env.DB.prepare("SELECT id,request_id,title,body,href,created_at,read_at FROM client_notifications WHERE audience='client' AND recipient_id=? ORDER BY created_at DESC LIMIT 30").bind(account.id).all();const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM client_notifications WHERE audience='client' AND recipient_id=? AND read_at=''").bind(account.id).first();return json({items:rows.results||[],unreadCount:Number(count?.total||0)});}
    if(route==="client/notifications/read"&&method==="POST"){const input=await request.json().catch(()=>({})),nid=safeText(input.id,100),stamp=now();if(nid)await env.DB.prepare("UPDATE client_notifications SET read_at=? WHERE id=? AND audience='client' AND recipient_id=? AND read_at=''").bind(stamp,nid,account.id).run();else await env.DB.prepare("UPDATE client_notifications SET read_at=? WHERE audience='client' AND recipient_id=? AND read_at=''").bind(stamp,account.id).run();return json({ok:true});}
    if(route==="client/me"&&method==="GET")return json({user:{id:account.id,fullName:account.full_name,email:account.email,phone:account.phone,avatarUrl:account.avatar_url||"",createdAt:account.created_at,lastLoginAt:account.last_login_at}});
    if(route==="client/password"&&method==="PUT"){
      const input=await request.json().catch(()=>({})),currentPassword=String(input.currentPassword||""),newPassword=String(input.newPassword||"");
      const stored=await env.DB.prepare("SELECT password_hash FROM client_accounts WHERE id=?").bind(account.id).first();
      if(!stored||!await verifyPassword(currentPassword,stored.password_hash))return json({error:"Your current password is incorrect."},401);
      if(newPassword.length<10||newPassword.length>128)return json({error:"Your new password must be at least 10 characters."},400);
      const passwordHash=await hashPassword(newPassword);
      await env.DB.prepare("UPDATE client_accounts SET password_hash=?,updated_at=? WHERE id=?").bind(passwordHash,now(),account.id).run();
      return json({ok:true,message:"Password updated successfully."});
    }
    if(route==="client/profile"&&method==="PUT"){
      const input=await request.json().catch(()=>({})),fullName=safeText(input.fullName,100),phone=safeText(input.phone,40),avatarUrl=String(input.avatarUrl||"");
      if(fullName.length<2)return json({error:"Please enter your full name."},400);
      if(avatarUrl&&(avatarUrl.length>750000||!/^data:image[/](webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarUrl)))return json({error:"Choose a valid profile image under 550 KB."},400);
      await env.DB.prepare("UPDATE client_accounts SET full_name=?,phone=?,avatar_url=?,updated_at=? WHERE id=?").bind(fullName,phone,avatarUrl,now(),account.id).run();
      return json({ok:true,user:{id:account.id,fullName,email:account.email,phone,avatarUrl}});
    }
    if(route==="client/services"&&method==="GET"){
      try{const content=await contentRead(env);const services=(Array.isArray(content.data.services)?content.data.services:[]).filter(s=>s&&s.published!==false).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(s=>({id:s.id,title:s.title,description:s.description,price:s.price,image:s.image,badge:s.badge,deliveryTime:s.delivery_time,features:s.features||[]}));let articles=[];try{const articleFile=await githubRequest(env,"/contents/articles.json?ref=main");const articleData=JSON.parse(decodeBase64(articleFile.content));articles=(articleData.articles||[]).filter(a=>a.published!==false).slice(0,3).map(a=>({id:a.id,title:a.title,category:a.category,date:a.date,excerpt:a.excerpt,image:a.image,url:"/share/article/"+encodeURIComponent(a.id)}));}catch{}return json({items:services,contact:{phone:content.data.site?.phone||"",whatsapp:content.data.site?.whatsapp||"",email:content.data.site?.email||"",location:content.data.site?.location||""},articles});}catch(e){return json({error:"AEmet services are temporarily unavailable: "+e.message},503);}
    }
    if(route==="client/sites"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT id,name,url,status,description,preview_image,created_at,updated_at,analytics_property_id FROM client_sites WHERE client_id=? ORDER BY updated_at DESC").bind(account.id).all();
      return json({items:rows.results||[]});
    }
    if(route==="client/service-pages"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT id,service_key,title,icon,description,status,project_status,payment_status,project_url,preview_image,discoverable_url,created_at,updated_at FROM client_service_pages WHERE client_id=? AND status='active' ORDER BY updated_at DESC").bind(account.id).all();
      const items=rows.results||[];
      for(const page of items){const d=await env.DB.prepare("SELECT id,title,description,link_url,file_url,kind,created_at,updated_at FROM client_deliverables WHERE service_page_id=? ORDER BY created_at DESC").bind(page.id).all();page.deliverables=d.results||[];}
      return json({items});
    }
    if(route==="client/requests"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT id,subject,message,request_type,service_id,service_name,service_image,status,created_at,updated_at FROM client_requests WHERE client_id=? ORDER BY updated_at DESC LIMIT 100").bind(account.id).all();
      const items=rows.results||[];for(const item of items){const last=await env.DB.prepare("SELECT sender_role,message,created_at FROM client_request_messages WHERE request_id=? ORDER BY created_at DESC LIMIT 1").bind(item.id).first();item.last_message=last||null;}
      return json({items});
    }
    if(route==="client/requests"&&method==="POST"){
      if(String(account.phone||"").replace(/\D/g,"").length<7)return json({error:"Add your phone number to your profile before sending a request.",code:"PHONE_REQUIRED"},409);
      const input=await request.json().catch(()=>({})),subject=safeText(input.subject,140),message=safeText(input.message,3000),type=["support","update","billing","other","service"].includes(input.type)?input.type:"support";
      if(subject.length<3||message.length<10)return json({error:"Add a subject and a message of at least 10 characters."},400);
      let serviceId="",serviceName="",serviceImage="";
      if(type==="service"){serviceId=safeText(input.serviceId,100);try{const content=await contentRead(env),service=(content.data.services||[]).find(s=>s.id===serviceId&&s.published!==false);if(!service)return json({error:"Please choose an available AEmet service."},400);serviceName=safeText(service.title,140);serviceImage=safeText(service.image,1000);}catch{return json({error:"The service catalogue is unavailable. Please try again."},503);}}
      const rid=id("req"),stamp=now();
      await env.DB.prepare("INSERT INTO client_requests(id,client_id,subject,message,request_type,service_id,service_name,service_image,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?, 'open',?,?)").bind(rid,account.id,subject,message,type,serviceId,serviceName,serviceImage,stamp,stamp).run();
      await env.DB.prepare("INSERT INTO client_request_messages(id,request_id,sender_role,sender_name,message,created_at) VALUES(?,?,'client',?,?,?)").bind(id("msg"),rid,account.full_name,message,stamp).run();
      await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'staff','',?,?,?,?,?)").bind(id("ntf"),rid,"New client request",account.full_name+" · "+subject,"/command-center.html#clients",stamp).run();
      if(env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){
        try{await sendBrevoEmail(env,{to:env.LEAD_NOTIFY_EMAIL||env.EMAIL_FROM_ADDRESS,subject:"AEmet "+(type==="service"?"service enquiry":"client request")+": "+subject,textContent:["Client: "+account.full_name+" ("+account.email+")","Phone: "+account.phone,"Type: "+type,serviceName?"Service: "+serviceName:"","",message].join("\n")});}
        catch(e){await audit(env.DB,"system","client.request.notification_failed","client_requests",rid,e.message);}
      }
      return json({ok:true,item:{id:rid,subject,message,request_type:type,service_id:serviceId,service_name:serviceName,service_image:serviceImage,status:"open",created_at:stamp}},201);
    }
    const clientRequestMatch=route.match(/^client\/requests\/([^/]+)\/messages$/);
    if(clientRequestMatch){
      const requestId=clientRequestMatch[1],owned=await env.DB.prepare("SELECT id FROM client_requests WHERE id=? AND client_id=?").bind(requestId,account.id).first();
      if(!owned)return json({error:"Request not found."},404);
      if(method==="GET"){const rows=await env.DB.prepare("SELECT id,sender_role,sender_name,message,created_at FROM client_request_messages WHERE request_id=? ORDER BY created_at ASC").bind(requestId).all();return json({items:rows.results||[]});}
      if(method==="POST"){const input=await request.json().catch(()=>({})),message=safeText(input.message,3000);if(message.length<2)return json({error:"Write a message first."},400);const stamp=now();await env.DB.prepare("INSERT INTO client_request_messages(id,request_id,sender_role,sender_name,message,created_at) VALUES(?,?,'client',?,?,?)").bind(id("msg"),requestId,account.full_name,message,stamp).run();await env.DB.prepare("UPDATE client_requests SET updated_at=? WHERE id=?").bind(stamp,requestId).run();await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'staff','',?,?,?,?,?)").bind(id("ntf"),requestId,"New client message",account.full_name+" sent a message","/command-center.html#clients",stamp).run();if(env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){try{await sendBrevoEmail(env,{to:env.LEAD_NOTIFY_EMAIL||env.EMAIL_FROM_ADDRESS,subject:"New client message: "+requestId,textContent:account.full_name+" ("+account.email+") sent a new message:\\n\\n"+message});}catch(e){await audit(env.DB,"system","client.message.notification_failed","client_requests",requestId,e.message);}}return json({ok:true});}
    }
    if(parts.length===4&&parts[1]==="sites"&&parts[3]==="analytics"&&method==="GET"){
      const site=await env.DB.prepare("SELECT id,name,analytics_property_id FROM client_sites WHERE id=? AND client_id=?").bind(parts[2],account.id).first();
      if(!site)return json({error:"Website not found."},404);
      if(!site.analytics_property_id)return json({connected:false,message:"Analytics has not been connected to this website yet.",analytics:null});
      try{return json({connected:true,analytics:await googleAnalyticsReport(env,"30d",site.analytics_property_id)});}
      catch(e){return json({connected:false,message:"Analytics is configured but could not be retrieved: "+e.message,analytics:null},503);}
    }
    return json({error:"Client API route not found."},404);
  }
  // Staff-only client management. This uses the existing owner/staff session, never the customer cookie.
  if(route.startsWith("client-admin/")){
    const staff=await getSession(request,env);
    if(!staff||staff.role!=="owner")return json({error:"Staff authentication required."},401);
    if(!env.DB)return json({error:"Database binding DB is not configured."},503);
    if(["POST","PUT","PATCH","DELETE"].includes(method)&&!originOK(request))return json({error:"Invalid request origin."},403);
    if(route==="client-admin/customer-identity-status"&&method==="GET"){
      const [recordInfo,accountInfo]=await Promise.all([env.DB.prepare("PRAGMA table_info(records)").all(),env.DB.prepare("PRAGMA table_info(client_accounts)").all()]);
      const recordColumns=(recordInfo.results||[]).map(x=>x.name),accountColumns=(accountInfo.results||[]).map(x=>x.name);
      const missing=[...(!recordColumns.includes("customer_id")?["records.customer_id"]:[]),...(!accountColumns.includes("customer_id")?["client_accounts.customer_id"]:[])];
      return json({ready:missing.length===0,missing,recordCustomerId:recordColumns.includes("customer_id"),accountCustomerId:accountColumns.includes("customer_id")});
    }
    if(route==="client-admin/services"&&method==="GET"){try{const content=await contentRead(env);const items=(Array.isArray(content.data.services)?content.data.services:[]).filter(s=>s&&s.published!==false).sort((x,y)=>(x.sort_order||0)-(y.sort_order||0)).map(s=>({id:s.id,title:s.title,price:s.price,description:s.description||"",image:s.image||s.image_url||s.cover_image||(Array.isArray(s.gallery)?s.gallery[0]:"")||""}));return json({items});}catch(e){return json({error:"Service catalogue unavailable: "+e.message},503);}}
    if(route==="client-admin/notifications"&&method==="GET"){const rows=await env.DB.prepare("SELECT id,request_id,title,body,href,created_at,read_at FROM client_notifications WHERE audience='staff' AND recipient_id='' ORDER BY created_at DESC LIMIT 40").all();const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM client_notifications WHERE audience='staff' AND recipient_id='' AND read_at=''").first();return json({items:rows.results||[],unreadCount:Number(count?.total||0)});}
    if(route==="client-admin/notifications/read"&&method==="POST"){const input=await request.json().catch(()=>({})),nid=safeText(input.id,100),stamp=now();if(nid)await env.DB.prepare("UPDATE client_notifications SET read_at=? WHERE id=? AND audience='staff' AND recipient_id='' AND read_at=''").bind(stamp,nid).run();else await env.DB.prepare("UPDATE client_notifications SET read_at=? WHERE audience='staff' AND recipient_id='' AND read_at=''").bind(stamp).run();return json({ok:true});}
    if(route==="client-admin/upload"&&method==="POST"){const input=await request.json().catch(()=>({})),dataUrl=String(input.dataUrl||""),original=safeText(input.filename,140),match=dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/);if(!match||dataUrl.length>7000000)return json({error:"Choose a JPG, PNG or WebP image smaller than 5 MB."},400);const mime=match[1],base64=match[2],ext=mime==="image/jpeg"?"jpg":mime.split("/")[1],stem=(original.replace(/\.[^.]+$/,"").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-|-$/g,"").slice(0,55)||"client-design"),filename=stem+"-"+id("asset")+"."+ext,path="uploads/client-work/"+filename;try{await githubRequest(env,"/contents/"+path,{method:"PUT",body:JSON.stringify({message:"Upload client project artwork: "+filename,content:base64,branch:"main"})});}catch(e){return json({error:"Image upload failed: "+e.message},502);}return json({ok:true,url:"https://aemetsys.pages.dev/"+path,filename},201);}
    const staffMessagesMatch=route.match(/^client-admin\/requests\/([^/]+)\/messages$/);
    if(staffMessagesMatch){
      const requestId=staffMessagesMatch[1],row=await env.DB.prepare("SELECT r.id,r.subject,a.id AS client_id,a.full_name,a.email FROM client_requests r JOIN client_accounts a ON a.id=r.client_id WHERE r.id=?").bind(requestId).first();
      if(!row)return json({error:"Request not found."},404);
      if(method==="GET"){const rows=await env.DB.prepare("SELECT id,sender_role,sender_name,message,created_at FROM client_request_messages WHERE request_id=? ORDER BY created_at ASC").bind(requestId).all();return json({items:rows.results||[]});}
      if(method==="POST"){const input=await request.json().catch(()=>({})),message=safeText(input.message,3000);if(message.length<2)return json({error:"Write a reply first."},400);const stamp=now();await env.DB.prepare("INSERT INTO client_request_messages(id,request_id,sender_role,sender_name,message,created_at) VALUES(?,?,'staff',?,?,?)").bind(id("msg"),requestId,staff.email||"AEmet Systems",message,stamp).run();await env.DB.prepare("UPDATE client_requests SET updated_at=?,status=CASE WHEN status='open' THEN 'in_progress' ELSE status END WHERE id=?").bind(stamp,requestId).run();await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'client',?,?,?,?,?,?)").bind(id("ntf"),row.client_id,requestId,"AEmet replied to your request",message.slice(0,180),"/client-dashboard.html#requests",stamp).run();if(env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){try{const htmlEscape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));const logo="https://i.ibb.co/q3tBYPWT/IMG-20261127-WA2531.jpg";const replyHtml=htmlEscape(message).replace(/\\n/g,"<br>");await sendBrevoEmail(env,{to:row.email,subject:"AEmet Systems replied to your request",textContent:"Hello "+row.full_name+",\\n\\nAEmet Systems has replied to your request: "+row.subject+"\\n\\n"+message+"\\n\\nSign in to your dashboard to continue the conversation.",htmlContent:'<div style="margin:0;padding:28px 12px;background:#f3f7fb;font-family:Arial,sans-serif;color:#233b55"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #dce7f1;border-radius:14px;overflow:hidden"><div style="padding:22px 24px;background:#102b49;color:#fff"><img src="'+logo+'" alt="AEmet Systems" width="48" height="48" style="display:block;width:48px;height:48px;object-fit:cover;border-radius:10px;margin-bottom:12px"><div style="font-size:18px;font-weight:700">AEmet Systems</div><div style="font-size:12px;color:#c5d9ec;margin-top:4px">Official client support response</div></div><div style="padding:24px"><p>Hello '+htmlEscape(row.full_name)+',</p><p>Our team has replied to your request <strong>'+htmlEscape(row.subject)+'</strong>.</p><div style="padding:16px;border:1px solid #d9e7f4;border-radius:10px;background:#f4f9ff;line-height:1.7">'+replyHtml+'</div><p style="margin:22px 0"><a href="https://aemetsys.pages.dev/client-dashboard.html" style="display:inline-block;padding:12px 18px;background:#1769c2;color:#fff;text-decoration:none;border-radius:8px;font-weight:700">Open your client dashboard</a></p><p style="font-size:12px;color:#718399">You can continue the conversation securely in your AEmet client dashboard.</p></div></div><p style="max-width:560px;margin:14px auto;color:#8191a2;font-size:11px;text-align:center">AEmet Systems · Technology that moves ideas and businesses forward.</p></div>'});}catch(e){await audit(env.DB,"system","client.reply.email_failed","client_requests",requestId,e.message);}}await audit(env.DB,staff.email,"client.request.reply","client_requests",requestId,"Sent a reply to "+row.email);return json({ok:true});}
    }
    if(route==="client-admin/requests"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT r.id,r.client_id,r.subject,r.message,r.request_type,r.service_id,r.service_name,r.service_image,r.status,r.created_at,r.updated_at,a.full_name,a.email,a.phone FROM client_requests r JOIN client_accounts a ON a.id=r.client_id ORDER BY r.updated_at DESC LIMIT 500").all();
      return json({items:rows.results||[]});
    }
    const requestMatch=route.split("/");
    if(requestMatch.length===3&&requestMatch[0]==="client-admin"&&requestMatch[1]==="requests"&&method==="PUT"){
      const requestId=requestMatch[2],input=await request.json().catch(()=>({}));
      if(!["open","in_progress","resolved","closed"].includes(input.status))return json({error:"Choose a valid request status."},400);
      const row=await env.DB.prepare("SELECT r.id,r.subject,r.status,a.id AS client_id FROM client_requests r JOIN client_accounts a ON a.id=r.client_id WHERE r.id=?").bind(requestId).first();
      if(!row)return json({error:"Request not found."},404);
      if(row.status===input.status)return json({ok:true,unchanged:true,status:row.status});
      const stamp=now(),status=input.status;
      await env.DB.prepare("UPDATE client_requests SET status=?,updated_at=? WHERE id=?").bind(status,stamp,requestId).run();
      const labels={open:"Open",in_progress:"In progress",resolved:"Resolved",closed:"Closed"};
      await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'client',?,?,?,?,?,?)").bind(id("ntf"),row.client_id,requestId,"Request status updated", "Your request “"+row.subject+"” is now "+labels[status].toLowerCase()+".","/client-dashboard.html#requests",stamp).run();
      await audit(env.DB,staff.email,"client.request.status","client_requests",requestId,"Changed request status from "+row.status+" to "+status);
      return json({ok:true,status,notified:true});
    }
    if(route==="client-admin/service-pages"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT p.id,p.client_id,p.service_key,p.title,p.icon,p.description,p.status,p.project_status,p.payment_status,p.project_url,p.preview_image,p.discoverable_url,p.created_at,p.updated_at,a.full_name,a.email,a.phone,(SELECT COUNT(*) FROM client_deliverables d WHERE d.service_page_id=p.id) AS deliverable_count FROM client_service_pages p JOIN client_accounts a ON a.id=p.client_id ORDER BY p.updated_at DESC LIMIT 500").all();
      const state=await env.DB.prepare("SELECT value_json FROM workspace_settings WHERE key='portfolio_publication'").first();
      const published=parse(state?.value_json,{});
      return json({items:(rows.results||[]).map(p=>({...p,portfolio_published:published[p.id]?1:0}))});
    }
    if(route==="client-admin/service-pages"&&method==="POST"){
      const input=await request.json().catch(()=>({})),clientId=safeText(input.clientId,80),title=safeText(input.title,100),description=safeText(input.description,2000),icon=safeText(input.icon,8)||"✨";
      const key=(safeText(input.key,80)||title.toLowerCase()).normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
      const projectStatus=["waiting_payment","in_production","in_review","completed","on_hold"].includes(input.projectStatus)?input.projectStatus:"in_production";
      const paymentStatus=["unpaid","deposit_paid","part_paid","paid","not_applicable"].includes(input.paymentStatus)?input.paymentStatus:"not_applicable";
      const projectUrl=safeText(input.projectUrl,1000),previewImage=safeText(input.previewImage,1000),discoverableUrl=safeText(input.discoverableUrl,1000);
      if(title.length<2||!key)return json({error:"Enter a project name."},400);
      for(const value of [projectUrl,previewImage,discoverableUrl])if(value){try{const u=new URL(value);if(u.protocol!=="https:")throw new Error();}catch{return json({error:"Project, image and discovery links must use valid HTTPS URLs."},400);}}
      const client=await env.DB.prepare("SELECT id FROM client_accounts WHERE id=? AND status='active'").bind(clientId).first();
      if(!client)return json({error:"Choose an active client account."},400);
      const pid=id("svc"),stamp=now();
      try{await env.DB.prepare("INSERT INTO client_service_pages(id,client_id,service_key,title,icon,description,status,project_status,payment_status,project_url,preview_image,discoverable_url,created_at,updated_at) VALUES(?,?,?,?,?,?,'active',?,?,?,?,?,?,?)").bind(pid,clientId,key,title,icon,description,projectStatus,paymentStatus,projectUrl,previewImage,discoverableUrl,stamp,stamp).run();}
      catch(e){return json({error:"A project with this name or key already exists for this client. "+e.message},409);}
      const assignedClient=await env.DB.prepare("SELECT id,full_name,email FROM client_accounts WHERE id=?").bind(clientId).first();
      const assignedCompleted=projectStatus==="completed";
      await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'client',?,'',?,?,?,?)").bind(id("ntf"),clientId,assignedCompleted?"Your project has been successfully delivered":"A new project has been assigned to you",assignedCompleted?"Success! AEmet Systems has delivered “"+title+"”. Your completed project is ready in your dashboard.":title+" · "+({waiting_payment:"Waiting for payment",in_production:"In progress",in_review:"In progress",completed:"Completed",on_hold:"In progress"}[projectStatus]||"In progress"),"/client-dashboard.html#project="+pid,stamp).run();
      if(assignedClient&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){try{await sendBrevoEmail(env,{to:assignedClient.email,subject:"A new project is available in your AEmet dashboard",textContent:"Hello "+assignedClient.full_name+",\n\nAEmet Systems has assigned a new project to your workspace: "+title+".\n\nSign in to your client dashboard to view the project, progress and shared work."});}catch(e){await audit(env.DB,"system","client.project.notification_failed","client_service_pages",pid,e.message);}}
      await audit(env.DB,staff.email,"client.project.assign","client_service_pages",pid,"Assigned "+title+" to "+clientId+" ("+projectStatus+")");
      return json({ok:true,item:{id:pid,client_id:clientId,service_key:key,title,icon,description,status:"active",project_status:projectStatus,payment_status:paymentStatus,project_url:projectUrl,preview_image:previewImage,discoverable_url:discoverableUrl,created_at:stamp,updated_at:stamp}},201);
    }
    const projectMatch=route.match(/^client-admin\/service-pages\/([^/]+)$/);
    if(projectMatch&&method==="PUT"){
      const input=await request.json().catch(()=>({}));
      const project=await env.DB.prepare("SELECT id,client_id,title,description,project_status,payment_status,project_url,preview_image,service_key FROM client_service_pages WHERE id=?").bind(projectMatch[1]).first();
      if(!project)return json({error:"Project not found."},404);
      const stateRow=await env.DB.prepare("SELECT value_json FROM workspace_settings WHERE key='portfolio_publication'").first();
      const publicationState=parse(stateRow?.value_json,{});
      const requestedStatus=input.status===undefined?null:(input.status==="suspended"?"suspended":"active");
      const manualPortfolio=input.portfolioManual===true&&input.portfolioPublished===true;
      const nextPublished=manualPortfolio?true:(input.portfolioPublished===undefined?(requestedStatus==="suspended"?false:!!publicationState[project.id]):input.portfolioPublished===true);
      const updates=[],values=[];
      if(requestedStatus!==null){updates.push("status=?");values.push(requestedStatus);}
      if(input.title!==undefined){const title=safeText(input.title,100);if(title.length<2)return json({error:"Project name must contain at least 2 characters."},400);updates.push("title=?");values.push(title);}
      if(input.description!==undefined){updates.push("description=?");values.push(safeText(input.description,2000));}
      for(const [field,column] of [["projectUrl","project_url"],["discoverableUrl","discoverable_url"]])if(input[field]!==undefined){const value=safeText(input[field],1000);if(value){try{const u=new URL(value);if(u.protocol!=="https:")throw new Error();}catch{return json({error:"Project and discovery links must be valid HTTPS URLs."},400);}}updates.push(column+"=?");values.push(value);}
      if(input.projectStatus!==undefined){const status=["waiting_payment","in_production","in_review","completed","on_hold"].includes(input.projectStatus)?input.projectStatus:"in_production";updates.push("project_status=?");values.push(status);}
      if(input.paymentStatus!==undefined){const payment=["unpaid","deposit_paid","part_paid","paid","not_applicable"].includes(input.paymentStatus)?input.paymentStatus:"not_applicable";updates.push("payment_status=?");values.push(payment);}
      if(input.previewImage!==undefined){
        const image=safeText(input.previewImage,1000);
        if(image){try{const u=new URL(image);if(u.protocol!=="https:")throw new Error();}catch{return json({error:"Project image must be a valid HTTPS URL."},400);}}
        updates.push("preview_image=?");values.push(image);
      }
      const shouldSync=(input.portfolioPublished!==undefined&&!manualPortfolio)||(input.previewImage!==undefined&&nextPublished)||(requestedStatus==="suspended"&&!!publicationState[project.id]);
      const effectiveProjectStatus=input.projectStatus===undefined?project.project_status:input.projectStatus;
      if(input.portfolioPublished===true&&effectiveProjectStatus!=="completed")return json({error:"Mark the project as Completed before publishing it to the portfolio."},409);
      if(shouldSync){
        if(nextPublished&&!safeText(input.previewImage===undefined?project.preview_image:input.previewImage,1000))return json({error:"Add a project cover image before publishing it to the portfolio."},400);
        try{
          const content=await contentRead(env),data=content.data;
          if(!Array.isArray(data.portfolio))data.portfolio=[];
          const portfolioId="client-project-"+project.id;
          data.portfolio=data.portfolio.filter(item=>item&&item.id!==portfolioId&&item.source_project_id!==project.id);
          if(nextPublished){
            const key=String(project.service_key||"").toLowerCase();
            const category=key.startsWith("ecommerce-")?"ecommerce":key.startsWith("branding-")?"branding":key.startsWith("graphic-design-")?"graphics":key.startsWith("seo-")||key.startsWith("social-media-")?"marketing":key.startsWith("website-")?"websites":key.startsWith("software-")||key.startsWith("business-systems-")?"software":"website";
            const image=safeText(input.previewImage===undefined?project.preview_image:input.previewImage,1000);
            const liveUrl=safeText(project.project_url,1000);
            data.portfolio.push({id:portfolioId,source_project_id:project.id,title:project.title,image,description:project.description||"Completed project delivered by AEmet Systems.",detail:project.description||"Completed project delivered by AEmet Systems.",category,tags:[category.replace(/[-_]/g," ")],live_url:/^https:\/\//i.test(liveUrl)?liveUrl:"",verified_results:false});
          }
          await contentWrite(env,data,content.sha,nextPublished?"Publish completed project to AEmet portfolio":"Unpublish project from AEmet portfolio");
          if(nextPublished)publicationState[project.id]=true;else delete publicationState[project.id];
          await env.DB.prepare("INSERT INTO workspace_settings(key,value_json,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at").bind("portfolio_publication",JSON.stringify(publicationState),now()).run();
        }catch(e){return json({error:"Portfolio update failed: "+e.message,code:"PORTFOLIO_SYNC_FAILED"},409);}
      }
      if(manualPortfolio){
        publicationState[project.id]=true;
        await env.DB.prepare("INSERT INTO workspace_settings(key,value_json,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at").bind("portfolio_publication",JSON.stringify(publicationState),now()).run();
      }
      if(!updates.length&&!shouldSync&&!manualPortfolio)return json({error:"No project fields to update."},400);
      if(updates.length){updates.push("updated_at=?");values.push(now());values.push(projectMatch[1]);await env.DB.prepare("UPDATE client_service_pages SET "+updates.join(",")+" WHERE id=?").bind(...values).run();}
      const auditAction=input.portfolioPublished===undefined?"client.project.update":(nextPublished?"client.project.portfolio.publish":"client.project.portfolio.unpublish");
      const auditSummary=input.portfolioPublished===undefined?"Updated project details":(nextPublished?"Published project to portfolio":"Unpublished project from portfolio");
      const changedProjectStatus=input.projectStatus!==undefined&&input.projectStatus!==project.project_status;
      const changedPaymentStatus=input.paymentStatus!==undefined&&input.paymentStatus!==project.payment_status;
      if(changedProjectStatus||changedPaymentStatus){
        const labels={waiting_payment:"Waiting for payment",in_production:"In progress",in_review:"In review",completed:"Completed",on_hold:"On hold"};
        const paymentLabels={unpaid:"Payment pending",deposit_paid:"Deposit paid",part_paid:"Partially paid",paid:"Paid",not_applicable:"No payment required"};
        const completedNow=changedProjectStatus&&input.projectStatus==="completed";
        const details=[changedProjectStatus?labels[input.projectStatus]||input.projectStatus:"",changedPaymentStatus?paymentLabels[input.paymentStatus]||input.paymentStatus:""].filter(Boolean).join(" · ");
        const noticeTitle=completedNow?"Your project has been successfully delivered":"Your project has been updated";
        const noticeBody=completedNow?"Success! AEmet Systems has marked “"+project.title+"” as completed. Your completed project details and shared work are ready in your dashboard.":project.title+" · "+details;
        await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'client',?,'',?,?,?,?)").bind(id("ntf"),project.client_id,noticeTitle,noticeBody,"/client-dashboard.html#project="+project.id,now()).run();
      }
      await audit(env.DB,staff.email,auditAction,"client_service_pages",projectMatch[1],auditSummary);
      return json({ok:true,portfolioPublished:nextPublished});
    }
    if(route==="client-admin/deliverables"&&method==="POST"){
      const input=await request.json().catch(()=>({})),pageId=safeText(input.servicePageId,100),title=safeText(input.title,140),description=safeText(input.description,2000),kind=["work","file","update"].includes(input.kind)?input.kind:"work";
      const linkUrl=safeText(input.linkUrl,1000),fileUrl=safeText(input.fileUrl,1000);
      if(title.length<2||(!linkUrl&&!fileUrl&&description.length<2))return json({error:"Add a title and at least a link, file or description."},400);
      for(const value of [linkUrl,fileUrl])if(value){try{const u=new URL(value);if(u.protocol!=="https:")throw new Error();}catch{return json({error:"Links must be valid HTTPS URLs."},400);}}
      const page=await env.DB.prepare("SELECT id,client_id,title FROM client_service_pages WHERE id=? AND status='active'").bind(pageId).first();
      if(!page)return json({error:"Choose an active client service page."},404);
      const did=id("work"),stamp=now();
      await env.DB.prepare("INSERT INTO client_deliverables(id,service_page_id,title,description,link_url,file_url,kind,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(did,pageId,title,description,linkUrl,fileUrl,kind,stamp,stamp).run();
      await env.DB.prepare("UPDATE client_service_pages SET updated_at=? WHERE id=?").bind(stamp,pageId).run();
      const client=await env.DB.prepare("SELECT a.id,a.full_name,a.email FROM client_accounts a WHERE a.id=?").bind(page.client_id).first();
      await env.DB.prepare("INSERT INTO client_notifications(id,audience,recipient_id,request_id,title,body,href,created_at) VALUES(?,'client',?,'',?,?,?,?)").bind(id("ntf"),page.client_id,"New project work is available",page.title+" · "+title,"/client-dashboard.html#project="+page.id,stamp).run();
      if(client&&env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){try{await sendBrevoEmail(env,{to:client.email,subject:"New work shared in your AEmet dashboard",textContent:"Hello "+client.full_name+",\n\nAEmet Systems shared a new item in your "+page.title+" workspace: "+title+"\n\nSign in to your dashboard to view it."});}catch(e){await audit(env.DB,"system","client.deliverable.notification_failed","client_deliverables",did,e.message);}}
      await audit(env.DB,staff.email,"client.deliverable.publish","client_deliverables",did,"Published "+title+" to "+page.title);
      return json({ok:true,item:{id:did,service_page_id:pageId,title,description,link_url:linkUrl,file_url:fileUrl,kind,created_at:stamp,updated_at:stamp}},201);
    }
    const servicePaymentAllocationMatch=route.match(/^client-admin\/customers\/([^/]+)\/service-payments\/([^/]+)\/allocate$/);
    if(servicePaymentAllocationMatch&&method==="POST"){
      const customerId=servicePaymentAllocationMatch[1],paymentId=servicePaymentAllocationMatch[2],input=await request.json().catch(()=>({})),serviceId=safeText(input.serviceId,140);
      if(!serviceId)return json({error:"Choose the service this existing payment belongs to."},400);
      const [service,payment]=await Promise.all([
        env.DB.prepare("SELECT id,data_json,status FROM records WHERE id=? AND collection='customer_services' AND customer_id=?").bind(serviceId,customerId).first(),
        env.DB.prepare("SELECT id,data_json FROM records WHERE id=? AND collection='income' AND customer_id=?").bind(paymentId,customerId).first()
      ]);
      if(!service||!payment)return json({error:"The service or payment record could not be found for this customer."},404);
      const sd=parse(service.data_json,{}),pd=parse(payment.data_json,{});
      if(pd.service_id)return json({error:"This payment is already allocated to a service."},409);
      if(sd.service_status==="cancelled")return json({error:"Choose an active service. Cancelled services cannot receive allocations."},409);
      const amount=Math.max(0,Number(pd.amount)||0);
      const updated=await env.DB.prepare("UPDATE records SET data_json=json_set(data_json,'$.service_id',?),updated_at=? WHERE id=? AND collection='income' AND customer_id=? AND COALESCE(json_extract(data_json,'$.service_id'),'')='' AND ? <= (SELECT CAST(COALESCE(json_extract(s.data_json,'$.total'),0) AS REAL)-COALESCE((SELECT SUM(CAST(COALESCE(json_extract(p.data_json,'$.amount'),0) AS REAL)) FROM records p WHERE p.collection='income' AND p.customer_id=? AND json_extract(p.data_json,'$.service_id')=?),0)+0.000001 FROM records s WHERE s.id=? AND s.collection='customer_services' AND s.customer_id=? AND COALESCE(json_extract(s.data_json,'$.service_status'),'active')='active')").bind(serviceId,now(),paymentId,customerId,amount,customerId,serviceId,serviceId,customerId).run();
      if(Number(updated.meta?.changes||0)!==1)return json({error:"This payment could not be allocated. The service may have changed or the remaining balance is too small."},409);
      await audit(env.DB,staff.email,"customer.service.payment.allocate","income",paymentId,"Allocated existing payment to service "+serviceId);
      return json({ok:true});
    }
    const servicePaymentMatch=route.match(/^client-admin\/customers\/([^/]+)\/service-payments$/);
    if(servicePaymentMatch&&method==="POST"){
      const customerId=servicePaymentMatch[1],input=await request.json().catch(()=>({})),serviceId=safeText(input.serviceId,140),amount=Number(input.amount);
      if(!serviceId||!Number.isFinite(amount)||amount<=0)return json({error:"Choose a service and enter a payment amount greater than zero."},400);
      const [customer,service,paymentRows]=await Promise.all([
        env.DB.prepare("SELECT id,title,data_json FROM records WHERE id=? AND collection='clients'").bind(customerId).first(),
        env.DB.prepare("SELECT id,title,status,data_json FROM records WHERE id=? AND collection='customer_services' AND customer_id=?").bind(serviceId,customerId).first(),
        env.DB.prepare("SELECT data_json FROM records WHERE collection='income' AND customer_id=?").bind(customerId).all()
      ]);
      if(!customer||!service)return json({error:"Customer or service record not found."},404);
      const sd=parse(service.data_json,{});if(["cancelled","deleted"].includes(sd.service_status))return json({error:"A cancelled or deleted service cannot receive a payment."},409);
      const paid=(paymentRows.results||[]).reduce((n,r)=>{const d=parse(r.data_json,{});return d.service_id===serviceId?n+Math.max(0,Number(d.amount)||0):n;},0);
      const balance=Math.max(0,Number(sd.total||0)-paid);
      if(amount>balance+0.009)return json({error:"Payment exceeds this service's remaining balance of ZMW "+balance.toFixed(2)+"."},400);
      const cd=parse(customer.data_json,{}),pid=id("inc"),stamp=now(),paymentData={type:"payment",customer_id:customerId,service_id:serviceId,quotation_id:sd.quotation_id||"",quotation_number:sd.quotation_number||"",client_name:cd.name||customer.title,email:cd.email||"",phone:cd.phone||"",service_name:sd.service_name||service.title,amount,currency:"ZMW",payment_date:safeText(input.paymentDate,30)||stamp.slice(0,10),method:safeText(input.method,60)||"Other",reference:safeText(input.reference,140),notes:safeText(input.notes,2000)};
      const title="Payment · "+paymentData.client_name;
      const inserted=await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) SELECT ?,'income',?,'recorded',?,?,?,? WHERE EXISTS (SELECT 1 FROM records s WHERE s.id=? AND s.collection='customer_services' AND s.customer_id=? AND COALESCE(json_extract(s.data_json,'$.service_status'),'active')<>'cancelled' AND ? <= CAST(COALESCE(json_extract(s.data_json,'$.total'),0) AS REAL)-COALESCE((SELECT SUM(CAST(COALESCE(json_extract(p.data_json,'$.amount'),0) AS REAL)) FROM records p WHERE p.collection='income' AND p.customer_id=? AND json_extract(p.data_json,'$.service_id')=?),0)+0.000001)").bind(pid,title,JSON.stringify(paymentData),customerId,stamp,stamp,serviceId,customerId,amount,customerId,serviceId).run();
      if(Number(inserted.meta?.changes||0)!==1)return json({error:"The service balance changed while saving. Refresh the customer workspace and try again."},409);
      await env.DB.prepare("UPDATE records SET updated_at=? WHERE id=? AND collection='customer_services' AND customer_id=?").bind(stamp,serviceId,customerId).run();
      await audit(env.DB,staff.email,"customer.service.payment","income",pid,"Recorded ZMW "+amount.toFixed(2)+" for "+paymentData.service_name);
      return json({ok:true,item:{id:pid,collection:"income",title,status:"recorded",data:paymentData,customer_id:customerId,created_at:stamp,updated_at:stamp}},201);
    }
    const customerServiceMatch=route.match(/^client-admin\/customer-services\/([^/]+)$/);
    if(customerServiceMatch&&method==="PUT"){
      const serviceId=customerServiceMatch[1],input=await request.json().catch(()=>({})),service=await env.DB.prepare("SELECT id,title,status,data_json,customer_id FROM records WHERE id=? AND collection='customer_services'").bind(serviceId).first();
      if(!service)return json({error:"Customer service not found."},404);
      const data=parse(service.data_json,{}),next=input.status==="cancelled"?"cancelled":input.status==="active"?"active":"";
      if(data.service_status==="deleted")return json({error:"A deleted service cannot be changed."},409);
      if(!next)return json({error:"Choose Active or Cancelled. Paid and unpaid states are calculated from payment transactions."},400);
      data.service_status=next;data.status=next;const stamp=now();
      await env.DB.prepare("UPDATE records SET status=?,data_json=?,updated_at=? WHERE id=? AND collection='customer_services'").bind(next,JSON.stringify(data),stamp,serviceId).run();
      await audit(env.DB,staff.email,"customer.service.status","customer_services",serviceId,"Set service status to "+next);
      return json({ok:true});
    }
    if(customerServiceMatch&&method==="DELETE"){
      const serviceId=customerServiceMatch[1],service=await env.DB.prepare("SELECT id,title,customer_id,data_json FROM records WHERE id=? AND collection='customer_services'").bind(serviceId).first();
      if(!service)return json({error:"Customer service not found."},404);
      const paymentRows=await env.DB.prepare("SELECT data_json FROM records WHERE collection='income' AND customer_id=?").bind(service.customer_id).all();
      const hasPayments=(paymentRows.results||[]).some(r=>parse(r.data_json,{}).service_id===serviceId);
      if(hasPayments)return json({error:"This service has payment history. Cancel it instead so the financial history is preserved."},409);
      const data=parse(service.data_json,{}),stamp=now();data.service_status="deleted";data.deleted_at=stamp;
      await env.DB.prepare("UPDATE records SET status='deleted',data_json=?,updated_at=? WHERE id=? AND collection='customer_services'").bind(JSON.stringify(data),stamp,serviceId).run();
      await audit(env.DB,staff.email,"customer.service.delete","customer_services",serviceId,"Archived unpaid service "+service.title);
      return json({ok:true});
    }
    const customerRoomMatch=route.match(/^client-admin\/customers\/([^/]+)\/room$/);
    if(customerRoomMatch&&method==="GET"){
      const customerId=customerRoomMatch[1];
      const customer=await env.DB.prepare("SELECT id,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE id=? AND collection='clients'").bind(customerId).first();
      if(!customer)return json({error:"Customer room not found."},404);
      const customerData=parse(customer.data_json,{});
      const [records,allAccounts]=await Promise.all([
        env.DB.prepare("SELECT id,collection,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE collection<>'clients' AND (customer_id=? OR (COALESCE(customer_id,'')='' AND COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.customer_id'),'')=?)) ORDER BY updated_at DESC").bind(customerId,customerId).all(),
        env.DB.prepare("SELECT id,full_name,email,phone,status,avatar_url,customer_id,created_at,last_login_at,(SELECT COUNT(*) FROM client_requests r WHERE r.client_id=client_accounts.id) AS request_count,(SELECT COUNT(*) FROM client_service_pages p WHERE p.client_id=client_accounts.id) AS project_count FROM client_accounts WHERE customer_id=? OR lower(trim(email))=lower(trim(?)) ORDER BY created_at DESC").bind(customerId,customerData.email||"").all()
      ]);
      const accounts=(allAccounts.results||[]).filter(a=>a.customer_id===customerId||(!a.customer_id&&customerEmailKey(a.email)===customerEmailKey(customerData.email)&&!!customerPhoneKey(a.phone)&&customerPhoneKey(a.phone)===customerPhoneKey(customerData.phone)));
      let recordRows=records.results||[];
      const quoteRows=recordRows.filter(r=>r.collection==="documents"&&parse(r.data_json,{}).type==="quotation");
      const pendingServiceWrites=[];
      for(const quote of quoteRows){
        const qd=parse(quote.data_json,{}),items=Array.isArray(qd.items)?qd.items:[];
        let lineIdsChanged=false;
        for(let i=0;i<items.length;i++){
          if(!items[i].line_id){
            const token=safeText(items[i].service_id||items[i].service_name||("line-"+i),70).toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/^-|-$/g,"")||("line-"+i);
            items[i].line_id="line_"+i+"_"+token;lineIdsChanged=true;
          }
        }
        if(lineIdsChanged){
          qd.items=items;quote.data_json=JSON.stringify(qd);
          pendingServiceWrites.push(env.DB.prepare("UPDATE records SET data_json=?,updated_at=? WHERE id=? AND collection='documents'").bind(quote.data_json,now(),quote.id));
        }
        const quoteStatus=safeText(qd.status||quote.status||"draft",40).toLowerCase();
        for(let i=0;i<items.length;i++){
          const line=items[i],lineId=safeText(line.line_id,100),serviceId="svc_"+quote.id+"_"+lineId;
          let existing=recordRows.find(r=>r.collection==="customer_services"&&parse(r.data_json,{}).quotation_id===quote.id&&parse(r.data_json,{}).line_id===lineId);
          const oldData=existing?parse(existing.data_json,{}):{};
          if(existing&&oldData.service_status==="deleted")continue;
          const serviceStatus=oldData.service_status==="cancelled"?"cancelled":(["rejected","cancelled"].includes(quoteStatus)?"cancelled":"active");
          const serviceData={...oldData,customer_id:customerId,quotation_id:quote.id,quotation_number:safeText(qd.number,80),line_id:lineId,service_id:safeText(line.service_id,100),service_name:safeText(line.service_name||line.title||"Service",180),description:safeText(line.description,3000),quantity:Math.max(0,Number(line.quantity)||0),unit_price:Math.max(0,Number(line.unit_price)||0),total:Math.max(0,(Number(line.quantity)||0)*(Number(line.unit_price)||0)),currency:"ZMW",quote_status:quoteStatus,service_status:serviceStatus,created_at:oldData.created_at||quote.created_at};
          const stamp=now();
          if(!existing){
            const title=serviceData.service_name;
            const row={id:serviceId,collection:"customer_services",title,status:serviceStatus,data_json:JSON.stringify(serviceData),customer_id:customerId,created_at:stamp,updated_at:stamp};
            recordRows.push(row);
            pendingServiceWrites.push(env.DB.prepare("INSERT OR IGNORE INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'customer_services',?,?,?,?,?,?)").bind(serviceId,title,serviceStatus,row.data_json,customerId,stamp,stamp));
          }else{
            existing.title=serviceData.service_name;existing.status=serviceStatus;existing.data_json=JSON.stringify(serviceData);
            pendingServiceWrites.push(env.DB.prepare("UPDATE records SET title=?,status=?,data_json=?,updated_at=? WHERE id=? AND collection='customer_services'").bind(existing.title,serviceStatus,existing.data_json,stamp,existing.id));
          }
        }
      }
      const quoteLineCounts=new Map(quoteRows.map(q=>[q.id,(Array.isArray(parse(q.data_json,{}).items)?parse(q.data_json,{}).items:[]).length]));
      for(const payment of recordRows.filter(r=>r.collection==="income")){
        const pd=parse(payment.data_json,{}),qid=safeText(pd.quotation_id,100);
        if(qid&&!pd.service_id&&quoteLineCounts.get(qid)===1){
          const service=recordRows.find(r=>r.collection==="customer_services"&&parse(r.data_json,{}).quotation_id===qid);
          if(service){pd.service_id=service.id;payment.data_json=JSON.stringify(pd);pendingServiceWrites.push(env.DB.prepare("UPDATE records SET data_json=?,updated_at=? WHERE id=? AND collection='income'").bind(payment.data_json,now(),payment.id));}
        }
      }
      for(let i=0;i<pendingServiceWrites.length;i+=100)await env.DB.batch(pendingServiceWrites.slice(i,i+100));
      if(pendingServiceWrites.length)recordRows=(await env.DB.prepare("SELECT id,collection,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE collection<>'clients' AND (customer_id=? OR (COALESCE(customer_id,'')='' AND COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.customer_id'),'')=?)) ORDER BY updated_at DESC").bind(customerId,customerId).all()).results||[];
      const accountIds=accounts.map(a=>a.id);
      const requests=accountIds.length?(await env.DB.prepare("SELECT r.id,r.client_id,r.subject,r.message,r.request_type,r.service_name,r.service_image,r.status,r.created_at,r.updated_at FROM client_requests r WHERE r.client_id IN ("+accountIds.map(()=>"?").join(",")+") ORDER BY r.updated_at DESC LIMIT 300").bind(...accountIds).all()).results||[]:[];
      const requestIds=requests.map(r=>r.id);
      const requestMessages=requestIds.length?(await env.DB.prepare("SELECT id,request_id,sender_role,sender_name,message,created_at FROM client_request_messages WHERE request_id IN ("+requestIds.map(()=>"?").join(",")+") ORDER BY created_at ASC").bind(...requestIds).all()).results||[]:[];
      const sites=accountIds.length?(await env.DB.prepare("SELECT s.id,s.client_id,s.name,s.url,s.status,s.description,s.preview_image,s.created_at,s.updated_at FROM client_sites s WHERE s.client_id IN ("+accountIds.map(()=>"?").join(",")+") ORDER BY s.updated_at DESC").bind(...accountIds).all()).results||[]:[];
      const projects=accountIds.length?(await env.DB.prepare("SELECT p.id,p.client_id,p.service_key,p.title,p.description,p.status,p.project_status,p.payment_status,p.project_url,p.preview_image,p.discoverable_url,p.created_at,p.updated_at FROM client_service_pages p WHERE p.client_id IN ("+accountIds.map(()=>"?").join(",")+") ORDER BY p.updated_at DESC").bind(...accountIds).all()).results||[]:[];
      const projectIds=projects.map(p=>p.id);
      const deliverables=projectIds.length?(await env.DB.prepare("SELECT d.id,d.service_page_id,d.title,d.description,d.link_url,d.file_url,d.kind,d.created_at,d.updated_at FROM client_deliverables d WHERE d.service_page_id IN ("+projectIds.map(()=>"?").join(",")+") ORDER BY d.created_at DESC").bind(...projectIds).all()).results||[]:[];
      return json({customer:{...customer,data:parse(customer.data_json)},records:recordRows.map(r=>({...r,data:parse(r.data_json)})),portalAccounts:accounts,requests,requestMessages,sites,projects,deliverables});
    }
    const customerAttachMatch=route.match(/^client-admin\/customers\/([^/]+)\/attach$/);
    if(customerAttachMatch&&method==="POST"){
      const customerId=customerAttachMatch[1],input=await request.json().catch(()=>({})),recordId=safeText(input.recordId,100),collection=safeText(input.collection,40);
      if(!recordId||!COLLECTIONS.has(collection)||collection==="clients")return json({error:"Choose a valid customer activity record."},400);
      const customer=await env.DB.prepare("SELECT id FROM records WHERE id=? AND collection='clients'").bind(customerId).first();
      if(!customer)return json({error:"Customer room not found."},404);
      const record=await env.DB.prepare("SELECT id,title,data_json,customer_id FROM records WHERE id=? AND collection=?").bind(recordId,collection).first();
      if(!record)return json({error:"Activity record not found."},404);
      if(record.customer_id&&record.customer_id!==customerId)return json({error:"This record is already attached to another customer room."},409);
      const data=parse(record.data_json,{});data.customer_id=customerId;
      await env.DB.prepare("UPDATE records SET customer_id=?,data_json=?,updated_at=? WHERE id=? AND collection=?").bind(customerId,JSON.stringify(data),now(),recordId,collection).run();
      await audit(env.DB,staff.email,"customer.activity.attach",collection,recordId,"Attached activity to customer room "+customerId);
      return json({ok:true,customerId,recordId,collection});
    }
    if(route==="client-admin/customer-directory"&&method==="GET"){
      const [customerRows,accountRows,activityRows]=await Promise.all([
        env.DB.prepare("SELECT id,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE collection='clients' ORDER BY updated_at DESC").all(),
        env.DB.prepare("SELECT id,full_name,email,phone,customer_id,status,created_at,last_login_at FROM client_accounts ORDER BY created_at DESC").all(),
        env.DB.prepare("SELECT id,collection,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE collection<>'clients' AND (customer_id<>'' OR collection IN ('leads','documents','income','projects') OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.email'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.phone'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.mobile'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.client_email'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.customer_email'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.contact_email'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.client_phone'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.customer_phone'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.contact_phone'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.client_name'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.customer_name'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.contact_name'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.billing_name'),'')<>'' OR COALESCE(json_extract(CASE WHEN json_valid(data_json) THEN data_json ELSE '{}' END,'$.full_name'),'')<>'') ORDER BY updated_at DESC").all()
      ]);
      const rooms=customerRows.results||[],accounts=accountRows.results||[],activities=activityRows.results||[];
      const roomData=r=>parse(r.data_json,{}),emailKey=v=>customerEmailKey(v),phoneKey=v=>customerPhoneKey(v);
      const identityOf=(d)=>({name:safeText(d.name||d.full_name||d.client_name||d.customer_name||d.customer||d.contact_name||d.billing_name,140),business:safeText(d.business||d.company,180),email:safeText(d.email||d.client_email||d.customer_email||d.contact_email||d.billing_email,180),phone:safeText(d.phone||d.mobile||d.client_phone||d.customer_phone||d.contact_phone||d.billing_phone||d.client_mobile,60)});
      const identityCandidates=(identity)=>{
        const em=emailKey(identity.email),ph=phoneKey(identity.phone);
        return {byEmail:em?rooms.filter(r=>emailKey(roomData(r).email)===em):[],byPhone:ph?rooms.filter(r=>phoneKey(roomData(r).phone)===ph):[],hasEmail:!!em,hasPhone:!!ph};
      };
      const findRoom=(identity)=>{
        const {byEmail,byPhone,hasEmail,hasPhone}=identityCandidates(identity);
        if(hasEmail&&hasPhone)return byEmail.length===1&&byPhone.length===1&&byEmail[0].id===byPhone[0].id?byEmail[0]:null;
        if(hasEmail)return byEmail.length===1?byEmail[0]:null;
        if(hasPhone)return byPhone.length===1?byPhone[0]:null;
        const nk=String(identity.name||"").trim().toLowerCase();
        if(!nk)return null;
        const byName=rooms.filter(r=>String(roomData(r).name||r.title||"").trim().toLowerCase()===nk);
        return byName.length===1?byName[0]:null;
      };
      const hasAmbiguousMatch=(identity)=>{
        const {byEmail,byPhone,hasEmail,hasPhone}=identityCandidates(identity);
        if(byEmail.length>1||byPhone.length>1)return true;
        if(hasEmail&&hasPhone){
          if(byEmail.length!==byPhone.length)return byEmail.length>0||byPhone.length>0;
          if(byEmail.length===1&&byPhone.length===1)return byEmail[0].id!==byPhone[0].id;
        }
        return false;
      };
      const accountMatchesRoom=(identity,room)=>{
        const d=roomData(room),em=emailKey(identity.email),ph=phoneKey(identity.phone);
        if(em&&(!emailKey(d.email)||emailKey(d.email)!==em))return false;
        if(ph&&(!phoneKey(d.phone)||phoneKey(d.phone)!==ph))return false;
        return !!(em||ph);
      };
      const pending=[];
      const createRoom=(identity,source,createdAt,extra={})=>{
        const stamp=now(),roomId=id("cli"),name=identity.name||"New customer";
        const data={name,business:identity.business||"",email:identity.email||"",phone:identity.phone||"",source:safeText(source||"Customer record",80),created_at:createdAt||stamp,...extra};
        const room={id:roomId,title:name,status:"active",data_json:JSON.stringify(data),customer_id:roomId,created_at:createdAt||stamp,updated_at:stamp};
        rooms.unshift(room);
        pending.push(env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'clients',?,'active',?,?,?,?)").bind(roomId,name,room.data_json,roomId,room.created_at,stamp));
        return room;
      };
      const setRecordRoom=(record,room)=>{
        if(!room||record.customer_id===room.id)return;
        const d=parse(record.data_json,{});d.customer_id=room.id;
        record.customer_id=room.id;record.data_json=JSON.stringify(d);
        pending.push(env.DB.prepare("UPDATE records SET customer_id=?,data_json=?,updated_at=? WHERE id=? AND collection=?").bind(room.id,record.data_json,now(),record.id,record.collection));
      };
      const flagIdentityReview=room=>{
        if(!room)return;
        const d=roomData(room);
        if(d.identity_review_required)return;
        d.identity_review_required=true;room.data_json=JSON.stringify(d);
        pending.push(env.DB.prepare("UPDATE records SET data_json=?,updated_at=? WHERE id=? AND collection='clients'").bind(room.data_json,now(),room.id));
      };
      // Owner-approved consolidation: preserve Barack Blessings as the canonical room
      // and move the duplicate Blessing Mapalo room's records/account links into it.
      const canonicalId="cli_ca6d12aed405418b",duplicateId="cli_3790eb1f52fe46ea";
      const canonical=rooms.find(r=>r.id===canonicalId),duplicate=rooms.find(r=>r.id===duplicateId);
      if(canonical&&duplicate&&!roomData(duplicate).merged_into){
        for(const record of activities.filter(r=>r.customer_id===duplicateId||(!r.customer_id&&parse(r.data_json,{}).customer_id===duplicateId))){
          const data=parse(record.data_json,{});data.customer_id=canonicalId;
          record.customer_id=canonicalId;record.data_json=JSON.stringify(data);
          pending.push(env.DB.prepare("UPDATE records SET customer_id=?,data_json=?,updated_at=? WHERE id=? AND collection=?").bind(canonicalId,record.data_json,now(),record.id,record.collection));
        }
        for(const account of accounts.filter(a=>a.customer_id===duplicateId)){
          pending.push(env.DB.prepare("UPDATE client_accounts SET customer_id=?,updated_at=? WHERE id=?").bind(canonicalId,now(),account.id));
          account.customer_id=canonicalId;
        }
        const duplicateData=roomData(duplicate);
        duplicateData.merged_into=canonicalId;duplicateData.merged_at=now();duplicateData.identity_review_required=false;
        duplicate.data_json=JSON.stringify(duplicateData);duplicate.status="merged";
        pending.push(env.DB.prepare("UPDATE records SET status='merged',data_json=?,updated_at=? WHERE id=? AND collection='clients'").bind(duplicate.data_json,now(),duplicateId));
        const canonicalData=roomData(canonical);
        canonicalData.identity_review_required=false;canonicalData.merged_customer_ids=[...new Set([...(Array.isArray(canonicalData.merged_customer_ids)?canonicalData.merged_customer_ids:[]),duplicateId])];
        canonical.data_json=JSON.stringify(canonicalData);
        pending.push(env.DB.prepare("UPDATE records SET data_json=?,updated_at=? WHERE id=? AND collection='clients'").bind(canonical.data_json,now(),canonicalId));
      }
      for(let i=rooms.length-1;i>=0;i--)if(roomData(rooms[i]).merged_into)rooms.splice(i,1);
      for(const account of accounts){
        const identity=identityOf({name:account.full_name,email:account.email,phone:account.phone});
        const candidates=identityCandidates(identity),ambiguous=hasAmbiguousMatch(identity);
        // A portal account's established customer_id is also an ownership link.
        // Never redirect it to another room merely because profile details differ.
        let room=account.customer_id?rooms.find(r=>r.id===account.customer_id):null;
        if(room&&!accountMatchesRoom(identity,room))flagIdentityReview(room);
        if(!room&&!account.customer_id&&!ambiguous)room=findRoom(identity);
        if(!room&&!account.customer_id)room=createRoom(identity,"Portal registration",account.created_at,{portal_account_id:account.id,...(ambiguous?{identity_review_required:true}:{})});
        if(ambiguous){
          for(const candidate of [...new Map([...candidates.byEmail,...candidates.byPhone].map(r=>[r.id,r])).values()])flagIdentityReview(candidate);
          if(room)flagIdentityReview(room);
        }
        if(room&&account.customer_id!==room.id)pending.push(env.DB.prepare("UPDATE client_accounts SET customer_id=?,updated_at=? WHERE id=?").bind(room.id,now(),account.id));
        if(room)account.customer_id=room.id;
      }
      for(const record of activities){
        const d=parse(record.data_json,{}),identity=identityOf(d);
        // Preserve established ownership. Identity matches must never transfer history
        // from one existing customer room to another during a directory read.
        if(record.customer_id){
          const owner=rooms.find(r=>r.id===record.customer_id);
          if(owner){
            const rd=roomData(owner),emailConflict=identity.email&&rd.email&&emailKey(identity.email)!==emailKey(rd.email),phoneConflict=identity.phone&&rd.phone&&phoneKey(identity.phone)!==phoneKey(rd.phone);
            if(emailConflict||phoneConflict)flagIdentityReview(owner);
          }
          continue;
        }
        let room=findRoom(identity);
        if(!room&&(identity.name||record.collection==="leads")&&(identity.email||identity.phone||["leads","documents","income","projects","customer_services","activities"].includes(record.collection))){
          room=createRoom(identity,d.source|| (record.collection==="leads"?"Website enquiry":record.collection),record.created_at,{source_record_id:record.id,...(d.identity_review_required||hasAmbiguousMatch(identity)||(!identity.email&&!identity.phone)?{identity_review_required:true}:{})});
        }
        if(room)setRecordRoom(record,room);
      }
      for(let i=0;i<pending.length;i+=100)await env.DB.batch(pending.slice(i,i+100));
      const leadRows=activities.filter(r=>r.collection==="leads").map(r=>({...r,data:parse(r.data_json)}));
      const quotationRows=activities.filter(r=>r.collection==="documents"&&parse(r.data_json,{}).type==="quotation");
      const paymentRows=activities.filter(r=>r.collection==="income");
      const paidByQuotation=new Map();
      for(const payment of paymentRows){const pd=parse(payment.data_json,{}),qid=safeText(pd.quotation_id,100);if(qid)paidByQuotation.set(qid,(paidByQuotation.get(qid)||0)+Math.max(0,Number(pd.amount)||0));}
      const quoteValue=q=>Math.max(0,Number(parse(q.data_json,{}).total)||0);
      const quoteStage=q=>safeText(parse(q.data_json,{}).status||q.status||"draft",40).toLowerCase();
      const totalPaid=paymentRows.reduce((n,p)=>n+Math.max(0,Number(parse(p.data_json,{}).amount)||0),0);
      const totalValue=quotationRows.filter(q=>quoteStage(q)==="accepted").reduce((n,q)=>n+quoteValue(q),0);
      const outstanding=quotationRows.filter(q=>["sent","accepted"].includes(quoteStage(q))).reduce((n,q)=>n+Math.max(0,quoteValue(q)-(paidByQuotation.get(q.id)||0)),0);
      const [requestCount,websiteCount,portalProjectCount]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total FROM client_requests").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM client_sites").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM client_service_pages").first()
      ]);
      const summary={
        customers:rooms.length,portalAccounts:accounts.length,enquiries:leadRows.length,
        quotations:quotationRows.length,payments:paymentRows.length,
        totalValue,totalPaid,outstanding,
        projects:activities.filter(r=>r.collection==="projects").length+Number(portalProjectCount?.total||0),
        requests:Number(requestCount?.total||0),websites:Number(websiteCount?.total||0)
      };
      return json({customers:rooms.map(r=>({...r,data:roomData(r)})),portalAccounts:accounts,leads:leadRows,summary});
    }
    if(route==="client-admin/customers/match"&&method==="POST"){
      const input=await request.json().catch(()=>({})),email=customerEmailKey(input.email),phone=customerPhoneKey(input.phone);
      if(!email&&!phone)return json({error:"Enter an email address or phone number to search for an existing customer."},400);
      const [customerRows,accountRows]=await Promise.all([
        env.DB.prepare("SELECT id,title,data_json,customer_id FROM records WHERE collection='clients' ORDER BY updated_at DESC LIMIT 1000").all(),
        env.DB.prepare("SELECT id,full_name,email,phone,customer_id,status FROM client_accounts ORDER BY created_at DESC LIMIT 1000").all()
      ]);
      const candidates=new Map();
      for(const r of customerRows.results||[]){
        const d=parse(r.data_json),emailMatch=!!email&&customerEmailKey(d.email)===email,phoneMatch=!!phone&&customerPhoneKey(d.phone)===phone;
        if(emailMatch||phoneMatch)candidates.set(r.id,{kind:"customer",id:r.id,name:d.name||r.title,business:d.business||"",email:d.email||"",phone:d.phone||"",customer_id:r.customer_id||r.id,match:emailMatch&&phoneMatch?"email_and_phone":emailMatch?"email":"phone"});
      }
      for(const a of accountRows.results||[]){
        const emailMatch=!!email&&customerEmailKey(a.email)===email,phoneMatch=!!phone&&customerPhoneKey(a.phone)===phone;
        if(emailMatch||phoneMatch)candidates.set("portal:"+a.id,{kind:"portal_account",id:a.id,customer_id:a.customer_id||"",name:a.full_name,email:a.email,phone:a.phone,match:emailMatch&&phoneMatch?"email_and_phone":emailMatch?"email":"phone",linked:!!a.customer_id});
      }
      return json({matches:[...candidates.values()]});
    }
    if(route==="client-admin/customers"&&method==="POST"){
      const input=await request.json().catch(()=>({})),d=input.data&&typeof input.data==="object"&&!Array.isArray(input.data)?input.data:{};
      const name=safeText(d.name||d.full_name,140),email=safeText(d.email,180),phone=safeText(d.phone,60);
      if(name.length<2)return json({error:"Enter the customer's name."},400);
      if(!email&&!phone)return json({error:"Add an email address or phone number so this customer can be identified later."},400);
      const rid=id("cli"),stamp=now(),data={...d,name,business:safeText(d.business,180),email,phone,source:safeText(d.source||"Staff entry",80),notes:safeText(d.notes,3000),created_at:stamp};
      await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,'clients',?,?,?,?,?,?)").bind(rid,name,"active",JSON.stringify(data),rid,stamp,stamp).run();
      await audit(env.DB,staff.email,"customer.create","records",rid,"Created independent customer room for "+name);
      return json({ok:true,item:{id:rid,customer_id:rid,collection:"clients",title:name,status:"active",data,created_at:stamp,updated_at:stamp}},201);
    }
    if(route==="client-admin/customers/link-portal"&&method==="POST"){
      const input=await request.json().catch(()=>({})),customerId=safeText(input.customerId,100),accountId=safeText(input.portalAccountId,100);
      if(!customerId||!accountId)return json({error:"Choose both a customer room and a portal account."},400);
      const [customer,account]=await Promise.all([
        env.DB.prepare("SELECT id,title FROM records WHERE id=? AND collection='clients'").bind(customerId).first(),
        env.DB.prepare("SELECT id,full_name,email,phone,customer_id FROM client_accounts WHERE id=?").bind(accountId).first()
      ]);
      if(!customer||!account)return json({error:"The selected customer room or portal account could not be found."},404);
      const target=await env.DB.prepare("SELECT data_json FROM records WHERE id=? AND collection='clients'").bind(customerId).first();
      const targetData=parse(target?.data_json,{}),accountEmail=customerEmailKey(account.email),accountPhone=customerPhoneKey(account.phone),emailMatch=!accountEmail||!!customerEmailKey(targetData.email)&&accountEmail===customerEmailKey(targetData.email),phoneMatch=!accountPhone||!!customerPhoneKey(targetData.phone)&&accountPhone===customerPhoneKey(targetData.phone);
      if((!accountEmail&&!accountPhone)||!emailMatch||!phoneMatch)return json({error:"The portal account's supplied email and phone must both match the selected customer. Conflicting or incomplete identities must be reviewed before linking."},409);
      await env.DB.prepare("UPDATE client_accounts SET customer_id=?,updated_at=? WHERE id=?").bind(customerId,now(),accountId).run();
      await audit(env.DB,staff.email,"customer.portal_link","client_accounts",accountId,"Linked portal account to customer room "+customerId);
      return json({ok:true,customerId,portalAccountId:accountId});
    }
    if(route==="client-admin/accounts"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT a.id,a.full_name,a.email,a.phone,a.avatar_url,a.customer_id,a.status,a.created_at,a.last_login_at,(SELECT COUNT(*) FROM client_requests r WHERE r.client_id=a.id) AS request_count,(SELECT COUNT(*) FROM client_service_pages p WHERE p.client_id=a.id) AS project_count FROM client_accounts a ORDER BY a.created_at DESC LIMIT 500").all();
      return json({items:rows.results||[]});
    }
    if(route==="client-admin/sites"&&method==="GET"){
      const rows=await env.DB.prepare("SELECT s.id,s.client_id,s.name,s.url,s.status,s.description,s.preview_image,s.analytics_property_id,s.created_at,s.updated_at,a.full_name,a.email FROM client_sites s JOIN client_accounts a ON a.id=s.client_id ORDER BY s.updated_at DESC LIMIT 500").all();
      return json({items:rows.results||[]});
    }
    if(route==="client-admin/sites"&&method==="POST"){
      const input=await request.json().catch(()=>({})),clientId=safeText(input.clientId,80),name=safeText(input.name,140),rawUrl=safeText(input.url,500),status=["building","live","paused","maintenance"].includes(input.status)?input.status:"building",description=safeText(input.description,1000),image=safeText(input.previewImage,1000),property=safeText(input.analyticsPropertyId,40);
      let siteUrl;try{siteUrl=new URL(rawUrl);if(siteUrl.protocol!=="https:")throw new Error();}catch{return json({error:"Enter a valid HTTPS website URL."},400);}
      if(name.length<2)return json({error:"Enter a website name."},400);
      const client=await env.DB.prepare("SELECT id FROM client_accounts WHERE id=? AND status='active'").bind(clientId).first();
      if(!client)return json({error:"Choose an active client account."},400);
      const sid=id("site"),stamp=now();
      await env.DB.prepare("INSERT INTO client_sites(id,client_id,name,url,status,description,preview_image,analytics_property_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(sid,clientId,name,siteUrl.href,status,description,image,property,stamp,stamp).run();
      await audit(env.DB,staff.email,"client.site.assign","client_sites",sid,"Assigned "+name+" to client "+clientId);
      if(env.EMAIL_API_KEY&&env.EMAIL_FROM_ADDRESS){
        try{const clientAccount=await env.DB.prepare("SELECT full_name,email FROM client_accounts WHERE id=?").bind(clientId).first();if(clientAccount)await sendBrevoEmail(env,{to:clientAccount.email,subject:"A website has been added to your AEmet workspace",textContent:["Hello "+clientAccount.full_name+",","","AEmet Systems has added "+name+" to your client dashboard.","Website: "+siteUrl.href,"","Sign in at https://aemetsys.pages.dev/client-login.html to view your project."].join("\n")});}
        catch(e){await audit(env.DB,"system","client.site.notification_failed","client_sites",sid,e.message);}
      }
      return json({ok:true,item:{id:sid,client_id:clientId,name,url:siteUrl.href,status,description,preview_image:image,analytics_property_id:property,created_at:stamp,updated_at:stamp}},201);
    }
    const siteMatch=route.match(/^client-admin\/sites\/([^/]+)$/);
    if(siteMatch&&method==="PUT"){
      const sid=siteMatch[1],input=await request.json().catch(()=>({})),name=safeText(input.name,140),rawUrl=safeText(input.url,500),status=["building","live","paused","maintenance"].includes(input.status)?input.status:"building",description=safeText(input.description,1000),image=safeText(input.previewImage,1000),property=safeText(input.analyticsPropertyId,40);
      let siteUrl;try{siteUrl=new URL(rawUrl);if(siteUrl.protocol!=="https:")throw new Error();}catch{return json({error:"Enter a valid HTTPS website URL."},400);}
      const exists=await env.DB.prepare("SELECT id FROM client_sites WHERE id=?").bind(sid).first();if(!exists)return json({error:"Website not found."},404);
      await env.DB.prepare("UPDATE client_sites SET name=?,url=?,status=?,description=?,preview_image=?,analytics_property_id=?,updated_at=? WHERE id=?").bind(name,siteUrl.href,status,description,image,property,now(),sid).run();
      await audit(env.DB,staff.email,"client.site.update","client_sites",sid,"Updated "+name);
      return json({ok:true});
    }
    const deleteMatch=route.match(/^client-admin\/sites\/([^/]+)$/);
    if(deleteMatch&&method==="DELETE"){
      await env.DB.prepare("DELETE FROM client_sites WHERE id=?").bind(deleteMatch[1]).run();
      await audit(env.DB,staff.email,"client.site.remove","client_sites",deleteMatch[1],"Removed client website assignment");
      return json({ok:true});
    }
    const accountMatch=route.match(/^client-admin\/accounts\/([^/]+)\/status$/);
    if(accountMatch&&method==="PUT"){
      const input=await request.json().catch(()=>({})),status=input.status==="suspended"?"suspended":"active";
      await env.DB.prepare("UPDATE client_accounts SET status=?,updated_at=? WHERE id=?").bind(status,now(),accountMatch[1]).run();
      await audit(env.DB,staff.email,"client.account.status","client_accounts",accountMatch[1],"Set client account status to "+status);
      return json({ok:true});
    }
    return json({error:"Client management route not found."},404);
  }
  const session=await getSession(request,env);
  if(!session) return json({error:"Authentication required",code:"AUTH_REQUIRED"},401);
  if(["POST","PUT","PATCH","DELETE"].includes(method)&&!originOK(request)) return json({error:"Invalid request origin"},403);
  if(!env.DB) return json({error:"Database binding DB is not configured."},503);
  if(route==="auth/me"&&method==="GET") return json({ok:true,user:{email:session.email,role:session.role}});
  if(route==="articles"&&(method==="GET"||method==="PUT")){
    try{
      const file=await githubRequest(env,"/contents/articles.json?ref=main");
      const decoded=JSON.parse(decodeBase64(file.content));
      if(method==="GET")return json({ok:true,articles:Array.isArray(decoded.articles)?decoded.articles:[],sha:file.sha,source:"GitHub main"});
      const input=await request.json().catch(()=>({}));
      if(!Array.isArray(input.articles))return json({error:"Articles must be supplied as a list."},400);
      if(!input.sha||input.sha!==file.sha)return json({error:"Articles were changed elsewhere. Reload the list before saving to avoid overwriting newer edits.",code:"ARTICLE_VERSION_CONFLICT"},409);
      const seen=new Set();
      for(const article of input.articles){
        if(!article||typeof article!=="object"||Array.isArray(article))return json({error:"Each article must be a valid record."},400);
        article.id=safeText(article.id,100);
        article.title=safeText(article.title,180);
        if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.id))return json({error:"Every article needs a URL ID using lowercase letters, numbers and hyphens."},400);
        if(seen.has(article.id))return json({error:"Duplicate article URL ID: "+article.id},400);
        seen.add(article.id);
        if(!article.title)return json({error:"Every article needs a title."},400);
        article.category=safeText(article.category,80);
        article.date=safeText(article.date,20);
        article.excerpt=safeText(article.excerpt,1000);
        article.image=safeText(article.image,1500);
        article.image_original=safeText(article.image_original,1500);
        article.image_alt=safeText(article.image_alt,300);
        article.author=safeText(article.author,120);
        article.read_time=safeText(article.read_time,40);
        article.seo_title=safeText(article.seo_title,180);
        article.seo_description=safeText(article.seo_description,1000);
        article.share_caption=safeText(article.share_caption,1000);
        article.cta_heading=safeText(article.cta_heading,180);
        article.cta_description=safeText(article.cta_description,1000);
        article.cta_label=safeText(article.cta_label,100);
        article.cta_url=safeText(article.cta_url,3000);
        article.body=String(article.body||"").slice(0,100000);
        article.featured=article.featured===true;
        article.published=article.published!==false;
      }
      const content=JSON.stringify({articles:input.articles},null,2)+"\n";
      const result=await githubRequest(env,"/contents/articles.json",{method:"PUT",body:JSON.stringify({message:safeText(input.message,120)||"Update articles in AEmet Command Centre",content:encodeBase64(content),sha:file.sha,branch:"main"})});
      await audit(env.DB,session.email,"articles.publish","website","articles.json","Saved "+input.articles.length+" articles from Command Centre");
      return json({ok:true,commit:result.commit?.sha||null,sha:result.content?.sha||null,count:input.articles.length});
    }catch(e){return json({error:e.message||"Could not load or save articles.",code:"ARTICLES_GITHUB_ERROR"},409);}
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
      const rows=await env.DB.prepare("SELECT id,title,status,data_json,customer_id,created_at,updated_at FROM records WHERE collection=? ORDER BY updated_at DESC LIMIT 500").bind(collection).all();
      return json({items:(rows.results||[]).map(r=>({...r,data:parse(r.data_json)}))});
    }
    if(parts.length===2&&method==="POST"){
      if(!originOK(request)) return json({error:"Invalid request origin"},403);
      const input=await request.json().catch(()=>({})), data=input.data||{};
      if(typeof data!=="object"||Array.isArray(data)) return json({error:"Record data must be an object."},400);
      const rid=id(collection.slice(0,3)), title=safeText(data.title||data.name||data.client_name||data.subject||data.number||"Untitled",180), status=safeText(data.status||"active",40), stamp=now();
      const customerId=collection==="clients"?rid:safeText(data.customer_id,100);
      await env.DB.prepare("INSERT INTO records(id,collection,title,status,data_json,customer_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(rid,collection,title,status,JSON.stringify(data),customerId,stamp,stamp).run();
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
        const customerId=collection==="clients"?(row.customer_id||rid):safeText(data.customer_id||row.customer_id,100);
        await env.DB.prepare("UPDATE records SET title=?,status=?,data_json=?,customer_id=?,updated_at=? WHERE id=? AND collection=?").bind(title,status,JSON.stringify(data),customerId,stamp,rid,collection).run();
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
    if(!originOK(request))return json({error:"Invalid request origin."},403);
    if(!env.DB)return json({error:"Database binding DB is not configured."},503);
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
