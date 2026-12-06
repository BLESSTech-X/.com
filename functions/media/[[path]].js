export async function onRequest({request,env,params}) {
  if(request.method!=="GET"||!env.DB||!env.MEDIA) return new Response("Not found",{status:404});
  const raw=params.path;
  const id=Array.isArray(raw)?raw[0]:String(raw||"").split("/")[0];
  if(!id) return new Response("Not found",{status:404});
  const row=await env.DB.prepare("SELECT object_key,content_type,size_bytes FROM media_assets WHERE id=?").bind(id).first();
  if(!row||!/^image\/(jpeg|png|webp|gif)$/.test(row.content_type)) return new Response("Not found",{status:404});
  const object=await env.MEDIA.get(row.object_key);
  if(!object) return new Response("Not found",{status:404});
  return new Response(object.body,{headers:{"content-type":row.content_type,"content-length":String(row.size_bytes),"cache-control":"public, max-age=86400","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; sandbox"}});
}
