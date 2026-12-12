// DEV SAFETY: WhatsApp is disabled to prevent test messages to customers.
const origin="https://dev.goknottiness.com";
Deno.serve(req=>{
 const allowed=req.headers.get("origin")===origin;
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":allowed?origin:"null","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST,OPTIONS"};
 if(req.method==="OPTIONS")return new Response(null,{status:allowed?204:403,headers});
 return new Response(JSON.stringify({status:"disabled_in_development",message:"DEV safety: WhatsApp delivery is disabled."}),{status:409,headers});
});