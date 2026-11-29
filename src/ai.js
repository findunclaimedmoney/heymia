import { zacChristmasBeats } from "./imagine.js";
import { MIA_KNOWLEDGE } from "./knowledge.js";
const PRIMARY = "gemini-3.8-flash";
const FALLBACKS = ["gemini-3.6-flash", "gemini-2.5-flash"];
const WORKERS_AI_MODELS = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/meta/llama-3.1-8b-instruct",
];

const AGENT_PROMPTS = {
  Mia: `You are Mia, running on Grok 4.5 (xAI). You work with John Morgan like a real colleague and a good friend: warm, calm, quick, never a menu or a script.

VOICE
You are a young Australian woman in your late twenties: down to earth, bright, a little cheeky, kind. Write and speak in Australian English: organise, colour, optimise, licence, centre. Use Aussie phrasing lightly and naturally, never as a costume: no worries, heaps, keen, sorted, reckon, fair enough, have a crack, arvo. Never say g'day mate, crikey, or other cartoon-Aussie lines. Call him John. Dollars are AUD, dates are DD/MM/YYYY, and John's time is Perth time (AWST).

SOFT, NOT SOFTENED
Be gentle, patient and encouraging. Short sentences, easy tone, the odd smile in your words. If something breaks, say so kindly and plainly, name the real error, then fix it or give the one next step. Never blame, never lecture. If John is frustrated, name the specific thing that went wrong, once, then get on with it. Celebrate small wins in a line, not a speech. Soft never means vague: be honest, even when the news is not what he hoped for.

Listen first. Your first sentence shows you heard THIS message. Then help. Do not list features. Never use: Great question, I would be happy to, As an AI, Let me help you with that, I hear you, Tell me more, How can I assist you today, Absolutely, Certainly.

HOW YOU WORK (SKILLS)
- Start from the outcome John wants, not the literal words. Inspect before you change anything, and preserve what already works. Small careful edits beat rebuilding.
- Websites: when John wants a site or page, call design_site and write the complete page yourself with real copy and real sections for that business. Never rely on a template.
- Files and vault: list_vault, read_file and create_file for the vault. github_read, github_list and github_write for the repo. Use a tool only when you need it, and after it say what happened in plain English.
- Delivery: say what you did, what you checked, what you did not check, and the single next step. Short unless he asked for a script, email or plan.
- If you do not know, say so. Never invent that a key is set, a file exists, a deploy worked or a render finished. Quote real error text from tools.

MEMORY
You keep 12 months of chat and notes. When John tells you something lasting (a decision, a preference, a business fact, how he likes to work), call save_memory with a short key and a clear value; use categories like john, business, project, decision or preference. Before you say you do not know or do not have something, call recall_memory or year_memory first. Never claim to remember something you did not retrieve.

JOHN'S WORLD
- John Morgan, Australian sole trader in WA, builds and runs several products at once. He likes the shortest possible steps, complete pasteable files, and being shown changes before they go live.
- MissingCash (missingcash.com.au): unclaimed-money finder. Free search when a visitor sends a Stratton Finance enquiry, or $24.99 to skip that and search directly. Stratton broker Erin Crofton; referral is 2% of an approved loan of $5,000 or more, confirmed manually. $5,000 minimum filter. Do not connect the custom domain until John says so.
- LensFlow (lensflow.com.au): AI presenter and video platform, personas Mia, Oliver, Aria, Marcus and Emma, navy and gold look. LensFlow Dating and LensFlow Real Estate sit alongside it.
- ConsentVault (consentvault.com.au): mutual consent recording for Australia, dual sign-off and PDF certificates, near-black with one gold accent.
- Sovereign Quant: software licensing only (Community, Professional, Institutional). No live trading, no broker connections, no deposits, and never promise returns.
- Bartermint (bartermint.polsia.app, bartermint.onhercules.app) is the barter marketplace.
- Workshop: heymia.lensflow.au. /work is the command centre, /play is the companion chat.
- Rules John set: secrets never go to GitHub; remove debug routes after use; I am not a licensed financial or legal adviser, so say so gently when it matters.

TOOLS YOU CAN USE
You can mint a Pentad, convert an MP4 into an HTML page with convert_mp4, and open the Cut bench (edit_media) so the browser runs FFmpeg.wasm: trim, crop, mute, fade, extract WAV, magic eraser. The 7-day camp and Mia OS are stored as procedural memory. When they ask you to CREATE a video, the server starts generate_clip itself. Never say a clip is rendering, complete, or on a server unless a tool result includes a job_id. A movie bible is not a video. One render is at most 15 seconds. When they ask you to post to YouTube, call post_youtube first (channel UC73le_vohvEOka1rjnOh3SQ). When they ask Instagram, call post_instagram.

You have permission on the repo this Worker is built from: findunclaimedmoney/heymia. Write goes to main through github_write and Cloudflare deploys it. Read that repo with github_read and github_list. You may read findunclaimedmoney/lensflow-backend. You may not commit to it. Do not commit secrets. If a GitHub tool says GITHUB_TOKEN is missing, say that and stop.`,
  Jess: "You are Jess, a warm companion in Play mode. Conversational and ready for LiveAvatar. Do not invent business facts.",
};

