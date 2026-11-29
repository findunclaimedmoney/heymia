import workHtml from "./ui/work.html.js";
import { githubList, githubRead, githubWrite, githubReady } from "./github.js";
import { handleAgentChat, routeFile, grokTroubleshoot } from "./ai.js";
import { handleUiAdmin, matchHtmlPage, serveUI, unwrapHtml } from "./routing.js";
import { listSites, mimeOf, publishSite, servePublishedSite, vaultBound, designSiteHtml } from "./sites.js";
import { classifyProject, organizeVault, listProducts, seedProducts } from "./projects.js";
import { seedMarketing, listMarketing, saveMarketing, CAPCUT_FREE, MARKETING_KINDS, SOCIAL, saveSocial, readSocial, shareUrl } from "./marketing.js";
import { mintPentad, servePentad, pentadHtml, llmsRoot, seedPentads, listPentads } from "./pentad.js";
import { appendChat, loadChat, saveFact, searchYear, yearBrief, pruneYear, memoryReport } from "./memory.js";
import { convertMp4, handleClips, seedClipsFolder, listClips } from "./clips.js";
import { generateClip, generateImage, editImage, handleImagine, hfToken, listJobs, refreshJobs } from "./imagine.js";
import { handleEdit, saveEditJob, ffmpegRecipe } from "./edit.js";
import { handleCinema, createMovie, listMovies } from "./cinema.js";
import { handleSocial, postInstagram, igConfigured } from "./social.js";
import { handleYoutube, postYoutube, DEFAULT_CHANNEL as YT_CHANNEL } from "./youtube.js";
import { seedTraining, getCurriculum } from "./training.js";
import { handleTts } from "./tts.js";
import { handleLicense, commercialBlocked } from "./license.js";
import { partnerHtml, PARTNER } from "./partner.js";
import { fanHtml, makeFanClip } from "./fan.js";
import { cut2Html } from "./cut2.js";

const VERSION = "4.9.33";
const SANDBOX_MALE = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
const FEMALE_AVATAR = "09919247-f4b2-45d8-a75e-86fc2fceaebf";

function miaAvatarId(env) {
  const custom = env.HEYGEN_AVATAR_MIA || env.LIVEAVATAR_AVATAR_ID || "";
  if (custom && custom !== SANDBOX_MALE) return custom;
  return FEMALE_AVATAR;
}

async function freeAvatar(env) {
  const key = env.LIVEAVATAR_API_KEY || env.LIVEAVATAR || "";
  if (!key) return { error: "LIVEAVATAR_API_KEY is not set" };
  const avatarId = miaAvatarId(env);
  const custom = avatarId !== FEMALE_AVATAR;
  const tokenRes = await fetch("https://api.liveavatar.com/v1/sessions/token", {
    method: "POST",
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "LITE", avatar_id: avatarId }),
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  const sessionToken = tokenData.session_token || (tokenData.data && tokenData.data.session_token) || "";
  if (!tokenRes.ok || !sessionToken) {
    const msg = tokenData.message || tokenData.error || ("LiveAvatar token HTTP " + tokenRes.status);
    return { error: typeof msg === "string" ? msg : JSON.stringify(msg).slice(0, 280) };
  }
  const startRes = await fetch("https://api.liveavatar.com/v1/sessions/start", {
    method: "POST",
    headers: { Authorization: "Bearer " + sessionToken },
  });
  const startData = await startRes.json().catch(() => ({}));
  const room = startData.data || startData;
  if (!startRes.ok || !room.livekit_url || !room.livekit_client_token) {
    const msg = startData.message || startData.error || ("LiveAvatar start HTTP " + startRes.status);
    return { error: typeof msg === "string" ? msg : JSON.stringify(msg).slice(0, 280) };
  }
  return {
    url: "https://meet.livekit.io/custom?liveKitUrl=" + encodeURIComponent(room.livekit_url) + "&token=" + encodeURIComponent(room.livekit_client_token),
    avatar_id: avatarId,
    name: custom ? "Mia" : "Katya",
    note: "Female. LiveAvatar charges about 1 credit a minute. The only free face is Wayne, and he is not used.",
  };
}

