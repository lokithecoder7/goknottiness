// GoKnottiness staff PIN sign-in. The PIN hash lives exclusively in PostgreSQL.
// No secret API key or owner password is ever sent to the browser.
const allowed = new Set(["https://dev.goknottiness.com"]);
const ownerEmail = "goknottiness+dev-pos@gmail.com"; // Dedicated alias; Auth user stays isolated in the DEV project.
const noCache = {"content-type":"application/json; charset=utf-8","cache-control":"no-store","vary":"Origin"};
function response(data: unknown,status: number,origin: string) {
  const headers = new Headers(noCache);
  if(allowed.has(origin)){
    headers.set("access-control-allow-origin",origin);
    headers.set("access-control-allow-headers","apikey, authorization, content-type, x-client-info");
    headers.set("access-control-allow-methods","POST, OPTIONS");
    headers.set("access-control-max-age","600");
  }
  return new Response(status===204?null:JSON.stringify(data),{status,headers});
}
Deno.serve(async (req: Request)=>{
  const origin=req.headers.get("origin")||"";
  if(req.method==="OPTIONS")return response(null,allowed.has(origin)?204:403,origin);
  if(!allowed.has(origin))return response({message:"This store origin is not authorized"},403,origin);
  if(req.method!=="POST")return response({message:"Method not allowed"},405,origin);
  const url=Deno.env.get("SUPABASE_URL");
  const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!serviceKey)return response({message:"Staff authentication service is not configured"},503,origin);
  let pin="";
  try{
    const body=await req.text();
    if(body.length>100)return response({message:"Invalid passcode request"},400,origin);
    const parsed=JSON.parse(body);
    pin=typeof parsed.passcode==="string"?parsed.passcode:"";
    if(!/^[0-9]{4}$/.test(pin))return response({message:"Enter exactly four digits"},400,origin);
  }catch(_){return response({message:"Invalid sign-in request"},400,origin);}
  // Service-role RPC serializes attempts and locks the PIN gate after five failures.
  // No secret value is logged, placed in GitHub, or compared by browser JavaScript.
  const privateHeaders={"apikey":serviceKey,"Authorization":"Bearer "+serviceKey,"Content-Type":"application/json"};
  const serverFetch=async(path:string,method:string,body?:unknown,prefer?:string)=>{
    const headers:Record<string,string>={...privateHeaders};
    if(prefer)headers.Prefer=prefer;
    const res=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
    const result=await res.json().catch(()=>null);
    if(!res.ok)throw new Error("Internal Supabase request failed ("+res.status+")");
    return result;
  };
  try {
    const valid=await serverFetch("/rest/v1/rpc/gk_check_pos_pin","POST",{p_passcode:pin});
    pin=""; // Do not retain the PIN after validation.
    if(valid!==true)return response({message:"Incorrect passcode or temporarily locked. After repeated attempts, access is locked for 30 minutes."},401,origin);
    let owners=await serverFetch("/rest/v1/gk_staff?select=user_id,role&role=eq.owner&enabled=eq.true&limit=1","GET");
    let ownerId:string|undefined=owners?.[0]?.user_id;
    if(!ownerId){
      // One-time bootstrap, only after successful server-side PIN verification.
      // Random password is never stored or returned; subsequent logins use one-time OTPs.
      const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
      const password=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
      const created=await serverFetch("/auth/v1/admin/users","POST",{
        email:ownerEmail,email_confirm:true,password,
        app_metadata:{goknottiness_role:"owner"}
      });
      ownerId=created?.id??created?.user?.id;
      if(!ownerId)throw new Error("Owner bootstrap did not return a user");
      await serverFetch("/rest/v1/gk_staff","POST",{
        user_id:ownerId,role:"owner",enabled:true
      },"return=minimal");
    }
    const link=await serverFetch("/auth/v1/admin/generate_link","POST",{type:"magiclink",email:ownerEmail});
    const tokenHash=link?.hashed_token??link?.properties?.hashed_token;
    if(!tokenHash)throw new Error("Owner session token could not be generated");
    // Verify the one-time hash server-side so the browser only receives a normal user session.
    const anonKey=Deno.env.get("SUPABASE_ANON_KEY")||serviceKey;
    const verifyResponse=await fetch(url+"/auth/v1/verify",{
      method:"POST",
      headers:{"apikey":anonKey,"Content-Type":"application/json"},
      body:JSON.stringify({token_hash:tokenHash,type:"magiclink"}),
      cache:"no-store"
    });
    const verified=await verifyResponse.json().catch(()=>null);
    if(!verifyResponse.ok)throw new Error("Owner session token rejected ("+verifyResponse.status+")");
    const session=verified?.session??verified;
    const uid=verified?.user?.id??session?.user?.id;
    if(!uid||uid!==ownerId||!session?.access_token||!session?.refresh_token){
      throw new Error("Owner session verification failed");
    }
    return response({
      access_token:session.access_token,
      refresh_token:session.refresh_token,
      expires_in:Number(session.expires_in)||3600,
      user_id:ownerId
    },200,origin);
  }catch(err){
    // Never return private credentials, auth service responses, or personal information.
    console.error("GoKnottiness PIN sign-in failed at server stage:",String(err).replace(/(Bearer |sb_secret_|eyJ)[^ ]+/gi,"[redacted]"));
    return response({message:"Staff login could not finish. Please retry. No billing changes were made."},503,origin);
  }
});
