/* GoKnottiness inventory network client. Database is the source of truth. */
(function(){
  'use strict';
  const cfg=window.GK_INVENTORY_CONFIG||{};
  const url=(cfg.url||'').replace(/\/$/,'');
  const key=cfg.publishableKey||'';
  const configured=/^https:\/\/[^/]+\.supabase\.co$/.test(url)&&key.length>10;
  const authKey='gk_staff_session_v1';
  let staffSession=null;
  try{staffSession=JSON.parse(sessionStorage.getItem(authKey)||'null');}catch(_){staffSession=null;}
  function saveSession(session){staffSession=session;try{if(session)sessionStorage.setItem(authKey,JSON.stringify(session));else sessionStorage.removeItem(authKey)}catch(_){}}
  function messageFromError(json, status){return json?.message||json?.error_description||json?.error||`Request failed (${status})`}
  async function request(path,{method='GET',body,staff=false}={}){
    if(!configured)throw Error('Inventory database not connected yet');
    const token=staff?staffSession?.access_token:null;
    if(staff&&!token)throw Error('Staff login required');
    const headers={'apikey':key,'Content-Type':'application/json'};
    if(token)headers.Authorization=`Bearer ${token}`;
    const response=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    const raw=await response.text();let data=null;try{data=raw?JSON.parse(raw):null}catch(_){data={message:raw}};
    if(!response.ok)throw Error(messageFromError(data,response.status));
    return data;
  }
  async function signIn(email,password){
    const data=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
    saveSession({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Math.max(0,data.expires_in-60)*1000,user_id:data.user?.id});
    const ok=await request('/rest/v1/rpc/gk_is_staff',{method:'POST',staff:true,body:{}});
    if(!ok){saveSession(null);throw Error('This account is not authorized for the GoKnottiness staff area')}
    return data;
  }
  async function ensureSession(){
    if(!staffSession)return false;
    if((staffSession.expires_at||0)>Date.now())return true;
    if(!staffSession.refresh_token){saveSession(null);return false;}
    try{
      const data=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:staffSession.refresh_token}});
      saveSession({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Math.max(0,data.expires_in-60)*1000,user_id:data.user?.id});
      return true;
    }catch(_){saveSession(null);return false;}
  }
  function signOut(){saveSession(null)}
  async function available(){const rows=await request('/rest/v1/rpc/gk_available_stock',{method:'POST',body:{}});return new Map(rows.map(row=>[row.sku,row.available]));}
  async function placeOnline(name,phone,lines,requestId){return request('/rest/v1/rpc/gk_place_online_order',{method:'POST',body:{p_name:name,p_phone:phone,p_lines:lines,p_request_id:requestId}})}
  async function table(table,select,opts=''){
    if(!await ensureSession())throw Error('Staff session expired');
    return request('/rest/v1/'+table+'?select='+encodeURIComponent(select)+(opts?'&'+opts:''),{staff:true});
  }
  // Fetch the complete authenticated result in bounded pages. Supabase/PostgREST can
  // enforce a server-side max-row setting, so a single `limit=2000` is not reliable.
  async function tableAll(name,select,opts='',pageSize=500){
    if(!Number.isInteger(pageSize)||pageSize<1||pageSize>500)throw Error('Invalid page size');
    const result=[];
    for(let offset=0;offset<50000;offset+=pageSize){
      const query=(opts?opts+'&':'')+`limit=${pageSize}&offset=${offset}`;
      const rows=await table(name,select,query);
      if(!Array.isArray(rows))throw Error('Invalid inventory response');
      result.push(...rows);
      if(rows.length<pageSize)return result;
    }
    throw Error('Inventory is too large for this web dashboard export');
  }
  async function rpc(action,params){
    if(!await ensureSession())throw Error('Staff session expired');
    return request('/rest/v1/rpc/'+action,{method:'POST',staff:true,body:params});
  }
  window.GKInventory=Object.freeze({configured,available,placeOnline,signIn,signOut,ensureSession,table,tableAll,rpc,get userId(){return staffSession?.user_id||null}});
})();
