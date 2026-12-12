/* Development only. Prevent test interactions from contacting the real studio. */
(function(){
 "use strict";
 document.addEventListener("click",function(event){
  const anchor=event.target instanceof Element?event.target.closest('a[href*="wa.me/"],a[href*="api.whatsapp.com/"]'):null;
  if(!anchor)return;
  event.preventDefault();event.stopImmediatePropagation();
  let note=document.querySelector(".gk-dev-toast");
  if(!note){note=document.createElement("div");note.className="gk-dev-toast";note.setAttribute("role","status");document.body.appendChild(note)}
  note.textContent="DEV ONLY — WhatsApp messaging is disabled. No real order was sent.";
  note.hidden=false;clearTimeout(window.__gkDevToastTimer);
  window.__gkDevToastTimer=setTimeout(()=>{note.hidden=true},4500);
 },true);
})();
