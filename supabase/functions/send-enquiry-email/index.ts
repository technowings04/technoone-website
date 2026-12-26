// TechnoOne - e-mail notification for website enquiries (Quote / Demo / Service)
// Called by assets/js/forms.js after a successful insert into
// public.technoone_enquiries. E-mails the owner (secret NOTIFY_TO) with
// Reply-To set to the customer. No external dependencies (boots anywhere).
// Senders, first configured wins:
//   1. Resend API - secret RESEND_API_KEY (+ optional MAIL_FROM verified
//      domain; default onboarding@resend.dev sends to the owner's address).
//   2. Gmail SMTP - secrets GMAIL_USER + GMAIL_APP_PASSWORD (a Google
//      "App Password", NOT the account password), via direct SMTP below.
// If neither is configured: returns { skipped: true } (HTTP 200) - the
// enquiry is still safely stored in Supabase.

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function clean(v: unknown): string {
  return String(v ?? "").replace(/[\r\n]+/g, " ").trim();
}

function esc(v: string): string {
  return v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const FIELD_LABELS: Record<string, string> = {
  full_name: "Name",
  company: "Company",
  email: "Email",
  phone: "Phone / WhatsApp",
  city: "City",
  country: "Country",
  subject: "Subject",
  product_interest: "Product / Service",
  service_interest: "Software / Service Interest",
  quantity: "Quantity",
  timeline: "Timeline",
  budget_range: "Indicative Budget",
  demo_mode: "Demo Mode",
  preferred_date: "Preferred Date",
  preferred_time: "Preferred Time",
  message: "Requirement Details",
  source_page: "From Page",
};

const TYPE_TITLES: Record<string, string> = {
  quote: "New Quote Request",
  demo: "New Software Demo Request",
  service: "New Service Request",
  support: "New Support Request",
  general: "New Website Enquiry",
};

type Enquiry = Record<string, string | undefined>;

function rows(p: Enquiry): [string, string][] {
  const out: [string, string][] = [];
  for (const [key, label] of Object.entries(FIELD_LABELS)) {
    const val = clean(p[key]);
    if (val) out.push([label, val]);
  }
  return out;
}

async function sendViaResend(
  apiKey: string,
  from: string,
  to: string[],
  replyTo: string,
  subject: string,
  text: string,
  html: string,
): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, reply_to: replyTo, subject, text, html }),
  });
  if (!res.ok) {
    throw new Error(`Resend HTTP ${res.status}: ${await res.text()}`);
  }
}

function b64utf8(s: string): string {
  const bin = unescape(encodeURIComponent(s));
  let out = "";
  for (let i = 0; i < bin.length; i += 57) {
    out += btoa(bin.slice(i, i + 57)) + "\r\n";
  }
  return out;
}