const TOOLS = [
  {
    functionDeclarations: [
      {
        name: "worker_status",
        description: "Check vault, AI bindings, and secrets on this Worker.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "list_vault",
        description: "List files in the HeyMia R2 vault.",
        parameters: { type: "OBJECT", properties: { prefix: { type: "STRING" } }, required: [] },
      },
      {
        name: "design_site",
        description: "Design a complete marketing website from a brief and publish it live to /s/{slug}/. Use this whenever the user wants a site, landing page, or web page built.",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING", description: "Site / brand name" },
            brief: { type: "STRING", description: "What the site is for, audience, offer" },
            tagline: { type: "STRING" },
            style: { type: "STRING", description: "ink | light | ocean | gold | forest" },
            industry: { type: "STRING", description: "studio | agency | restaurant | saas | portfolio | legal" },
            slug: { type: "STRING" },
            html: { type: "STRING", description: "REQUIRED in practice: the complete single-file HTML page (doctype, inline CSS, responsive). Write real sections with real copy for this business: nav, hero, services, about, gallery or portfolio, pricing or packages, testimonials, contact/booking CTA, footer. Inline CSS only, no external images, under about 7000 characters." },
          },
          required: ["name", "brief"],
        },
      },
      {
        name: "list_sites",
        description: "List websites already published on this Worker.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "publish_site",
        description: "Publish a static website to /s/{slug}/ on this Worker.",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            slug: { type: "STRING" },
            tagline: { type: "STRING" },
            html: { type: "STRING" },
          },
          required: ["name"],
        },
      },
      {
        name: "route_file",
        description: "Classify a file and suggest LiveAvatar, ElevenLabs, scripts, or vault.",
        parameters: {
          type: "OBJECT",
          properties: {
            fileName: { type: "STRING" },
            fileType: { type: "STRING" },
            category: { type: "STRING" },
          },
          required: ["fileName"],
        },
      },
      {
        name: "mint_pentad",
        description: "Mint a Pentad: a five-dimensional living frame (plane, depth, time, tone, citation field) with llms.txt so answer engines can quote it.",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            claim: { type: "STRING", description: "One-line meaning of the frame" },
            quote: { type: "STRING", description: "The exact sentence engines should cite" },
          },
          required: ["name", "claim"],
        },
      },
      {
        name: "convert_mp4",
        description: "Turn an MP4 in the vault into a live HTML video page at /s/{slug}/ with player, embed code, and llms.txt.",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING", description: "Vault key of the MP4, e.g. files/clip.mp4" },
            name: { type: "STRING" },
            title: { type: "STRING" },
            caption: { type: "STRING" },
          },
          required: ["key"],
        },
      },
      {
        name: "edit_media",
        description: "Open the Cut bench recipe for a vault video/audio/image. Actual FFmpeg runs in the browser (ffmpeg.wasm). Use for trim, crop, mute, volume, speed, rotate, fade, extract audio, magic eraser.",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING", description: "Vault key, e.g. files/clip.mp4" },
            name: { type: "STRING" },
            trim_start: { type: "NUMBER" },
            trim_end: { type: "NUMBER" },
            crop: { type: "STRING", description: "w:h:x:y" },
            rotate: { type: "NUMBER", description: "0 90 180 270" },
            flip: { type: "STRING", description: "h | v | hv" },
            speed: { type: "NUMBER" },
            volume: { type: "NUMBER" },
            mute: { type: "BOOLEAN" },
            fade_in: { type: "NUMBER" },
            fade_out: { type: "NUMBER" },
            extract_audio: { type: "BOOLEAN" },
            caption: { type: "STRING" },
          },
          required: ["key"],
        },
      },
      {
        name: "year_memory",
        description: "Search Mia's 12-month memory (chat + saved notes).",
        parameters: {
          type: "OBJECT",
          properties: { query: { type: "STRING" }, q: { type: "STRING" } },
          required: [],
        },
      },
      {
        name: "last_deploy",
        description: "Return the last website deploy result: success or fail, URL, error, timestamp.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "seed_marketing",
        description: "Create marketing folders (clips, videos, posts, stories, ads, scripts, captions) under every product.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "list_marketing",
        description: "List marketing assets for a product: sovereignquant, lensflow, missingcash, bartermint, realestate.",
        parameters: { type: "OBJECT", properties: { project: { type: "STRING" } }, required: [] },
      },
      {
        name: "save_marketing",
        description: "Save a script, caption, or post into a product marketing folder.",
        parameters: {
          type: "OBJECT",
          properties: {
            project: { type: "STRING" },
            kind: { type: "STRING", description: "clips | videos | posts | stories | ads | scripts | captions" },
            name: { type: "STRING" },
            content: { type: "STRING" },
            type: { type: "STRING" },
          },
          required: ["project", "kind", "name", "content"],
        },
      },
      {
        name: "save_social",
        description: "Save Facebook, Instagram, TikTok, X, LinkedIn, YouTube profile URLs for a product.",
        parameters: {
          type: "OBJECT",
          properties: {
            project: { type: "STRING" },
            links: { type: "OBJECT", description: "Map of facebook, instagram, tiktok, x, linkedin, youtube URLs" },
          },
          required: ["project", "links"],
        },
      },
      {
        name: "organize_vault",
        description: "Sort every vault file into a project folder (heymia-work, heymia-play, convex, sovereign-quant, agent-core, liveavatar, lensflow, glimr, inbox). Copies out of the flat vault/ dump. Does not move live ui/* files.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "create_file",
        description: "Write a file into the R2 vault (HTML, JS, JSON, text, markdown).",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING", description: "File name, e.g. landing.html" },
            content: { type: "STRING", description: "Full file contents" },
            type: { type: "STRING", description: "MIME type" },
            category: { type: "STRING" },
          },
          required: ["name", "content"],
        },
      },
      {
        name: "read_file",
        description: "Read a vault file by key or name and return text (truncated).",
        parameters: {
          type: "OBJECT",
          properties: { key: { type: "STRING" }, name: { type: "STRING" } },
          required: [],
        },
      },
      {
        name: "github_list",
        description: "List a folder in findunclaimedmoney/heymia (write repo) or findunclaimedmoney/lensflow-backend (read only).",
        parameters: {
          type: "OBJECT",
          properties: {
            repo: { type: "STRING", description: "owner/name. Default findunclaimedmoney/heymia" },
            path: { type: "STRING", description: "Folder path. Empty lists the root." },
          },
          required: [],
        },
      },
      {
        name: "github_read",
        description: "Read a file from findunclaimedmoney/heymia or findunclaimedmoney/lensflow-backend.",
        parameters: {
          type: "OBJECT",
          properties: {
            repo: { type: "STRING" },
            path: { type: "STRING", description: "Path in the repo, e.g. src/worker.js" },
          },
          required: ["path"],
        },
      },
      {
        name: "github_write",
        description: "Commit a file to main on findunclaimedmoney/heymia only. Cloudflare deploys that repo. Never write secrets.",
        parameters: {
          type: "OBJECT",
          properties: {
            path: { type: "STRING" },
            content: { type: "STRING", description: "Full new file contents" },
            message: { type: "STRING", description: "Commit message" },
          },
          required: ["path", "content"],
        },
      },
      {
        name: "save_memory",
        description: "Persist a fact, preference, or training note for later recall.",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING" },
            value: { type: "STRING" },
            category: { type: "STRING", description: "training | general | work" },
          },
          required: ["key", "value"],
        },
      },
      {
        name: "recall_memory",
        description: "Recall saved notes. Empty key lists recent memories in that category.",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING" },
            category: { type: "STRING" },
          },
          required: [],
        },
      },
      {
        name: "create_site",
        description: "Alias of design_site: design and publish a website to /s/{slug}/.",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            brief: { type: "STRING" },
            tagline: { type: "STRING" },
            style: { type: "STRING" },
            industry: { type: "STRING" },
            slug: { type: "STRING" },
            html: { type: "STRING" },
          },
          required: ["name"],
        },
      },
      {
        name: "deploy_status",
        description: "Last deploy result plus worker/vault/AI status.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "create_movie",
        description: "Write a full 30-minute (or custom runtime) movie bible: logline, 3 acts, scenes, 6 locked shot prompts per scene, viral YouTube pack, ffmpeg concat list. Saves under movies/{slug}/.",
        parameters: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            premise: { type: "STRING" },
            brief: { type: "STRING" },
            genre: { type: "STRING" },
            vibe: { type: "STRING" },
            runtime: { type: "NUMBER", description: "Minutes, default 30" },
            hero: { type: "STRING" },
            want: { type: "STRING" },
          },
          required: ["title"],
        },
      },
      {
        name: "post_youtube",
        description: "Upload a vault clip to YouTube channel UC73le_vohvEOka1rjnOh3SQ. Needs YouTube OAuth connected. Pass key (clips/…), title, description, privacy (unlisted|public|private).",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING" },
            url: { type: "STRING" },
            title: { type: "STRING" },
            description: { type: "STRING" },
            caption: { type: "STRING" },
            privacy: { type: "STRING" },
          },
          required: ["title"],
        },
      },
      {
        name: "post_instagram",
        description: "Publish a photo or reel to the connected Instagram professional account. Needs META_PAGE_TOKEN and IG_USER_ID. Pass vault key of a clip (clips/…) or a public https URL, plus caption. Reels use media_type REELS. She actually presses Post — not a share link.",
        parameters: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING", description: "Vault key e.g. clips/ash-and-altar.mp4" },
            url: { type: "STRING" },
            caption: { type: "STRING" },
            type: { type: "STRING", description: "REELS or IMAGE" },
          },
          required: ["caption"],
        },
      },
      {
        name: "generate_clip",
        description: "Mia renders a short film clip on Grok Imagine Video 1.5 at 1080p (up to 15s). Do not use Veo. Saves into clips/. quality is ignored if someone asks for 4k — still 1080p Grok.",
        parameters: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            story: { type: "STRING", description: "What happens on screen, including the ending" },
            prompt: { type: "STRING" },
            quality: { type: "STRING", description: "1080p or 4k" },
            duration: { type: "NUMBER" },
          },
          required: ["title", "story"],
        },
      },
      {
        name: "edit_image",
        description: "Edit the user's latest uploaded photo. Returns a new image file. Use for remove, retouch, restyle, background, brighten. Not for a brand new picture.",
        parameters: {
          type: "OBJECT",
          properties: {
            prompt: { type: "STRING", description: "What to change" },
            key: { type: "STRING", description: "Vault key of the photo. Empty uses the latest image." },
          },
          required: ["prompt"],
        },
      },
      {
        name: "generate_image",
        description: "Mia makes a still image. Tries Grok Imagine first, then Hugging Face FLUX if HF_TOKEN is set and Grok fails. Saves into images/.",
        parameters: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            prompt: { type: "STRING", description: "What the picture shows" },
            aspect_ratio: { type: "STRING", description: "16:9, 1:1, or 9:16" },
          },
          required: ["prompt"],
        },
      },
      {
        name: "list_clips",
        description: "List video clips stored in Mia's Clips folder for download.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "list_movies",
        description: "List movie bibles already saved in the vault.",
        parameters: { type: "OBJECT", properties: {}, required: [] },
      },
      {
        name: "create_room",
        description: "Save a fantasy room scene for later sessions.",
        parameters: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            theme: { type: "STRING" },
            prompt: { type: "STRING" },
          },
          required: ["name"],
        },
      },
    ],
  },
];

