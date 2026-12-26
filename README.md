# TechnoOne — Corporate Website

**Engineering. Technology. Excellence.**

A professional corporate website for **TechnoOne**, an industrial manufacturing and technology solutions company based in Tamil Nadu, India. Modern corporate/industrial design in navy blue, white, steel grey and electric blue — mobile-friendly, SEO-friendly, and publishing-ready.

## Pages

| Page | File | Highlights |
|---|---|---|
| Home | `index.html` | Hero, stats, core capabilities, why TechnoOne, process, industries, testimonials, FAQ |
| About Us | `about.html` | Story, mission/vision/values, milestones, quality & compliance |
| Manufacturing | `manufacturing.html` | Industrial machinery & components, capabilities, quality process, embedded Quote form |
| Software Development | `software.html` | ERP suite modules, manufacturing software, custom software, web/mobile apps, embedded Demo form |
| Industrial Automation & IoT | `automation.html` | PLC/SCADA, robotics, IIoT, predictive maintenance, 4-layer reference architecture |
| Industrial Services | `services.html` | Installation, maintenance & AMC plans, breakdown support, service enquiry form |
| Industries We Serve | `industries.html` | 12 sectors with challenge → solution mapping |
| Contact Us | `contact.html` | Contact cards, departments, general enquiry form |

## Lead-capture features (on every page)

- **Request a Quote** — header button + modal on every page (manufacturing/automation/service-specific fields)
- **Request a Software Demo** — modal with product pre-selection, preferred date/time, demo mode
- **WhatsApp Contact** — floating button on every page + pre-filled WhatsApp CTAs (links update from config)
- **Enquiry forms** — contact page, services page and industries page
- **Newsletter signup** — footer form

All leads go to **Supabase** (see Backend below). If the network is unavailable, the visitor is offered a pre-filled WhatsApp/e-mail fallback so no enquiry is lost, and a copy is queued in the browser's local storage.

## Tech stack

- Plain **HTML / CSS / JavaScript** — no build step, no framework lock-in, fast on Vercel
- **Supabase** (PostgreSQL + PostgREST) as the form backend
- **Vercel-ready** (`vercel.json` included) — import the GitHub repo and it deploys

## Run it locally

```bash
# any static server works, e.g.:
python3 -m http.server 8000
# then open http://localhost:8000
```

## Supabase backend (already provisioned)

Live project: **technowings Project** (`ogvuqegewxzgrzfquloq`, region `ap-northeast-1`)

| Table | Purpose |
|---|---|
| `public.technoone_enquiries` | All quote / demo / general / service enquiries (`type` column distinguishes them) |
| `public.technoone_newsletter` | Footer newsletter signups |

- Row Level Security: the public **publishable** key can `INSERT` only. Reading leads requires a logged-in team member (Supabase Auth → authenticated role) or the SQL Editor.
- The browser code sends `Prefer: return=minimal` on insert — see the note in `supabase/schema.sql` before changing policies.
- Full reproducible schema: [`supabase/schema.sql`](supabase/schema.sql) (SQL Editor → paste → Run on a fresh project).
- View leads: Supabase Dashboard → Table Editor → `technoone_enquiries`, filter by `type` and `status`.

> 🔐 `assets/js/config.js` contains only the **publishable** (public) Supabase key — safe to commit. **Never** add a `service_role` or secret key to this repo.

## E-mail notifications — Quote & Software Demo requests go to your inbox 📧

Flow: visitor submits **Request a Quote / Software Demo / Service** → enquiry saved in
`technoone_enquiries` → website calls the Supabase Edge Function
**`send-enquiry-email`** (`supabase/functions/send-enquiry-email/index.ts`) →
e-mail sent to the owner with all details and **Reply-To = the customer**, so you
can reply straight from your inbox. Subject examples:
`New Quote Request - Name (Company)` · `New Software Demo Request - Name (Company)`.

Already configured for you:

- Edge Function `send-enquiry-email` deployed (v3, verified: boots, validates, CORS-ok)
- Secret `NOTIFY_TO = technowings04@gmail.com` ← **change this to receive mails elsewhere** (comma-separate for multiple inboxes)
- Secret `GMAIL_USER = technowings04@gmail.com`, `MAIL_FROM_NAME = TechnoOne Website`