async function sendViaGmailSmtp(
  username: string,
  password: string,
  toAddrs: string[],
  replyTo: string,
  subjectRaw: string,
  text: string,
  html: string,
): Promise<void> {
  const subject = subjectRaw.replace(/[^\x20-\x7E]/g, "-");
  const conn = await Deno.connectTls({ hostname: "smtp.gmail.com", port: 465 });
  const reader = conn.readable.getReader();
  const writer = conn.writable.getWriter();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buf = "";
  const readReply = async (): Promise<{ code: number; lines: string[] }> => {
    const lines: string[] = [];
    for (;;) {
      const idx = buf.indexOf("\n");
      if (idx >= 0) {
        const line = buf.slice(0, idx).replace(/\r$/, "");
        buf = buf.slice(idx + 1);
        lines.push(line);
        if (line.length < 4 || line[3] === " ") {
          return { code: parseInt(line.slice(0, 3), 10), lines };
        }
        continue;
      }
      const { value, done } = await reader.read();
      if (done) throw new Error("SMTP connection closed: " + lines.join(" | "));
      buf += decoder.decode(value, { stream: true });
    }
  };
  const cmd = async (s: string) => {
    await writer.write(encoder.encode(s + "\r\n"));
    return readReply();
  };
  const expect = (r: { code: number; lines: string[] }, code: number, what: string) => {
    if (r.code !== code) {
      throw new Error(`${what}: SMTP ${r.code} ${r.lines.join(" | ")}`);
    }
  };
  try {
    expect(await readReply(), 220, "Greeting");
    expect(await cmd("EHLO localhost"), 250, "EHLO");
    expect(await cmd("AUTH LOGIN"), 334, "AUTH LOGIN");
    expect(await cmd(btoa(username)), 334, "Username");
    expect(await cmd(btoa(password)), 235, "Password (check the App Password)");
    expect(await cmd(`MAIL FROM:<${username}>`), 250, "MAIL FROM");
    for (const t of toAddrs) {
      expect(await cmd(`RCPT TO:<${t}>`), 250, "RCPT TO");
    }
    expect(await cmd("DATA"), 354, "DATA");
    const boundary = "=_technoone_" + Date.now().toString(36);
    const message = [
      `From: TechnoOne Website <${username}>`,
      `To: ${toAddrs.join(", ")}`,
      `Reply-To: ${replyTo}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      b64utf8(text).trimEnd(),
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      b64utf8(html).trimEnd(),
      `--${boundary}--`,
      "",
    ].join("\r\n");
    await writer.write(encoder.encode(message + "\r\n.\r\n"));
    expect(await readReply(), 250, "Message body");
    await cmd("QUIT").catch(() => undefined);
  } finally {
    try { reader.releaseLock(); } catch { /* already released */ }
    try { writer.releaseLock(); } catch { /* already released */ }
    try { conn.close(); } catch { /* already closed */ }
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const p = (await req.json()) as Enquiry;
    const fullName = clean(p.full_name);
    const email = clean(p.email);
    if (!fullName || !email.includes("@")) {
      return json({ ok: false, error: "Missing full_name or valid email" }, 400);
    }

    const type = clean(p.type) || "general";
    const company = clean(p.company);
    const title = TYPE_TITLES[type] || TYPE_TITLES.general;
    const subject = company
      ? `${title} - ${fullName} (${company})`
      : `${title} - ${fullName}`;

    const data = rows(p);
    const text = [
      `${title} from the TechnoOne website`,
      "----------------------------------------",
      ...data.map(([k, v]) => `${k}: ${v}`),
      "",
      "Reply to this e-mail to respond to the customer directly.",
      "A copy of this enquiry is also saved in Supabase (technoone_enquiries).",
    ].join("\n");

    const tableRows = data
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0a1f44;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#334155">${esc(v)}</td></tr>`,
      )
      .join("");
    const html = `<div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto">`
      + `<div style="background:#0a1f44;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0">`
      + `<div style="font-size:18px;font-weight:800">${esc(title)}</div>`
      + `<div style="color:#9db8dc;font-size:13px;margin-top:4px">TechnoOne website &middot; Engineering. Technology. Excellence.</div></div>`
      + `<table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px">${tableRows}</table>`
      + `<p style="color:#64748b;font-size:13px;margin-top:16px">Reply to this e-mail to respond to the customer directly (Reply-To is set to ${esc(email)}). A copy is also saved in Supabase (<b>technoone_enquiries</b>).</p></div>`;

    const notifyTo = (Deno.env.get("NOTIFY_TO") || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (notifyTo.length === 0) {
      return json({ ok: false, skipped: true, reason: "NOTIFY_TO secret is not set" });
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (resendKey) {
      const fromName = Deno.env.get("MAIL_FROM_NAME") || "TechnoOne Website";
      const fromAddr = Deno.env.get("MAIL_FROM") || "onboarding@resend.dev";
      await sendViaResend(resendKey, `${fromName} <${fromAddr}>`, notifyTo, email, subject, text, html);
      return json({ ok: true, sentVia: "resend", to: notifyTo });
    }

    const gmailUser = Deno.env.get("GMAIL_USER");
    const gmailPass = (Deno.env.get("GMAIL_APP_PASSWORD") || "").replace(/\s+/g, "");
    if (gmailUser && gmailPass) {
      await sendViaGmailSmtp(gmailUser, gmailPass, notifyTo, email, subject, text, html);
      return json({ ok: true, sentVia: "gmail-smtp", to: notifyTo });
    }

    return json({
      ok: false,
      skipped: true,
      reason: "No mail sender configured yet",
      missing: ["GMAIL_APP_PASSWORD (and GMAIL_USER) - or RESEND_API_KEY"],
    });
  } catch (err) {
    console.error("send-enquiry-email failed:", err);
    return json({ ok: false, error: String(err) }, 500);
  }
});
