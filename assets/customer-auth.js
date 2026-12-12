/* GoKnottiness checkout customer auth: SMS OTP with verified Supabase Auth session.
 * Never trust a typed phone number as proof of identity.
 * Sessions are scoped to the development project and current browser tab.
 */
(()=>{
 "use strict";
 const cfg=window.GK_INVENTORY_CONFIG||{},base=String(cfg.url||"").replace(/\/$/,""),
   key=String(cfg.publishableKey||""),sessionKey="gk-customer-otp-v1-"+base;
 const configured=window.GK_ENVIRONMENT==="development" &&
   base==="https://zxzudirblgbrafizmvha.supabase.co" && key.startsWith("sb_publishable_");
 let session=null;
 try{const saved=sessionStorage.getItem(sessionKey);if(saved)session=JSON.parse(saved)}catch(_){session=null}
 function save(value){session=value;try{if(value)sessionStorage.setItem(sessionKey,JSON.stringify(value));else sessionStorage.removeItem(sessionKey)}catch(_){}}
 function normalizePhone(raw){
   const digits=String(raw||"").replace(/\D/g,"");
   if(!/^[6-9]\d{9}$/.test(digits))throw Error("Enter a valid 10-digit Indian mobile number");
   return "+91"+digits;
 }
 function errorMessage(data,status){
   const code=String(data?.code||data?.error_code||"");
   const message=String(data?.msg||data?.message||data?.error_description||data?.error||"");
   if(code==="phone_provider_disabled"||/Unsupported phone provider/i.test(message)){
     return "SMS OTP is not enabled for this development project. Supabase Phone authentication needs an SMS provider. No code was sent.";
   }
   return (message||"Request failed ("+status+")").slice(0,250);
 }
 async function authRequest(path,{method="GET",body,accessToken,extraHeaders}={}){
   if(!configured)throw Error("Development authentication is not available");
   const response=await fetch(base+path,{
    method,
    cache:"no-store",
    headers:{
      apikey:key,"Content-Type":"application/json",
      ...(accessToken?{Authorization:"Bearer "+accessToken}:{}),
      ...(extraHeaders||{})
    },
    ...(body===undefined?{}:{body:JSON.stringify(body)})
   });
   const raw=await response.text();
   let data;try{data=raw?JSON.parse(raw):{}}catch(_){data={}}
   if(!response.ok)throw Error(errorMessage(data,response.status));
   return data;
 }
 async function requestOtp(raw){
  const phone=normalizePhone(raw);
  await authRequest("/auth/v1/otp",{method:"POST",body:{phone,create_user:true}});
  return phone;
 }
 async function verifyOtp(phone,token){
   if(!/^\d{6}$/.test(String(token||"")))throw Error("Enter the six-digit OTP");
   const data=await authRequest("/auth/v1/verify",{
     method:"POST",body:{phone,token:String(token),type:"sms"}
   });
   const user=data?.user,authSession=data;
   if(!authSession?.access_token||!authSession?.refresh_token||
      user?.phone!==phone||!user?.phone_confirmed_at){
      throw Error("The SMS verification did not establish a confirmed phone session");
   }
   const saved={access_token:data.access_token,refresh_token:data.refresh_token,
      expires_at:Date.now()+Number(data.expires_in||3600)*1000-60000,
      phone,user_id:user.id};
   save(saved);
   return {phone,user_id:user.id};
 }
 async function ensureSession(){
  if(!session?.access_token||!session.phone)return null;
  try{
   if(session.expires_at<=Date.now()){
    const data=await authRequest("/auth/v1/token?grant_type=refresh_token",{
      method:"POST",body:{refresh_token:session.refresh_token}
    });
    if(!data?.access_token||!data?.refresh_token)throw Error("Session expired");
    save({...session,access_token:data.access_token,refresh_token:data.refresh_token,
      expires_at:Date.now()+Number(data.expires_in||3600)*1000-60000});
   }
   const user=await authRequest("/auth/v1/user",{accessToken:session.access_token});
   if(user?.id!==session.user_id||user.phone!==session.phone||!user.phone_confirmed_at)
      throw Error("Phone verification expired");
   return {phone:user.phone,user_id:user.id};
  }catch(_){save(null);return null}
 }
 async function placeOrder(name,address,lines,requestId){
   const authorized=await ensureSession();
   if(!authorized)throw Error("Please verify your phone again before placing an order");
   const data=await authRequest("/rest/v1/rpc/gk_place_online_order_verified",{
    method:"POST",accessToken:session.access_token,
    body:{p_name:name,p_address:address,p_lines:lines,p_request_id:requestId}
   });
   if(!data?.order_id)throw Error("The reservation was not confirmed");
   return data;
 }
 async function signOut(){
   const token=session?.access_token;save(null);
   if(token){try{await authRequest("/auth/v1/logout",{method:"POST",accessToken:token,extraHeaders:{"x-client-info":"gk-checkout"}})}catch(_){}}
 }
 window.GKCustomerAuth=Object.freeze({configured,normalizePhone,requestOtp,verifyOtp,ensureSession,placeOrder,signOut});
})();
