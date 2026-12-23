// Serves the site and emails contact-form enquiries through Resend (https://resend.com).
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = process.env.PORT || 8080;
const RESEND_URL = process.env.RESEND_URL || "https://api.resend.com/emails";
const FROM = process.env.CONTACT_FROM_EMAIL || "Lumiere Website <onboarding@resend.dev>";

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
};
const LIMITS = { name: 100, email: 200, subject: 200, message: 5000 };

// At most 5 enquiries per visitor every 10 minutes.
const hits = new Map();
function rateLimited(ip) {
    const now = Date.now();
    if (hits.size > 10000) hits.clear();
    const recent = (hits.get(ip) || []).filter(time => now - time < 600000);
    recent.push(now);
    hits.set(ip, recent);
    return recent.length > 5;
}

function reply(res, status, body) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
}

async function contact(req, res) {
    let raw = "";
    for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 50000) return reply(res, 413, { error: "Your message is too long." });
    }
    const form = new URLSearchParams(raw);

    // Hidden field that only bots fill in.
    if (form.get("bot-field")) return reply(res, 200, { ok: true });

    const data = {};
    for (const [field, max] of Object.entries(LIMITS)) {
        data[field] = (form.get(field) || "").trim();
        if (!data[field] || data[field].length > max) {
            return reply(res, 400, { error: `Please check the ${field} field.` });
        }
    }
    if (!/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(data.email)) {
        return reply(res, 400, { error: "Please enter a valid email address." });
    }

    const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
    if (rateLimited(ip)) return reply(res, 429, { error: "Too many enquiries. Please try again later." });

    const failed = { error: "Sorry, your enquiry could not be sent. Please try again later." };
    const { RESEND_API_KEY, CONTACT_TO_EMAIL } = process.env;
    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Email not configured: set RESEND_API_KEY and CONTACT_TO_EMAIL");
        return reply(res, 503, failed);
    }

    const response = await fetch(RESEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            from: FROM,
            to: [CONTACT_TO_EMAIL],
            reply_to: data.email,
            subject: `Website enquiry: ${data.subject.replace(/\s+/g, " ")}`,
            text: `Name: ${data.name}\nEmail: ${data.email}\nEnquiry: ${data.subject}\n\nMessage:\n${data.message}`
        }),
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
        console.error(`Email provider returned ${response.status}: ${await response.text()}`);
        return reply(res, 502, failed);
    }
    reply(res, 200, { ok: true });
}

// Only the website's own files are public; server code and dotfiles are not.
function serve(req, res) {
    let name;
    try {
        name = decodeURIComponent(req.url.split("?")[0]).slice(1) || "index.html";
    } catch {
        name = "";
    }
    const allowed = /^(index\.html|style\.css|script\.js|images\/[\w-]+\.(jpe?g|png|webp))$/.test(name);
    const file = path.join(__dirname, name);
    if (!allowed || !["GET", "HEAD"].includes(req.method) || !fs.existsSync(file)) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
    if (req.method === "POST" && req.url === "/contact") {
        return contact(req, res).catch(error => {
            console.error("Enquiry failed:", error.message);
            if (!res.headersSent) reply(res, 500, { error: "Sorry, your enquiry could not be sent. Please try again later." });
        });
    }
    serve(req, res);
}).listen(PORT, "0.0.0.0", () => console.log(`Listening on ${PORT}`));