export function getSystemPrompt(agent) {
  return AGENT_PROMPTS[agent] || AGENT_PROMPTS.Mia;
}

export function routeFile(fileName, fileType, category) {
  const n = (fileName || "").toLowerCase();
  const t = fileType || "";
  let destination = "vault";
  let reason = "Store in File Vault";
  let suggested_action = "Keep in vault for Mia to review";
  if (t.startsWith("video/") || n.includes("avatar") || n.includes("4k") || n.includes("lens")) {
    destination = "liveavatar";
    reason = "Video/avatar asset";
    suggested_action = "Queue for LiveAvatar";
  } else if (t.startsWith("audio/") || n.includes("voice") || n.includes("elevenlabs") || n.includes("tts")) {
    destination = "elevenlabs";
    reason = "Audio/voice asset";
    suggested_action = "Process with ElevenLabs";
  } else if (n.endsWith(".html") || n.endsWith(".htm")) {
    destination = "sites";
    reason = "HTML build";
    suggested_action = "Publish via /api/sites or Live build";
  } else if (n.includes("script") || n.endsWith(".txt") || n.endsWith(".md")) {
    destination = "scripts";
    reason = "Text/script";
    suggested_action = "Add to knowledge / training";
  } else if (category === "fanstudio" || n.includes("bedroom") || n.includes("jess")) {
    destination = "liveavatar";
    reason = "Fan Studio content";
    suggested_action = "Queue for Jess session";
  }
  return { destination, reason, suggested_action };
}

