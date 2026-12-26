/*
 * TechnoOne — central site configuration
 * --------------------------------------------
 * Edit the values below in ONE place and they update across the site
 * (header phone/e-mail, WhatsApp buttons, footer & contact page).
 *
 * SECURITY NOTE: supabasePublishableKey is a *publishable* (public) key.
 * It is designed to be used in browser code and is protected by Row Level
 * Security policies in Supabase. NEVER put a service_role / secret key here.
 */
window.TECHNOONE = {
  company: "TechnoOne",
  tagline: "Engineering. Technology. Excellence.",

  /* --- Contact details (replace with your real business details) --- */
  phoneDisplay: "+91 91591 62176",
  phoneHref: "tel:+919159162176",
  email: "technowings04@gmail.com",
  salesEmail: "sales@technoone.in",
  supportEmail: "support@technoone.in",
  /* WhatsApp number in international format, digits only (country code + number) */
  whatsappNumber: "919159162176",
  addressLines: [
    "TechnoOne Industrial Solutions",
    "Chengalpattu, Tamil Nadu, India"
  ],
  hours: "Mon – Sat: 9:00 AM – 6:30 PM IST",

  /* --- Supabase backend --- */
  supabaseUrl: "https://ogvuqegewxzgrzfquloq.supabase.co",
  supabasePublishableKey: "sb_publishable_lIwbZWONB2L5tpWqprI8Lw_escATuFT",
  enquiriesTable: "technoone_enquiries",
  newsletterTable: "technoone_newsletter",
  /* Edge Function that e-mails the owner on Quote / Demo / Service requests.
     It reads NOTIFY_TO (and the mail sender keys) from Supabase secrets —
     see README "E-mail notifications". */
  notifyFunction: "send-enquiry-email"
};
