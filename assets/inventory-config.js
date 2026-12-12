/* GoKnottiness development environment: intentionally disconnected until
 * a SEPARATE Supabase project has been provisioned and seeded.
 *
 * Never use the production project URL or key in this branch.
 * Only PUBLIC Supabase URL and publishable key may be included here.
 * Service-role, gateway credentials, owner PIN and SMTP secrets remain server-side.
 *
 * To activate the isolated dev environment, replace the two empty values below
 * with the NEW test project's public URL and publishable key, then verify the
 * project ref differs from production. Do not use production customer data.
 */
(() => {
  "use strict";
  const allowedHosts = new Set(["dev.goknottiness.com", "localhost", "127.0.0.1"]);
  const prodProjectRef = "bjwdokjhjlyvxvwyqooy";
  const candidate = {
    url: "https://zxzudirblgbrafizmvha.supabase.co",
    publishableKey: "sb_publishable_qmkfTobr1tthVUqBPMD9Jg_jZ3uec8Z"
  };
  const host = window.location.hostname.toLowerCase();
  const address = candidate.url.replace(/\/$/, "");
  const validURL = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(address);
  const isProductionProject = address.includes(prodProjectRef);
  const safe = allowedHosts.has(host) && validURL && !isProductionProject &&
      candidate.publishableKey.startsWith("sb_publishable_");
  window.GK_ENVIRONMENT = "development";
  window.GK_INVENTORY_CONFIG = Object.freeze(safe ? candidate : {url:"", publishableKey:""});
  if (!safe && allowedHosts.has(host))
    console.info("GoKnottiness DEV: isolated Supabase credentials not configured. POS and orders are disabled.");
})();
