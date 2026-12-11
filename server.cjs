require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");
const fs = require("fs");
const OpenAI = require("openai");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA = path.join(__dirname, "data");
const Q = path.join(DATA, "queue.json");
const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Do not start with a publicly known/default session secret or missing admin password.
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error("Startup blocked: SESSION_SECRET must be set to a random string of at least 32 characters.");
  process.exit(1);
}
if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
  console.error("Startup blocked: ADMIN_PASSWORD must be set and at least 12 characters long.");
  process.exit(1);
}

// Render and other HTTPS reverse proxies need this for secure session cookies.
if (IS_PRODUCTION) app.set("trust proxy", 1);

fs.mkdirSync(DATA, { recursive: true });
if (!fs.existsSync(Q)) fs.writeFileSync(Q, "[]", { mode: 0o600 });

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(session({
  name: "insta_ai_session",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION,
    maxAge: 8 * 60 * 60 * 1000
  }
}));
app.use(express.static(path.join(__dirname, "public"), { etag: true, maxAge: IS_PRODUCTION ? "1h" : 0 }));

const auth = (req, res, next) => req.session?.admin
  ? next()
  : res.status(401).json({ error: "প্রথমে Admin Login করো।" });
const read = () => JSON.parse(fs.readFileSync(Q, "utf8"));
const write = (items) => fs.writeFileSync(Q, JSON.stringify(items, null, 2), { mode: 0o600 });

app.get("/api/status", (req, res) => res.json({
  loggedIn: !!req.session?.admin,
  openai: !!process.env.OPENAI_API_KEY,
  runway: !!process.env.RUNWAY_API_KEY,
  meta: false,
  notice: "Meta OAuth callback, Instagram publishing, persistent sessions and production queue storage are not implemented in this starter."
}));

app.post("/api/login", (req, res, next) => {
  const supplied = String(req.body.password || "");
  if (supplied !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "পাসওয়ার্ড সঠিক নয়।" });
  }
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.admin = true;
    req.session.save((saveErr) => {
      if (saveErr) return next(saveErr);
      res.json({ ok: true });
    });
  });
});

app.post("/api/logout", auth, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("insta_ai_session", { httpOnly: true, sameSite: "lax", secure: IS_PRODUCTION });
    res.json({ ok: true });
  });
});

app.post("/api/ai/script", auth, async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: "Render Environment Variables-এ OPENAI_API_KEY যোগ করতে হবে।" });
    const idea = String(req.body.prompt || "").slice(0, 4000);
    if (!idea.trim()) return res.status(400).json({ error: "ভিডিওর আইডিয়া লিখো।" });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const result = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: `তুমি 3D cartoon short-video creative director। 30-45 সেকেন্ডের মৌলিক Instagram Reel পরিকল্পনা বাংলায় দাও: চরিত্র, দৃশ্য, সংলাপ/ভয়েসওভার, সাবটাইটেল, ক্যাপশন, হ্যাশট্যাগ এবং শেষে Runway-এর জন্য ইংরেজি ভিডিও prompt। পরিচিত কপিরাইটেড চরিত্র নকল কোরো না। আইডিয়া: ${idea}`
    });
    res.json({ text: result.output_text || "কোনো লেখা আসেনি।" });
  } catch (error) {
    console.error("OpenAI request failed:", error);
    res.status(502).json({ error: "OpenAI অনুরোধটি সম্পন্ন হয়নি। API key, model এবং billing/project access পরীক্ষা করো।" });
  }
});

app.post("/api/video/create", auth, async (req, res) => {
  try {
    if (!process.env.RUNWAY_API_KEY) return res.status(400).json({ error: "Render Environment Variables-এ RUNWAY_API_KEY যোগ করতে হবে।" });
    const prompt = String(req.body.prompt || "").slice(0, 3000);
    if (!prompt.trim()) return res.status(400).json({ error: "ভিডিও prompt লিখো।" });
    const response = await fetch("https://api.dev.runwayml.com/v1/text_to_video", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RUNWAY_API_KEY}`,
        "Content-Type": "application/json",
        "X-Runway-Version": process.env.RUNWAY_API_VERSION || "2024-11-06"
      },
      body: JSON.stringify({
        model: process.env.RUNWAY_MODEL || "gen4_turbo",
        promptText: prompt,
        duration: 5,
        ratio: "768:1280"
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Runway request failed:", response.status, data);
      return res.status(502).json({ error: "Runway অনুরোধটি ব্যর্থ হয়েছে। API version, model এবং account access পরীক্ষা করো।" });
    }
    res.json({ task: data, note: "এটি শুধু generation task জমা দেয়; status polling ও MP4 download এখনো যোগ করা হয়নি।" });
  } catch (error) {
    console.error("Runway request error:", error);
    res.status(502).json({ error: "Runway সার্ভারে যোগাযোগ করা যায়নি।" });
  }
});

app.get("/api/queue", auth, (req, res) => {
  try { res.json(read()); }
  catch (error) { console.error("Queue read failed:", error); res.status(500).json({ error: "Queue পড়া যায়নি।" }); }
});
app.post("/api/queue", auth, (req, res) => {
  try {
    const caption = String(req.body.caption || "").slice(0, 2200);
    const scheduledAt = String(req.body.scheduledAt || "");
    if (!caption.trim() || !scheduledAt) return res.status(400).json({ error: "Caption ও সময় দিতে হবে।" });
    const item = { id: Date.now().toString(), caption, scheduledAt, status: "draft" };
    const queue = read();
    queue.unshift(item);
    write(queue);
    res.json(item);
  } catch (error) { console.error("Queue write failed:", error); res.status(500).json({ error: "Queue সংরক্ষণ করা যায়নি।" }); }
});
app.delete("/api/queue/:id", auth, (req, res) => {
  try { write(read().filter(item => item.id !== req.params.id)); res.json({ ok: true }); }
  catch (error) { console.error("Queue delete failed:", error); res.status(500).json({ error: "Queue থেকে মুছতে পারেনি।" }); }
});

// OAuth is intentionally disabled until the Meta app, callback exchange and token storage are implemented.
app.get("/auth/meta", auth, (_req, res) => res.status(501).send("Meta Instagram OAuth এখনো সেটআপ করা হয়নি।"));
app.get("/auth/meta/callback", (_req, res) => res.status(501).send("Meta OAuth callback এখনো বাস্তবায়িত হয়নি।"));

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Server error হয়েছে। Render Logs পরীক্ষা করো।" });
});

app.listen(PORT, () => console.log(`INSTA AI PRO listening on port ${PORT}`));