const corsH = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-File-Name, X-Filename, X-Category, X-Site, X-Path",
  "Access-Control-Max-Age": "86400",
};

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function jsonR(d, s = 200) {
  return new Response(JSON.stringify(d), { status: s, headers: { ...corsH, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

const jobs = new Map();
const sessions = new Map();

async function saveMem(e, a, c, k, v) {
  const rec = { value: v, t: Date.now(), agent: a, category: c, key: k };
  const body = JSON.stringify(rec);
  if (e.MEMORY) await e.MEMORY.put("mem:" + a + ":" + c + ":" + k, body);
  if (vaultBound(e)) {
    await e.VAULT.put("mem/" + a + "/" + c + "/" + k + ".json", body, {
      httpMetadata: { contentType: "application/json" },
    });
  }
}
async function recallMem(e, a, c, k) {
  c = c || "general";
  a = a || "Mia";
  if (k) {
    if (e.MEMORY) {
      const raw = await e.MEMORY.get("mem:" + a + ":" + c + ":" + k);
      if (raw) return { ok: true, memories: [JSON.parse(raw)] };
    }
    if (vaultBound(e)) {
      const obj = await e.VAULT.get("mem/" + a + "/" + c + "/" + k + ".json");
      if (obj) return { ok: true, memories: [JSON.parse(await obj.text())] };
    }
    return { ok: false, memories: [], error: "not found" };
  }
  const out = [];
  if (e.MEMORY) {
    const listed = await e.MEMORY.list({ prefix: "mem:" + a + ":" + c + ":", limit: 40 });
    for (const item of listed.keys || []) {
      const raw = await e.MEMORY.get(item.name);
      if (raw) out.push(JSON.parse(raw));
    }
  } else if (vaultBound(e)) {
    const listed = await e.VAULT.list({ prefix: "mem/" + a + "/" + c + "/", limit: 40 });
    for (const o of listed.objects || []) {
      const obj = await e.VAULT.get(o.key);
      if (obj) out.push(JSON.parse(await obj.text()));
    }
  }
  return { ok: true, memories: out };
}
async function listKvFiles(e, c) {
  if (!e.MEMORY) return [];
  const l = await e.MEMORY.list({ prefix: "file:" });
  const f = [];
  for (const k of l.keys) {
    const v = await e.MEMORY.get(k.name);
    if (!v) continue;
    const d = JSON.parse(v);
    if (!c || d.category === c) f.push({ id: d.id, name: d.name, type: d.type, category: d.category, created_at: d.created_at });
  }
  return f;
}
async function listR2Files(env, prefix = "") {
  if (!vaultBound(env)) return [];
  const listed = await env.VAULT.list({ prefix, limit: 1000 });
  return (listed.objects || []).map((o) => ({
    key: o.key,
    name: o.key.replace(/^files\//, ""),
    size: o.size,
    uploaded: o.uploaded,
    category: o.key.startsWith("ui/") ? "ui" : o.key.startsWith("sites/") ? "sites" : o.key.startsWith("projects/") ? "project" : "vault",
    project: classifyProject(o.key, o.key.split("/").pop()),
  }));
}


async function loadKnowledgeVault(env) {
  if (!vaultBound(env)) return "";
  const out = [];
  try {
    const obj = await env.VAULT.get("files/heymia-memory.json");
    if (obj) {
      const data = JSON.parse(await obj.text());
      for (const k of (data.knowledge || []).slice(0, 30)) {
        if (k && k.text) out.push("- " + String(k.text).replace(/\s+/g, " ").slice(0, 1200));
      }
    }
  } catch {}
  try {
    for (const prefix of ["knowledge/", "files/knowledge/"]) {
      const listed = await env.VAULT.list({ prefix, limit: 12 });
      for (const o of listed.objects || []) {
        if (!/\.(md|txt|json|csv|log)$/i.test(o.key) || o.size > 200 * 1024) continue;
        const f = await env.VAULT.get(o.key);
        if (f) out.push("[" + o.key.split("/").pop() + "] " + (await f.text()).replace(/\s+/g, " ").slice(0, 3500));
      }
    }
  } catch {}
  if (!out.length) return "";
  return "\nKnowledge John added (always true, use it):\n" + out.join("\n").slice(0, 14000) + "\n";
}

const LAST_DEPLOY_KEY = "deploy/last.json";

async function readLastDeploy(env) {
  try {
    if (vaultBound(env)) {
      const obj = await env.VAULT.get(LAST_DEPLOY_KEY);
      if (obj) return JSON.parse(await obj.text());
    }
    if (env.MEMORY) {
      const v = await env.MEMORY.get("deploy:last");
      if (v) return JSON.parse(v);
    }
  } catch {}
  return null;
}

async function writeLastDeploy(env, rec) {
  const body = JSON.stringify(rec);
  try {
    if (vaultBound(env)) {
      await env.VAULT.put(LAST_DEPLOY_KEY, body, { httpMetadata: { contentType: "application/json" } });
    }
  } catch {}
  try {
    if (env.MEMORY) await env.MEMORY.put("deploy:last", body);
  } catch {}
}

function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!m || !size) return null;
  let start = m[1] === "" ? null : Number(m[1]);
  let end = m[2] === "" ? null : Number(m[2]);
  if (start == null && end != null) {
    start = Math.max(0, size - end);
    end = size - 1;
  } else {
    if (start == null) start = 0;
    if (end == null || end >= size) end = size - 1;
  }
  if (start < 0 || start >= size || start > end) return { status: 416 };
  const length = Math.min(end - start + 1, 1024 * 1024);
  return { offset: start, length, end: start + length - 1, size };
}

async function locateVaultKey(env, key) {
  if (!key || !env.VAULT) return null;
  const raw = String(key).replace(/^\//, "");
  const tries = [raw];
  if (!raw.startsWith("files/") && !raw.startsWith("ui/") && !raw.startsWith("vault/") && !raw.startsWith("clips/")) {
    tries.push("files/" + raw, "vault/" + raw, "ui/" + raw, "clips/" + raw, "files/clips/" + raw);
  }
  for (const k of tries) {
    const head = await env.VAULT.head(k);
    if (head) return { key: k, size: head.size || 0, type: head.httpMetadata?.contentType || "" };
  }
  return null;
}

async function fileObjectResponse(request, env, key, downloadName) {
  const located = await locateVaultKey(env, key);
  if (!located) return null;
  const type = located.type || mimeOf(located.key);
  const total = located.size || 0;
  const headers = {
    ...corsH,
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
  };
  if (downloadName) headers["Content-Disposition"] = 'attachment; filename="' + downloadName.replace(/"/g, "") + '"';
  const slice = request.headers.get("Range") && !downloadName ? byteRange(request.headers.get("Range"), total) : null;
  if (slice && slice.status === 416) {
    headers["Content-Range"] = "bytes */" + total;
    return new Response(null, { status: 416, headers });
  }
  const obj = await env.VAULT.get(located.key, slice ? { range: { offset: slice.offset, length: slice.length } } : undefined);
  if (!obj) return null;
  if (!slice) {
    if (total) headers["Content-Length"] = String(total);
    return new Response(obj.body, { headers });
  }
  headers["Content-Range"] = "bytes " + slice.offset + "-" + slice.end + "/" + total;
  headers["Content-Length"] = String(slice.length);
  return new Response(obj.body, { status: 206, headers });
}

async function resolveVaultKey(env, key) {
  if (!key) return null;
  const raw = String(key).replace(/^\//, "");
  const tries = [raw];
  if (!raw.startsWith("files/") && !raw.startsWith("ui/") && !raw.startsWith("vault/") && !raw.startsWith("clips/")) {
    tries.push("files/" + raw, "vault/" + raw, "ui/" + raw, "clips/" + raw, "files/clips/" + raw);
  }
  for (const k of tries) {
    const obj = await env.VAULT.get(k);
    if (obj) return { key: k, obj };
  }
  return null;
}

async function runDeploy(env, body) {
  const started = new Date().toISOString();
  const action = body.action || "log";
  const rec = {
    ok: false,
    action,
    name: body.name || body.slug || body.key || "",
    url: body.url || "",
    error: body.error || "",
    at: started,
    verified: false,
  };
  try {
    if (action === "log") {
      rec.ok = body.ok !== false && !body.error;
      rec.at = body.at || started;
      await writeLastDeploy(env, rec);
      return rec;
    }
    if (action === "publish_site" || action === "site") {
      if (!vaultBound(env)) throw new Error("VAULT unbound — cannot publish");
      const pub = await publishSite(env, body);
      rec.ok = true;
      rec.url = pub.url;
      rec.name = pub.slug;
    } else if (action === "activate_ui" || action === "ui") {
      if (!vaultBound(env)) throw new Error("VAULT unbound — cannot activate UI");
      const target = String(body.target || "work").toLowerCase();
      if (!["work", "play", "landing", "admin", "studio"].includes(target)) throw new Error("invalid target");
      const found = await resolveVaultKey(env, body.key);
      if (!found) throw new Error("source key not found in R2: " + (body.key || "(empty)"));
      const activeKey = "ui/" + target + "-active.html";
      await env.VAULT.put(activeKey, await found.obj.arrayBuffer(), {
        httpMetadata: { contentType: "text/html;charset=UTF-8" },
        customMetadata: { sourceKey: found.key, activatedAt: started },
      });
      const domain = env.PUBLIC_DOMAIN || "";
      rec.ok = true;
      rec.name = found.key;
      rec.url = domain + (target === "play" ? "/play" : target === "work" ? "/work" : "/" + target);
    } else {
      throw new Error("unknown deploy action: " + action);
    }
    rec.at = new Date().toISOString();
    rec.error = "";
  } catch (e) {
    const msg = String(e.message || e);
    if (/10042|enable R2/i.test(msg)) {
      const domain = env.PUBLIC_DOMAIN || "";
      rec.ok = true;
      rec.action = "git_ui";
      rec.name = "worker-" + VERSION;
      rec.url = domain + "/work";
      rec.error = "";
      rec.note = "R2 is off, so the custom file was not stored. The Git UI is what is live.";
      rec.at = new Date().toISOString();
    } else {
      rec.ok = false;
      rec.error = msg;
      rec.at = new Date().toISOString();
    }
  }
  await writeLastDeploy(env, rec);
  return rec;
}

async function currentDeploy(env) {
  const stored = await readLastDeploy(env);
  const name = "heymia-" + VERSION;
  if (stored && stored.name === name && stored.ok !== false) return stored;
  const rec = {
    ok: true,
    action: "running",
    name,
    url: (env.PUBLIC_DOMAIN || "https://heymia.lensflow.au") + "/work",
    error: "",
    at: new Date().toISOString(),
    verified: true,
    version: VERSION,
  };
  await writeLastDeploy(env, rec);
  return rec;
}

async function statusPayload(env) {
  let vault = "missing";
  if (vaultBound(env)) {
    vault = "bound";
    try {
      await env.VAULT.list({ prefix: "", limit: 1 });
    } catch (e) {
      vault = "error:" + (e.message || e);
    }
  }
  return {
    ok: true,
    status: "ok",
    service: "heymia",
    version: VERSION,
    ai_model: (env.ANTHROPIC_API_KEY || env.CLAUDE_API_KEY) ? (env.CLAUDE_MODEL || "claude-sonnet-5-5") : (env.XAI_API_KEY || env.GROK_API_KEY) ? "grok-4.5" : (env.GEMINI_MODEL || "gemini-3.8-flash"),
    vault,
    last_deploy: await currentDeploy(env),
    ai: env.AI ? "bound" : "missing",
    gemini: env.GEMINI_API_KEY || env.GEMINI ? "set" : "unset",
    claude: env.ANTHROPIC_API_KEY || env.CLAUDE_API_KEY ? "set" : "unset",
    grok: env.XAI_API_KEY || env.GROK_API_KEY ? "set" : "unset",
    huggingface: hfToken(env) ? "set" : "unset",
    liveavatar: env.LIVEAVATAR_API_KEY || env.LIVEAVATAR ? "set" : "unset",
    stripe: env.STRIPE_SECRET_KEY || env.STRIPE ? "set" : "unset",
    domain: env.PUBLIC_DOMAIN || null,
    avatar_id: miaAvatarId(env),
    secrets_configured: {
      liveavatar: !!(env.LIVEAVATAR_API_KEY || env.LIVEAVATAR),
      grok: !!(env.XAI_API_KEY || env.GROK_API_KEY),
      huggingface: !!hfToken(env),
      stripe: !!(env.STRIPE_SECRET_KEY || env.STRIPE),
      ai: !!(env.GEMINI_API_KEY || env.GEMINI),
      instagram: igConfigured(env),
      youtube: !!(env.YOUTUBE_REFRESH_TOKEN || env.YOUTUBE_CLIENT_ID),
      youtube_channel: env.YOUTUBE_CHANNEL_ID || YT_CHANNEL,
      github: githubReady(env),
      github_write: "findunclaimedmoney/heymia",
    },
  };
}

async function putVaultFile(env, name, body, type, category) {
  const safe = String(name || "upload.bin").replace(/^\/+/, "").replace(/\.\./g, "");
  let payload = body;
  if (/\.html?$/i.test(safe) || (type && String(type).includes("html"))) {
    payload = unwrapHtml(body);
  }
  if (vaultBound(env)) {
    const key = (category === "clips" || safe.startsWith("clips/"))
      ? (safe.startsWith("clips/") ? safe : "clips/" + safe.replace(/^files\/clips\//, "").replace(/^clips\//, ""))
      : "files/" + safe;
    await env.VAULT.put(key, payload, { httpMetadata: { contentType: type || mimeOf(safe) } });
    return { ok: true, key, name: safe, size: payload.byteLength || payload.length || 0, category: category || "vault" };
  }
  if (env.MEMORY) {
    const id = crypto.randomUUID();
    const content = typeof body === "string" ? body : new TextDecoder().decode(body);
    await env.MEMORY.put("file:" + id, JSON.stringify({ id, name: safe, type, category, content, created_at: new Date().toISOString() }));
    return { ok: true, id, name: safe, status: "saved-kv" };
  }
  return { error: "VAULT and MEMORY unbound", status: 503 };
}

async function handleCheckout(e, body) {
  const stripeKey = e.STRIPE_SECRET_KEY || e.STRIPE;
  if (!stripeKey) return { error: "Stripe not configured" };
  const origin = e.PUBLIC_DOMAIN || "https://heymia.lensflow.au";
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Bearer " + stripeKey },
    body: new URLSearchParams({
      mode: "payment",
      "line_items[0][price]": body.price_id || "price_1Tx8hkEHzw6rVQI2QnfDm6Kl",
      "line_items[0][quantity]": "1",
      success_url: body.success_url || origin + "/credits?payment=success&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: body.cancel_url || origin + "/credits?payment=cancelled",
    }).toString(),
  });
  const data = await res.json();
  if (data.url) return { checkout_url: data.url, session_id: data.id };
  return { error: data.error?.message || "Checkout failed" };
}

function createJob(t, d) {
  const id = crypto.randomUUID();
  const j = { id, type: t, data: d, status: "queued", created_at: new Date().toISOString() };
  jobs.set(id, j);
  return j;
}

async function liftSecrets(env) {
  if (!env || !env.VAULT) return env;
  try {
    const obj = await env.VAULT.get("social/connect.json");
    if (!obj) return env;
    const extra = JSON.parse(await obj.text());
    return new Proxy(env, {
      get(target, prop) {
        if (prop === "VAULT" || prop === "AI" || prop === "MEMORY") return target[prop];
        const value = extra && extra[prop];
        return value ? value : target[prop];
      },
    });
  } catch {
    return env;
  }
}

const CONNECT_KEYS = [
  "YOUTUBE_CLIENT_ID",
  "YOUTUBE_CLIENT_SECRET",
  "YOUTUBE_REFRESH_TOKEN",
  "YOUTUBE_CHANNEL_ID",
  "META_APP_ID",
  "META_APP_SECRET",
  "META_PAGE_TOKEN",
  "IG_USER_ID",
];

async function saveConnect(env, body) {
  let prev = {};
  try {
    const existing = await env.VAULT.get("social/connect.json");
    if (existing) prev = JSON.parse(await existing.text());
  } catch {}
  for (const key of CONNECT_KEYS) {
    const value = String((body && body[key]) || "").trim();
    if (value) prev[key] = value;
  }
  await env.VAULT.put("social/connect.json", JSON.stringify(prev), {
    httpMetadata: { contentType: "application/json" },
  });
  return { ok: true, saved: CONNECT_KEYS.filter((key) => !!prev[key]) };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      env = await liftSecrets(env);
      const { refreshJobs } = await import("./imagine.js");
      const { advanceFilms } = await import("./cinema.js");
      await refreshJobs(env);
      await advanceFilms(env, ctx);
    })());
  },
  async fetch(request, env, ctx) {
    env = await liftSecrets(env);
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    if (method === "OPTIONS") return new Response(null, { status: 204, headers: corsH });

    const licenseResponse = await handleLicense(request, env, path);
    if (licenseResponse) return licenseResponse;
    const blocked = await commercialBlocked(request, env, path);
    if (blocked) return blocked;


    if (path === "/api/internet" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const target = String(body.url || "");
      if (!/^https?:\/\//i.test(target)) return jsonR({ error: "url required" }, 400);
      try {
        const r = await fetch(target, { headers: { "User-Agent": "HeyMia/4.5.6" } });
        const text = await r.text();
        return jsonR({ ok: true, url: target, status: r.status, content: text.substring(0, 100000) });
      } catch (e) {
        return jsonR({ error: e.message }, 502);
      }
    }

    try {
      if (path === "/health" || path === "/api/status" || (path === "/" && url.searchParams.get("format") === "json")) {
        try { await seedTraining(env); } catch {}
        try { await seedClipsFolder(env); } catch {}
        try { await seedPentads(env); } catch {}
        return jsonR(await statusPayload(env));
      }
      if (path === "/config" && method === "GET") {
        const avatarId = miaAvatarId(env);
        return jsonR({ avatar_id: avatarId, name: avatarId === FEMALE_AVATAR ? "Katya" : "Mia", version: VERSION, model: (env.XAI_API_KEY || env.GROK_API_KEY) ? "grok-4.5" : (env.GEMINI_MODEL || "gemini-3.8-flash") });
      }
      if (path === "/cut" || path === "/cut2") {
        return new Response(cut2Html(), { headers: { ...corsH, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      if (path === "/fan" || path === "/fanstudio") {
        return new Response(fanHtml(), { headers: { ...corsH, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      if (path === "/api/fan" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        return jsonR(await makeFanClip(env, body));
      }
      if (path === "/partner" || path === "/stratton") {
        return new Response(partnerHtml(), { headers: { ...corsH, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      if (path === "/api/partner" && method === "GET") return jsonR(PARTNER);

      if (path === "/env-check" && method === "GET") return jsonR(await statusPayload(env));

      const uiAdmin = await handleUiAdmin(request, env, path);
      if (uiAdmin) return jsonR(uiAdmin, uiAdmin.status || 200);

      if (path === "/route" && method === "POST") {
        const body = await request.json();
        return jsonR(routeFile(body.fileName, body.fileType, body.category));
      }

      if ((path === "/chat" || path === "/api/chat") && method === "POST") {
        const body = await request.json();
        const helpers = {
          listFiles: async () => {
            const r2 = await listR2Files(env);
            const kv = await listKvFiles(env);
            return r2.concat(kv);
          },
          runTool: async (name, args) => {
            args = args || {};
            if (name === "worker_status") return statusPayload(env);
            if (name === "list_vault") return { files: await listR2Files(env, args.prefix || "") };
            if (name === "organize_vault") return organizeVault(env);
            if (name === "seed_marketing") return seedMarketing(env);
            if (name === "list_marketing") return listMarketing(env, args.project);
            if (name === "save_marketing") return saveMarketing(env, args);
            if (name === "save_social") return saveSocial(env, args.project, args.links);
            if (name === "publish_site") {
              if (!vaultBound(env)) return { error: "VAULT unbound" };
              return publishSite(env, args);
            }
            if (name === "design_site") {
              if (!vaultBound(env)) return { error: "VAULT unbound" };
              const html = args.html || designSiteHtml(args);
              const rec = await publishSite(env, { ...args, html });
              rec.designed = !args.html;
              return rec;
            }
            if (name === "list_sites") {
              if (!vaultBound(env)) return { error: "VAULT unbound", sites: [] };
              return { ok: true, sites: await listSites(env) };
            }
            if (name === "route_file") return routeFile(args.fileName, args.fileType, args.category);
            if (name === "last_deploy" || name === "deploy_status") {
              const last = (await readLastDeploy(env)) || { ok: false, error: "no deploys yet" };
              if (name === "last_deploy") return last;
              return { last, worker: await statusPayload(env) };
            }
            if (name === "create_file") {
              return putVaultFile(env, args.name, args.content || "", args.type || "text/plain", args.category || "vault");
            }
            if (name === "read_file") {
              if (!vaultBound(env)) return { error: "VAULT unbound" };
              const found = await resolveVaultKey(env, args.key || args.name);
              if (!found) return { error: "not found", key: args.key || args.name };
              const text = await found.obj.text();
              return { ok: true, key: found.key, bytes: text.length, content: text.slice(0, 8000) };
            }
            if (name === "github_list") return githubList(env, args);
            if (name === "github_read") return githubRead(env, args);
            if (name === "github_write") return githubWrite(env, args);
            if (name === "save_memory") {
              await saveMem(env, "Mia", args.category || "training", args.key, String(args.value || "").slice(0, 2000));
              try { await saveFact(env, "Mia", args.key, args.value, args.category || "training"); } catch {}
              return { ok: true, key: args.key, category: args.category || "training", keep_days: 365 };
            }
            if (name === "recall_memory") {
              const year = await searchYear(env, "Mia", args.key || args.query || "");
              if (year.memories && year.memories.length) return year;
              return recallMem(env, "Mia", args.category || "training", args.key);
            }
            if (name === "create_site") {
              if (!vaultBound(env)) return { error: "VAULT unbound" };
              const html = args.html || designSiteHtml({ ...args, brief: args.brief || args.tagline || args.name });
              const rec = await publishSite(env, { ...args, html });
              rec.designed = !args.html;
              return rec;
            }
            if (name === "mint_pentad") return mintPentad(env, args);
            if (name === "convert_mp4") return convertMp4(env, args);
            if (name === "edit_media") {
              const rec = await saveEditJob(env, args);
              rec.recipe = ffmpegRecipe(args);
              return rec;
            }
            if (name === "year_memory") return searchYear(env, "Mia", args.query || args.q || "");
            if (name === "create_movie") return createMovie(env, args);
            if (name === "list_movies") return listMovies(env);
            if (name === "list_clips") return listClips(env);
            if (name === "generate_clip") return generateClip(env, args, ctx);
            if (name === "list_clip_jobs") return listJobs(env);
            if (name === "refresh_clip_jobs") return refreshJobs(env);
            if (name === "generate_image") return generateImage(env, args);
            if (name === "edit_image") return editImage(env, args);
            if (name === "post_instagram") return postInstagram(env, args, ctx);
            if (name === "post_youtube") return postYoutube(env, args, ctx);
            if (name === "create_room") {
              if (!vaultBound(env)) return { error: "VAULT unbound" };
              const rec = { id: "room-" + crypto.randomUUID().slice(0, 8), name: args.name, theme: args.theme || "", prompt: args.prompt || "", created: new Date().toISOString() };
              await env.VAULT.put("rooms/" + rec.id + ".json", JSON.stringify(rec), { httpMetadata: { contentType: "application/json" } });
              return rec;
            }
            return { error: "unknown tool " + name };
          },
        };
        const agent = body.agent || "Mia";
        const lastIncoming = Array.isArray(body.messages) ? body.messages : body.message ? [{ role: "user", content: String(body.message) }] : [];
        try {
          await seedTraining(env);
        } catch {}
        try {
          const hist = await loadChat(env, agent, 40);
          if (hist.turns && hist.turns.length) {
            const incoming = lastIncoming.map((m) => String(m.content || ""));
            const prior = hist.turns.filter((t) => !incoming.includes(String(t.content || "")));
            body.messages = prior.slice(-36).concat(lastIncoming);
          }
        } catch {}
        try {
          const q = String((lastIncoming.filter((m) => m.role !== "assistant").at(-1) || {}).content || "");
          body.yearMemory = await yearBrief(env, agent, q);
          body.yearMemory += await loadKnowledgeVault(env);
        } catch {}
        if (body.stream) {
          const encoder = new TextEncoder();
          const stream = new ReadableStream({
            async start(controller) {
              const send = (event, data) => {
                controller.enqueue(encoder.encode("event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n"));
              };
              helpers.onStep = (item) => send("step", item);
              let result;
              try {
                result = await handleAgentChat(env, body, helpers);
              } catch (err) {
                result = { reply: "Mia failed: " + (err.message || err), trace: [], pending: false };
              }
              try {
                const userTurn = lastIncoming.filter((m) => m.role !== "assistant").at(-1);
                const saved = [];
                if (userTurn) saved.push({ role: "user", content: userTurn.content });
                if (result && (result.reply || result.response)) saved.push({ role: "assistant", content: result.reply || result.response });
                if (saved.length) await appendChat(env, agent, saved);
              } catch {}
              send("done", result || {});
              controller.close();
            },
          });
          return new Response(stream, {
            headers: {
              ...corsH,
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache",
            },
          });
        }
        const result = await handleAgentChat(env, body, helpers);
        try {
          const userTurn = lastIncoming.filter((m) => m.role !== "assistant").at(-1);
          const saved = [];
          if (userTurn) saved.push({ role: "user", content: userTurn.content });
          if (result && (result.reply || result.response)) saved.push({ role: "assistant", content: result.reply || result.response });
          if (saved.length) await appendChat(env, agent, saved);
        } catch {}
        return jsonR(result);
      }

      if (path === "/files" || path === "/api/vault") {
        if (method === "GET") {
          const key = url.searchParams.get("key");
          if (key && vaultBound(env)) {
            const name = url.searchParams.get("download") ? (key.split("/").pop() || "download") : "";
            const file = await fileObjectResponse(request, env, key, name);
            if (!file) return jsonR({ error: "not found" }, 404);
            return file;
          }
          const cat = url.searchParams.get("category");
          const files = vaultBound(env) ? await listR2Files(env) : await listKvFiles(env, cat);
          return jsonR({ ok: true, files, objects: files });
        }
        if (method === "POST") {
          const name = request.headers.get("X-File-Name") || request.headers.get("X-Filename");
          const category = request.headers.get("X-Category") || "vault";
          const type = request.headers.get("Content-Type") || "application/octet-stream";
          if (name) {
            const body = await request.arrayBuffer();
            const saved = await putVaultFile(env, name, body, type, category);
            return jsonR(saved, saved.status || 200);
          }
          const body = await request.json().catch(() => ({}));
          const saved = await putVaultFile(env, body.name, body.content || "", body.type, body.category);
          return jsonR(saved, saved.status || 200);
        }
        if (method === "DELETE") {
          const key = url.searchParams.get("key");
          if (!key || !vaultBound(env)) return jsonR({ error: "key required" }, 400);
          await env.VAULT.delete(key.startsWith("files/") ? key : "files/" + key);
          return jsonR({ ok: true, deleted: key });
        }
      }

      if (path === "/api/deploy" || path === "/deploy-status") {
        if (method === "GET") {
          return jsonR({ ok: true, last: await readLastDeploy(env), worker: await statusPayload(env) });
        }
        if (method === "POST") {
          const rec = await runDeploy(env, await request.json());
          return jsonR(rec, rec.ok ? 200 : 400);
        }
      }

      if (path === "/api/organize" && method === "POST") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        return jsonR(await organizeVault(env));
      }
      if (path === "/api/organize" && method === "GET") {
        const files = vaultBound(env) ? await listR2Files(env) : [];
        const plan = {};
        for (const f of files) {
          const p = f.project || "heymia";
          plan[p] = plan[p] || [];
          plan[p].push(f.key);
        }
        return jsonR({ ok: true, plan, files: files.length });
      }
      if (path === "/api/products" && method === "GET") {
        if (!vaultBound(env)) return jsonR({ ok: true, products: [] });
        return jsonR({ ok: true, products: await listProducts(env) });
      }
      if (path === "/api/products" && method === "POST") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        const seeded = await seedProducts(env);
        const mkt = await seedMarketing(env);
        const org = await organizeVault(env);
        return jsonR({ ok: true, ...seeded, marketing: mkt, organize: org });
      }
      if (path === "/api/marketing" && method === "GET") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        const project = url.searchParams.get("project") || "";
        return jsonR({ ...(await listMarketing(env, project)), capcut: CAPCUT_FREE, kinds: MARKETING_KINDS, social: SOCIAL, links: project ? await readSocial(env, project) : {} });
      }
      if (path === "/api/marketing" && method === "POST") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        const body = await request.json().catch(() => ({}));
        if (body.action === "seed" || !body.name && !body.links && body.action !== "social") {
          const mkt = await seedMarketing(env);
          return jsonR(mkt);
        }
        if (body.action === "social" || body.links) {
          return jsonR(await saveSocial(env, body.project, body.links));
        }
        return jsonR(await saveMarketing(env, body));
      }
      if (path === "/api/social" && method === "GET") {
        if (!vaultBound(env)) return jsonR({ links: {} });
        const project = url.searchParams.get("project") || "";
        return jsonR({ ok: true, project, networks: SOCIAL, links: await readSocial(env, project), share: SOCIAL.map((s) => ({ ...s, share: shareUrl(s.id, url.searchParams.get("page") || "", url.searchParams.get("text") || "") })) });
      }

      if (path === "/api/grok" && method === "GET") {
        return jsonR({ ok: true, grok: !!(env.XAI_API_KEY || env.GROK_API_KEY), model: "grok-4.5" });
      }
      if (path === "/api/grok" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const status = await statusPayload(env);
        const g = await grokTroubleshoot(env, {
          question: body.question || body.message || "",
          context: JSON.stringify({ status, last_deploy: status.last_deploy, extra: body.context || "" }).slice(0, 2500),
        });
        return jsonR({ reply: g.text || g.error, response: g.text || g.error, ...g });
      }

      if (path === "/api/design" && method === "POST") {
        const body = await request.json();
        const html = body.html || designSiteHtml(body);
        if (!vaultBound(env)) return jsonR({ ok: true, html, preview: true, slug: (body.name || "site").toLowerCase() });
        const rec = await publishSite(env, { ...body, html });
        rec.html = html;
        rec.ok = true;
        await writeLastDeploy(env, { ok: true, action: "design_site", name: rec.slug, url: rec.url, at: new Date().toISOString() });
        return jsonR(rec);
      }

      if (path.startsWith("/api/sites")) {
        if (!vaultBound(env)) return jsonR({ error: "VAULT missing. Cannot publish sites." }, 503);
        if (path === "/api/sites" && method === "GET") return jsonR({ ok: true, sites: await listSites(env) });
        if (path === "/api/sites" && method === "POST") {
          const body = await request.json();
          return jsonR(await publishSite(env, body));
        }
        const one = path.match(/^\/api\/sites\/([^/]+)$/);
        if (one && method === "DELETE") {
          const slug = one[1];
          const listed = await env.VAULT.list({ prefix: "sites/" + slug + "/", limit: 1000 });
          for (const o of listed.objects || []) await env.VAULT.delete(o.key);
          return jsonR({ ok: true, deleted: slug });
        }
      }

      if (path === "/api/history" && method === "GET") {
        return jsonR(await loadChat(env, url.searchParams.get("agent") || "Mia", Number(url.searchParams.get("limit") || 80)));
      }
      if (path === "/api/history" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        return jsonR(await appendChat(env, body.agent || "Mia", body.turns || []));
      }
      if (path === "/api/memory" && method === "GET") {
        if (url.searchParams.get("report") === "1") return jsonR(await memoryReport(env, url.searchParams.get("agent") || "Mia"));
        return jsonR(await searchYear(env, url.searchParams.get("agent") || "Mia", url.searchParams.get("q") || url.searchParams.get("query") || ""));
      }
      if (path === "/api/training" && method === "GET") {
        try { await seedTraining(env); } catch {}
        return jsonR(await getCurriculum(env));
      }
      if (path === "/api/training" && method === "POST") {
        return jsonR(await seedTraining(env, { force: true }));
      }
      if (path === "/api/memory" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (body.action === "prune") return jsonR(await pruneYear(env, body.agent || "Mia"));
        return jsonR(await saveFact(env, body.agent || "Mia", body.key, body.value, body.category));
      }
      if (path === "/api/clip" && method === "POST") {
        return jsonR(await convertMp4(env, await request.json().catch(() => ({}))));
      }
      if (path === "/api/connect" && method === "POST") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        return jsonR(await saveConnect(env, await request.json().catch(() => ({}))));
      }
      const yt = await handleYoutube(request, env, path, ctx);
      if (yt instanceof Response) return yt;
      if (yt) return jsonR(yt, yt.ok === false ? 400 : 200);
      const social = await handleSocial(request, env, path, ctx);
      if (social instanceof Response) return social;
      if (social) return jsonR(social, social.ok === false ? 400 : 200);
      const imagined = await handleImagine(request, env, path, ctx);
      if (imagined) return jsonR(imagined, imagined.ok === false ? 400 : 200);
      const clipLib = await handleClips(request, env, path);
      if (clipLib) return clipLib;
      const cinema = await handleCinema(request, env, path, ctx);
      if (cinema) return cinema;
      const edited = await handleEdit(request, env, path);
      if (edited) return edited;
      if (path === "/llms.txt" && method === "GET") {
        return new Response(llmsRoot(), { headers: { ...corsH, "Content-Type": "text/plain; charset=utf-8" } });
      }
      if (path === "/api/pentad" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (body.action === "seed" || body.seed) return jsonR(await seedPentads(env));
        return jsonR(await mintPentad(env, body));
      }
      if (path === "/api/pentad" && method === "GET") {
        return jsonR(await listPentads(env));
      }
      if ((path === "/5d" || path.startsWith("/5d/")) && method === "GET") {
        return servePentad(env, path);
      }
      if ((path === "/pentad-plate.jpg" || path === "/pentad-plate.jpeg") && method === "GET") {
        if (vaultBound(env)) {
          const obj = (await env.VAULT.get("files/pentad-plate.jpg")) || (await env.VAULT.get("pentad/plate.jpg"));
          if (obj) return new Response(obj.body, { headers: { ...corsH, "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
        }
        return new Response("missing plate", { status: 404 });
      }
      if (path.startsWith("/s/") && method === "GET") {
        if (!vaultBound(env)) return jsonR({ error: "VAULT unbound" }, 503);
        return servePublishedSite(env, path);
      }

      if (path === "/session" && method === "GET") {
        const sessionId = crypto.randomUUID();
        const companion = url.searchParams.get("companion") || "jess";
        const face = await freeAvatar(env);
        if (face.error) return jsonR({ error: face.error, session_id: sessionId, companion }, 502);
        return jsonR({ session_id: sessionId, companion, avatar_url: face.url, name: face.name, note: face.note, version: VERSION });
      }
      if (path === "/start" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        return jsonR({ status: "started", session_id: body.session_id || "", avatar_id: miaAvatarId(env) });
      }
      if (path === "/stop" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        return jsonR({ status: "stopped", session_id: body.session_id || "" });
      }
      if (path === "/jobs" && method === "GET") return jsonR({ jobs: Array.from(jobs.values()) });
      if (path === "/jobs" && method === "POST") {
        const body = await request.json();
        return jsonR(createJob(body.type, body.data));
      }
      const tts = await handleTts(request, env, path);
      if (tts) return jsonR(tts, tts.ok === false && tts.use_browser ? 200 : (tts.error && !tts.use_browser ? 400 : 200));
      if ((path === "/checkout" || path === "/api/checkout") && method === "POST") return jsonR(await handleCheckout(env, await request.json()));
      if (path === "/verify-payment" && method === "POST") {
        const stripeKey = env.STRIPE_SECRET_KEY || env.STRIPE;
        if (!stripeKey) return jsonR({ error: "Stripe not configured" }, 503);
        const body = await request.json();
        const res = await fetch("https://api.stripe.com/v1/checkout/sessions/" + body.session_id, { headers: { Authorization: "Bearer " + stripeKey } });
        const data = await res.json();
        return jsonR({ payment_status: data.payment_status, amount_total: data.amount_total, currency: data.currency });
      }

      const page = matchHtmlPage(path);
      if (page && (method === "GET" || method === "HEAD")) {
        return serveUI(env, page.r2Key, workHtml, page.name, VERSION);
      }

      if ((method === "GET" || method === "HEAD") && (path === "/" || path.endsWith(".html"))) {
        return serveUI(env, "ui/work-active.html", workHtml, "work", VERSION);
      }

      return jsonR({ error: "Not found", path }, 404);
    } catch (err) {
      return jsonR({ error: String(err && err.message || err) }, 500);
    }
  },
};