Until a sender key is added the function responds `{skipped: true}` and enquiries are
still saved — nothing breaks. **One-time step to switch on actual mail:**

### Option A — Send via your Gmail (recommended)

1. On the `technowings04@gmail.com` Google account, ensure **2-Step Verification** is on:
   <https://myaccount.google.com/security> → *2-Step Verification*.
2. Create an **App Password**: <https://myaccount.google.com/apppasswords> → name it
   `TechnoOne Website` → copy the 16-character password shown.
3. In Supabase Dashboard → your project → **Project Settings → Edge Functions → Secrets**
   (or *Vault/Secrets*), add: **`GMAIL_APP_PASSWORD`** = the 16-character password
   (spaces are fine — they are stripped automatically).
4. Submit a test Quote on the website — the notification e-mail should land in your inbox.

> ⚠️ Never share your Google password or App Password in chat, git, or e-mail. The App
> Password above is the only credential to add, and only inside Supabase Secrets.

### Option B — Send via Resend instead

1. Sign up at <https://resend.com> with the same Gmail address → **API Keys → Create**.
2. Add secret **`RESEND_API_KEY`** in Supabase (same place as above). The function prefers
   Resend when present and defaults to `onboarding@resend.dev`, which may send to the
   account owner's own address; later verify your domain and set **`MAIL_FROM`** to use it.

General enquiries and newsletter signups are saved in Supabase but do **not** send an
e-mail (only `quote`, `demo` and `service` types notify) — ask if you would like all types.

## Push this repo to GitHub

This folder is already a git repository with a first commit. To publish it under your GitHub account:

1. On [github.com](https://github.com/new), create an **empty** repository named e.g. `technoone-website` (do **not** initialise it with a README — this repo already has one).
2. Then run:

```bash
cd technoone-website
git remote add origin https://github.com/<YOUR-USERNAME>/technoone-website.git
git branch -M main
git push -u origin main
```

That's it — the full site, images and Supabase schema docs are in the repo.

## Deploy on Vercel (recommended)

1. Push to GitHub (steps above).
2. In [Vercel](https://vercel.com/new) → **Import** → select the `technoone-website` repository.
3. Framework preset: **Other**. Build command: *(leave empty)*. Output directory: *(leave default / `.`)*.
4. Deploy. Every future `git push` to `main` auto-deploys.

No environment variables are required — the Supabase publishable key lives in `assets/js/config.js` by design (it is a public key protected by RLS).

## Customise before launch ✅

Replace these placeholders with TechnoOne's real details:

- [ ] **Contact details** — phone, WhatsApp number, e-mails, office address, hours: edit **once** in [`assets/js/config.js`](assets/js/config.js); header, footer, contact page and all WhatsApp buttons update automatically.
- [ ] **Domain** — canonical/OG URLs and `sitemap.xml`/`robots.txt` use `https://www.technoone.in`. Search-replace if your domain differs, then submit the sitemap in Google Search Console.
- [ ] **Photos** — `assets/images/` contains professional industrial photography, including AI-generated hero images created for this site. Swap in real plant/product photos as they become available (keep the same file names to avoid edits).
- [ ] **Stats & testimonials** — home-page numbers (15+ years, 500+ projects…) and client quotes are realistic placeholders; replace with verified figures and real client testimonials (with permission).
- [ ] **Address / map** — the contact page links to Google Maps for a generic Tamil Nadu industrial estate; point it to your exact works address.

## Folder structure

```
technoone-website/
├── index.html  about.html  manufacturing.html  software.html
├── automation.html  services.html  industries.html  contact.html
├── assets/
│   ├── css/style.css
│   ├── js/config.js      ← contact details + Supabase keys (edit me)
│   ├── js/main.js        ← nav, modals, FAQ, counters
│   ├── js/forms.js       ← Supabase form submission + fallbacks
│   └── images/           ← industrial photography
├── supabase/schema.sql   ← backend schema (RLS policies included)
├── sitemap.xml  robots.txt  vercel.json
└── README.md
```

## SEO built in

Unique title/description/keywords per page, semantic HTML, Open Graph tags, canonical URLs, `Organization` + `WebSite` JSON-LD (home), descriptive image alt text, `sitemap.xml`, and `robots.txt`.

---

© 2026 TechnoOne · Engineering. Technology. Excellence.