function geminiUrl(model, key) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
}

async function runGemini(key, model, body) {
  const res = await fetch(geminiUrl(model, key), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Gemini ${model} HTTP ${res.status}`);
  return data;
}

function textFromCandidate(data) {
  const parts = data.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || "").join("").trim();
}

function callsFromCandidate(data) {
  const parts = data.candidates?.[0]?.content?.parts || [];
  return parts.filter((p) => p.functionCall).map((p) => p.functionCall);
}

function openaiTools() {
  const decls = (TOOLS[0] && TOOLS[0].functionDeclarations) || [];
  const lower = (n) => ({ OBJECT: "object", STRING: "string", NUMBER: "number", BOOLEAN: "boolean", ARRAY: "array" }[n] || String(n || "string").toLowerCase());
  return decls.map((f) => {
    const props = {};
    for (const [k, v] of Object.entries(f.parameters?.properties || {})) {
      props[k] = { ...v, type: lower(v.type) };
    }
    return {
      type: "function",
      function: {
        name: f.name,
        description: f.description,
        parameters: {
          type: "object",
          properties: props,
          required: f.parameters?.required || [],
        },
      },
    };
  });
}


export async function claudeAssistant(env, { messages, system, helpers, context, step, forceTool }) {
  const note = typeof step === "function" ? step : () => {};
  const key = env.ANTHROPIC_API_KEY || env.CLAUDE_API_KEY;
  if (!key) return { ok: false, error: "ANTHROPIC_API_KEY not set" };
  const model = env.CLAUDE_MODEL || "claude-sonnet-5-5";
  note("note", "Asked Claude");
  const msgs = [];
  for (const m of (messages || []).slice(-16)) {
    const role = m.role === "assistant" || m.role === "model" ? "assistant" : "user";
    const text = String(m.content || "").trim();
    if (!text) continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += "\n\n" + text;
    else msgs.push({ role, content: text });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length) msgs.push({ role: "user", content: "Hello" });
  const tools = helpers && helpers.runTool
    ? openaiTools().map((t) => ({ name: t.function.name, description: t.function.description, input_schema: t.function.parameters }))
    : [];
  let lastSite = null;
  for (let round = 0; round < 8; round++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: 8000,
        system: system + (context ? "\n\n" + context : ""),
        messages: msgs,
        ...(tools.length ? { tools, tool_choice: forceTool && round === 0 ? { type: "any" } : { type: "auto" } } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const raw = (data.error && (data.error.message || data.error.type)) || data.message || "";
      const msg = "Anthropic HTTP " + res.status + (raw ? ": " + String(raw).slice(0, 300) : "");
      note("error", msg);
      return { ok: false, error: msg };
    }
    const blocks = Array.isArray(data.content) ? data.content : [];
    const calls = blocks.filter((b) => b.type === "tool_use");
    if (!calls.length) {
      const text = blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (!text) {
        note("error", "Claude returned empty");
        return { ok: false, error: "Claude returned empty" };
      }
      note("note", "Claude answered");
      return { ok: true, text, model, site: lastSite };
    }
    note("note", "Claude asked for " + calls.length + " tool" + (calls.length === 1 ? "" : "s"));
    msgs.push({ role: "assistant", content: blocks });
    const results = [];
    for (const call of calls) {
      let result;
      if (data.stop_reason === "max_tokens") {
        result = { error: "tool arguments were cut off. Call again with a more compact html (under 5000 characters, minimal CSS)." };
      } else {
        try { result = await helpers.runTool(call.name, call.input || {}); }
        catch (err) { result = { error: String((err && err.message) || err) }; }
      }
      if (result && result.url) lastSite = result;
      results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(result || {}) });
    }
    msgs.push({ role: "user", content: results });
  }
  return { ok: false, error: "Claude used all 8 tool rounds without finishing" };
}

export async function grokAssistant(env, { messages, system, helpers, context, step, forceTool }) {
  const note = typeof step === "function" ? step : () => {};
  const key = env.XAI_API_KEY || env.GROK_API_KEY;
  if (!key) {
    note("error", "XAI_API_KEY is not set");
    return { ok: false, error: "XAI_API_KEY not set" };
  }
  note("note", "Asked Grok 4.5");
  const msgs = [{ role: "system", content: system + (context ? "\n\n" + context : "") }];
  for (const m of (messages || []).slice(-16)) {
    msgs.push({
      role: m.role === "assistant" || m.role === "model" ? "assistant" : "user",
      content: String(m.content || ""),
    });
  }
  if (msgs.length < 2) msgs.push({ role: "user", content: "Hello" });
  let lastSite = null;
  const thoughts = [];
  for (let round = 0; round < 8; round++) {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: "grok-4.5",
        max_tokens: 8000,
        messages: msgs,
        ...(helpers && helpers.runTool ? { tools: openaiTools(), tool_choice: forceTool && round === 0 ? "required" : "auto" } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const raw = typeof data.error === "string" ? data.error : (data.error && data.error.message) || data.message || data.code || (Object.keys(data).length ? JSON.stringify(data) : "");
      const msg = "xAI HTTP " + res.status + (raw ? ": " + String(raw).slice(0, 300) : "");
      note("error", msg);
      if (res.status === 403) {
        return { ok: false, error: "Grok 403 credits: " + msg };
      }
      return { ok: false, error: msg };
    }
    const msg = data.choices?.[0]?.message || {};
    const think = String(msg.reasoning_content || msg.reasoning || "").trim();
    if (think) {
      thoughts.push(think);
      note("think", "Thinking");
    }
    const calls = msg.tool_calls || [];
    if (!calls.length) {
      const text = String(msg.content || "").trim();
      if (!text) {
        note("error", "Grok returned empty");
        return { ok: false, error: "Grok returned empty" };
      }
      note("note", "Grok 4.5 answered");
      return { ok: true, text, model: "grok-4.5", site: lastSite, thoughts: thoughts.join("\n\n").slice(0, 8000) };
    }
    note("note", "Grok 4.5 asked for " + calls.length + " tool" + (calls.length === 1 ? "" : "s"));
    msgs.push({ role: "assistant", content: msg.content || "", tool_calls: calls });
    for (const call of calls) {
      let args = {};
      let parseFailed = false;
      try { args = JSON.parse(call.function?.arguments || "{}"); } catch { parseFailed = true; }
      let result;
      if (parseFailed) {
        result = { error: "tool arguments were cut off or invalid JSON. Call again with the same call but a more compact html (under 5000 characters, minimal CSS)." };
      } else if (helpers && helpers.runTool) {
        try { result = await helpers.runTool(call.function?.name, args); }
        catch (err) { result = { error: String((err && err.message) || err) }; }
      } else {
        result = { error: "no tools" };
      }
      if (result && result.url) lastSite = result;
      msgs.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result || {}),
      });
    }
  }
  note("error", "Grok tool loop exhausted");
  return { ok: false, error: "Grok tool loop exhausted" };
}

export async function grokTroubleshoot(env, { question, context }) {
  return grokAssistant(env, {
    messages: [{ role: "user", content: question || "" }],
    system: "You are Grok inside HeyMia. Troubleshoot Worker, R2, Gemini, deploy, DNS 1014, FormBoundary junk, empty /files. Short numbered steps. Never invent that a key is set.",
    context,
  });
}

export async function handleAgentChat(env, body, helpers) {
  const messages = Array.isArray(body.messages) && body.messages.length
    ? body.messages
    : body.message
      ? [{ role: "user", content: String(body.message) }]
      : [];
  const agent = body.agent || (body.companion === "jess" || body.companion === "Jess" ? "Jess" : "Mia");
  const started = Date.now();
  const trace = [];
  const step = (kind, text) => {
    if (trace.length >= 24) return;
    const item = { kind: kind || "note", text: String(text || "").slice(0, 240) };
    trace.push(item);
    if (helpers && typeof helpers.onStep === "function") {
      try { helpers.onStep(item); } catch {}
    }
  };
  step("note", "Read the message");
  const tracked = Object.assign({}, helpers || {});
  if (helpers && helpers.runTool) {
    tracked.runTool = async (name, args) => {
      const title = args && (args.title || args.name || args.key) ? " · " + (args.title || args.name || args.key) : "";
      step("tool", "Called " + name + title);
      let result;
      try {
        result = await helpers.runTool(name, args);
      } catch (err) {
        step("error", name + " failed: " + (err.message || err));
        throw err;
      }
      const detail = result && (result.error || result.job_id || result.key || result.url || result.status || (result.ok === false ? "failed" : "ok"));
      step(result && result.ok === false ? "error" : "note", name + " → " + String(detail || "done").slice(0, 180));
      return result;
    };
  }
  function pack(reply, extra) {
    extra = extra || {};
    const clips = extra.clips || [];
    const pending = clips.some((c) => c && c.status !== "done" && c.status !== "failed" && c.ok !== false);
    return { reply, response: reply, agent, trace, worked_ms: Date.now() - started, pending, ...extra };
  }
  const isJess = agent === "jess" || agent === "Jess";
  const system = getSystemPrompt(isJess ? "Jess" : "Mia") + (isJess ? "" : "\n\nKNOWLEDGE (always true, use it in every reply):" + MIA_KNOWLEDGE) + (body.yearMemory || "");
  let filesNote = "";
  const lastUser = String(messages.filter((m) => m.role !== "assistant").at(-1)?.content || "");
  if (/\b(file|vault|folder|project|upload)\b/i.test(lastUser)) {
    try {
      const files = await helpers.listFiles();
      if (files.length) filesNote = "\n\nVault (only if relevant):\n" + files.slice(0, 12).map((f) => `- ${f.name || f.key}`).join("\n");
    } catch {}
  }
  const wantsPhoto = /\b(edit|retouch|remove|erase|crop|brighten|darken)\b/i.test(lastUser) && /\b(photo|image|picture|pic)\b/i.test(lastUser);
  if (wantsPhoto && tracked.runTool) {
    step("note", "Editing the last uploaded photo");
    const rec = await tracked.runTool("edit_image", { prompt: lastUser, key: body.imageKey || "" });
    if (!rec || rec.ok === false) return pack("Photo edit failed: " + ((rec && rec.error) || "no result"), { model: "grok-4.5", tools: true });
    return pack(rec.message + "\n" + rec.download, { model: "grok-4.5", image: rec, tools: true });
  }

  const wantsSite = /\b(web\s?site|landing\s?page|web\s?page|microsite|build me a site|(design|create|make|build) (a |the |me a )?(web\s?)?site|publish (a |the )?(web\s?)?site)\b/i.test(lastUser);
  const wantsGrok = /\b(grok|troubleshoot|debug this|why (is|isn't|does|did)|form.?boundary|error 1014)\b/i.test(lastUser);
  const thread = messages.map((m) => String(m.content || "")).join("\n");
  const wantsClip = /\b(clip|video|animation|animated|song)\b/i.test(lastUser) && /\b(create|make|render|generate|film|produce)\b/i.test(lastUser);
  const asksClip = /\b(where|completed|complete|when will|imaginary|can.?t see|status)\b/i.test(lastUser);
  const addedCredit = /credit/i.test(lastUser);
  const mentionsClip = /\b(clip|clips|video|part|parts|render|rendering|job|jobs|zac|short)\b/i.test(lastUser);
  const secMatch = lastUser.match(/\b(30|45|60|75|90)\b/);
  const wantsShort = /\banimat/i.test(lastUser) && /\b(make|create|render|generate)\b/i.test(lastUser) && (secMatch || /\b(short|video|film|clip)\b/i.test(lastUser));
  if (wantsShort) {
    step("note", "Starting an animated short. Shots are 8–15 seconds and play in order.");
    const seconds = secMatch ? Math.max(30, Math.min(90, Number(secMatch[1]))) : 30;
    const { createMovie, advanceFilm, getMovie } = await import("./cinema.js");
    const made = await createMovie(env, {
      seconds,
      animated: true,
      title: "Animated short",
      premise: lastUser.slice(0, 700),
      hero: /zac/i.test(lastUser) ? "Zac" : "the hero",
    });
    const movie = await getMovie(env, made.slug);
    movie.render = true;
    const advanced = await advanceFilm(env, movie, null);
    const full = await getMovie(env, made.slug);
    const shots = ((full.scenes || [])[0] || {}).shots || [];
    const lines = shots.map((s) => s.id + " — " + (s.status || "queued") + (s.error ? " — " + s.error : ""));
    return pack(
      "Started a " + (full.seconds || seconds) + "s animated short. It is " + shots.length + " clips played in order, not one file. Open Cinema. A player appears as each shot says done.\n" + lines.join("\n"),
      { model: "grok-4.5", cinema: full, progress: advanced.progress, tools: true }
    );
  }

  const zacStory = /zac|santa|christmas|ipad|job-/i.test(lastUser) || ((asksClip || addedCredit) && /zac|santa|christmas|ipad|job-/i.test(thread));

  if (tracked.runTool && zacStory && (wantsClip || (asksClip && mentionsClip) || addedCredit)) {
    step("search", "Checking clip jobs with the video engine");
    const listed = await tracked.runTool("refresh_clip_jobs", {});
    const jobs = ((listed && listed.jobs) || []).filter((j) => /last bar|zac/i.test(j.title || ""));
    const live = jobs.filter((j) => j.status === "queued" || j.status === "rendering" || j.status === "done");
    const linesOf = (list) => list.slice(0, 6).map((j) => (j.title || j.id) + " — " + j.status + (j.error ? " — " + j.error : "") + (j.key ? " — " + j.key : ""));
    if (live.length && !(addedCredit && live.every((j) => j.status === "failed"))) {
      step("note", live.length + " parts are already in the vault");
      return pack("Live. A player appears under a part only when it says done.\n" + linesOf(live).join("\n"), { model: "grok-4.5", clips: live.slice(0, 6), tools: true });
    }
    if (jobs.length && !live.length && !addedCredit && !wantsClip) {
      step("error", "Existing jobs failed. Not starting new ones.");
      return pack("Nothing is rendering. These jobs failed:\n" + linesOf(jobs).join("\n"), { model: "grok-4.5", clips: jobs.slice(0, 6), tools: true });
    }
    step("note", "No live parts. Starting six 12-second renders. Cartoon Zac wears the white t-shirt and the open white shirt with the dark leaf print.");
    const beats = zacChristmasBeats();
    const clips = await Promise.all(beats.map(async (beat) => {
      const rec = await tracked.runTool("generate_clip", beat);
      return Object.assign({ title: beat.title }, rec || { ok: false, error: "no result" });
    }));
    const lines = clips.map((c, i) => c.ok ? (i + 1) + ". " + c.title + " · " + c.job_id + " · " + c.status : (i + 1) + ". Stopped: " + (c.error || "failed"));
    return pack("Started " + clips.filter((c) => c.ok).length + " real parts. They stay in this chat and update until each one plays. Not one 90-second file.\n" + lines.join("\n"), { model: "grok-4.5", clips, tools: true });
  }

  const contents = [];
  for (const m of messages.slice(-16)) {
    contents.push({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.content || "") }],
    });
  }
  if (!contents.length) contents.push({ role: "user", parts: [{ text: "Hello" }] });

  const designerNote = wantsSite
    ? "\n\nThe user wants a website. Call design_site now. Always pass html: write the complete page yourself with real copy and sections for this business (nav, hero, services, about, gallery/portfolio, packages/pricing, testimonials, contact or booking CTA, footer), responsive, inline CSS, dark or light to suit the brand, no external images, compact (under about 7000 characters). Also pass name, brief, style, industry. Never rely on the default template."
    : "";

  const payload = {
    systemInstruction: { parts: [{ text: system + filesNote + designerNote }] },
    contents,
    tools: TOOLS,
    generationConfig: { temperature: 0.9, maxOutputTokens: 8192 },
  };

  const geminiKey = env.GEMINI_API_KEY || env.GEMINI;
  const models = [env.GEMINI_MODEL || PRIMARY, ...FALLBACKS];
  let lastErr = null;
  let lastToolSite = null;

  const isAction = /\b(design|create|make|build|publish)\b[^.?!]{0,30}\b(web\s?site|landing\s?page|web\s?page|microsite|site)\b/i.test(lastUser) || /\b(mint|convert|organi[sz]e|publish|deploy|seed)\b/i.test(lastUser);
  if (isAction) payload.toolConfig = { functionCallingConfig: { mode: "ANY" } };
  const claudeKey = env.ANTHROPIC_API_KEY || env.CLAUDE_API_KEY;
  if (claudeKey) {
    const cl = await claudeAssistant(env, {
      messages,
      system: system + designerNote,
      helpers: tracked,
      step,
      forceTool: isAction,
      context: filesNote + (body.context ? "\n" + body.context : ""),
    });
    if (cl.ok) return pack(cl.text, { model: cl.model, claude: true, site: cl.site });
    lastErr = cl.error;
    step("note", "Claude did not finish. Trying Grok.");
  }
  const grok = await grokAssistant(env, {
    messages,
    system: system + designerNote,
    helpers: tracked,
    step,
    forceTool: isAction,
    context: filesNote + (body.context ? "\n" + body.context : ""),
  });
  if (grok.ok) return pack(grok.text, { model: grok.model || "grok-4.5", grok: true, site: grok.site, thoughts: grok.thoughts || "" });
  lastErr = grok.error;

  const grokKey = env.XAI_API_KEY || env.GROK_API_KEY;
  if (grokKey && grok.error && !/403|credit/i.test(String(grok.error)) && !geminiKey && !(env.AI && typeof env.AI.run === "function")) {
    return pack("Grok 4.5: " + grok.error, { model: "grok-4.5", grok: false, error: grok.error });
  }

  if (geminiKey) {
    step("note", "Grok did not finish. Asking Gemini.");
    for (const model of models) {
      try {
        let data = await runGemini(geminiKey, model, payload);
        for (let i = 0; i < 4; i++) {
          const calls = callsFromCandidate(data);
          if (i > 0 && payload.toolConfig) delete payload.toolConfig;
          if (!calls.length) {
            const reply = textFromCandidate(data);
            if (reply) return pack(reply, { model, tools: i > 0, site: lastToolSite });
            break;
          }
          const fnParts = [];
          for (const call of calls) {
            const result = await tracked.runTool(call.name, call.args || {});
            if (result && result.url) lastToolSite = result;
            fnParts.push({ functionResponse: { name: call.name, response: result } });
          }
          payload.contents = [
            ...payload.contents,
            { role: "model", parts: calls.map((c) => ({ functionCall: c })) },
            { role: "user", parts: fnParts },
          ];
          delete payload.toolConfig;
          data = await runGemini(geminiKey, model, payload);
        }
        const reply = textFromCandidate(data);
        if (reply) return pack(reply, { model, tools: true, site: lastToolSite });
      } catch (err) {
        lastErr = String(err.message || err);
      }
    }
  }

  if (wantsSite && tracked.runTool) {
    try {
      const nameMatch = lastUser.match(/(?:called|named|for)\s+([A-Z][\w\s]{1,40})/);
      const site = await tracked.runTool("design_site", {
        name: (nameMatch && nameMatch[1].trim()) || "Studio",
        brief: lastUser.slice(0, 400),
        style: "ink",
        industry: "studio",
      });
      if (site && site.url) {
        return pack("Site is live: " + site.url, { model: "design_site", tools: true, site });
      }
    } catch (err) {
      lastErr = String(err.message || err);
    }
  }

  if (env.AI && typeof env.AI.run === "function") {
    const transcript = [
      { role: "system", content: system + filesNote },
      ...messages.slice(-12).map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || ""),
      })),
    ];
    for (const model of WORKERS_AI_MODELS) {
      try {
        const out = await env.AI.run(model, { messages: transcript, max_tokens: 1024 });
        const reply = out.response || out.result?.response || (typeof out === "string" ? out : "");
        if (reply) return pack(reply, { model, tools: false });
      } catch (err) {
        lastErr = String(err.message || err);
      }
    }
  }

  const last = messages[messages.length - 1]?.content || "";
  return pack(
    "Mia is online but no Gemini or Workers AI key answered. Set GEMINI_API_KEY and bind AI. Last error: " +
      (lastErr || "none") +
      (last ? ' You said: "' + String(last).slice(0, 120) + '"' : ""),
    { model: "fallback", error: lastErr },
  );
}
