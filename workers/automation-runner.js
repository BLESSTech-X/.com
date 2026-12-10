const isoNow=()=>new Date().toISOString();
const localDate=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lusaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const makeId=s=>String(s).replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,180);

async function log(db,action,collection,recordId,summary){
  await db.prepare("INSERT INTO audit_logs(id,actor,action,collection,record_id,summary,created_at) VALUES(?,?,?,?,?,?,?)")
    .bind("cron_"+crypto.randomUUID().replace(/-/g,"").slice(0,16),"automation",action,collection,recordId,String(summary||"").slice(0,500),isoNow()).run();
}

async function runAutomations(env){
  if(!env.DB) throw new Error("D1 binding DB is missing");
  const today=localDate();
  const campaigns=await env.DB.prepare("SELECT id,title,status,data_json FROM records WHERE collection='campaigns'").all();
  for(const item of campaigns.results||[]){
    let data={};try{data=JSON.parse(item.data_json)}catch{}
    let next=item.status;
    if(item.status==="scheduled"&&data.start_date&&data.start_date<=today) next="active";
    if(item.status==="active"&&data.end_date&&data.end_date<today) next="completed";
    if(next!==item.status){
      data.status=next;
      await env.DB.prepare("UPDATE records SET status=?,data_json=?,updated_at=? WHERE id=?").bind(next,JSON.stringify(data),isoNow(),item.id).run();
      await log(env.DB,"campaign."+next,"campaigns",item.id,(item.title||"Campaign")+" automatically moved to "+next);
    }
  }

  const posts=await env.DB.prepare("SELECT id,title,status,data_json FROM records WHERE collection='social_posts' AND status='scheduled'").all();
  for(const post of posts.results||[]){
    let data={};try{data=JSON.parse(post.data_json)}catch{}
    if(!data.scheduled_at||data.scheduled_at>today) continue;
    data.status="ready_to_publish";
    await env.DB.prepare("UPDATE records SET status='ready_to_publish',data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(data),isoNow(),post.id).run();
    const taskId=makeId("publish_"+post.id+"_"+today);
    const task={title:"Publish "+(data.channel||"social")+" post: "+(data.title||post.title),related_to:post.id,due_date:today,priority:"normal",status:"todo",notes:"Scheduled post ready for manual publishing. Caption: "+(data.caption||"")+" · Asset: "+(data.media_url||"none")+" · Link: "+(data.link||"none")};
    await env.DB.prepare("INSERT OR IGNORE INTO records(id,collection,title,status,data_json,created_at,updated_at) VALUES(?,'tasks',?,'todo',?,?,?)").bind(taskId,task.title,JSON.stringify(task),isoNow(),isoNow()).run();
    await log(env.DB,"social_post.ready_to_publish","social_posts",post.id,(post.title||"Social post")+" is ready for manual publishing");
  }

  const leads=await env.DB.prepare("SELECT id,title,status,data_json FROM records WHERE collection='leads' AND status NOT IN ('won','lost')").all();
  for(const lead of leads.results||[]){
    let data={};try{data=JSON.parse(lead.data_json)}catch{}
    if(!data.next_follow_up||data.next_follow_up>today) continue;
    const taskId=makeId("followup_"+lead.id+"_"+data.next_follow_up);
    const task={title:"Follow up: "+(data.name||lead.title),related_to:lead.id,assigned_to:data.assigned_to||"",due_date:data.next_follow_up,priority:"high",status:"todo",notes:"Automatically created from lead follow-up date. Contact: "+(data.phone||"not provided")+" · Service: "+(data.service||"not specified")};
    const result=await env.DB.prepare("INSERT OR IGNORE INTO records(id,collection,title,status,data_json,created_at,updated_at) VALUES(?,'tasks',?,'todo',?,?,?)")
      .bind(taskId,task.title,JSON.stringify(task),isoNow(),isoNow()).run();
    if(result.meta?.changes) await log(env.DB,"lead.followup_task_created","leads",lead.id,"Created follow-up task for "+(data.name||lead.title));
  }
  return {date:today,campaignsChecked:campaigns.results?.length||0,leadsChecked:leads.results?.length||0};
}

export default {
  async scheduled(controller,env,ctx){
    ctx.waitUntil(runAutomations(env).catch(async error=>{
      if(env.DB) await log(env.DB,"automation.error","system",null,error.message);
    }));
  },
  async fetch(request,env){
    if(request.method!=="POST") return new Response("Not found",{status:404});
    const secret=env.AUTOMATION_RUN_SECRET;
    if(!secret||request.headers.get("Authorization")!=="Bearer "+secret) return new Response("Unauthorized",{status:401});
    try{return Response.json({ok:true,...await runAutomations(env)})}
    catch(e){return Response.json({ok:false,error:e.message},{status:500})}
  }
};
