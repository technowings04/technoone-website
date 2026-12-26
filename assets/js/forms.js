/*
 * TechnoOne — form handling (Supabase backend)
 * ----------------------------------------------
 * Every form with [data-supabase-form] posts to the Supabase table
 * `technoone_enquiries` (type = quote | demo | general | service | support).
 * The footer newsletter form posts to `technoone_newsletter`.
 *
 * IMPORTANT: we send `Prefer: return=minimal`. The Row Level Security policy
 * intentionally allows anon INSERT but not SELECT, so asking PostgREST to
 * return the row would fail with an RLS error. We only need HTTP 201.
 *
 * If Supabase is unreachable (e.g. preview/offline), the submission is saved
 * to localStorage and the visitor is offered WhatsApp / e-mail fallbacks so
 * no enquiry is ever lost.
 */
(function () {
  "use strict";
  var CFG = window.TECHNOONE || {};
  var URL = (CFG.supabaseUrl || "").replace(/\/$/, "");
  var KEY = CFG.supabasePublishableKey || "";
  var TABLE = CFG.enquiriesTable || "technoone_enquiries";
  var NL_TABLE = CFG.newsletterTable || "technoone_newsletter";

  var COLUMNS = [
    "type", "full_name", "company", "email", "phone", "country", "city",
    "subject", "service_interest", "product_interest", "quantity",
    "budget_range", "timeline", "preferred_date", "preferred_time",
    "demo_mode", "message", "source_page"
  ];

  function waHref(text) {
    if (typeof window.TECHNOONE_WA_LINK === "function") return window.TECHNOONE_WA_LINK(text);
    var num = (CFG.whatsappNumber || "").replace(/\D/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
  }

  function setStatus(form, kind, html) {
    var box = form.parentElement.querySelector(".form-status") || form.querySelector(".form-status");
    if (!box) return;
    box.className = "form-status " + kind;
    box.innerHTML = html;
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function buildPayload(form) {
    var fd = new FormData(form);
    var payload = {};
    COLUMNS.forEach(function (col) {
      var v = fd.get(col);
      if (v !== null && String(v).trim() !== "") payload[col] = String(v).trim();
    });
    payload.type = form.getAttribute("data-type") || payload.type || "general";
    payload.source_page = payload.source_page || (location.pathname.split("/").pop() || "index.html");
    if (!payload.preferred_date) delete payload.preferred_date;
    return payload;
  }

  function summaryText(p) {
    var lines = [
      "Hello TechnoOne, I would like to submit an enquiry.",
      "Name: " + (p.full_name || "-"),
      "Company: " + (p.company || "-"),
      "Type: " + (p.type || "general")
    ];
    if (p.service_interest) lines.push("Interested in: " + p.service_interest);
    if (p.product_interest) lines.push("Product/Service: " + p.product_interest);
    if (p.subject) lines.push("Subject: " + p.subject);
    if (p.message) lines.push("Details: " + p.message);
    if (p.preferred_date) lines.push("Preferred date: " + p.preferred_date + (p.preferred_time ? " (" + p.preferred_time + ")" : ""));
    return lines.join("\n");
  }

  /* E-mail the site owner about Quote / Demo / Service requests.
     Fire-and-forget: the enquiry is already saved in Supabase, so a mail
     failure must never block or fail the visitor's submission. */
  function notifyOwner(payload) {
    var types = ["quote", "demo", "service"];
    if (!URL || !KEY || types.indexOf(payload.type) === -1) return;
    var fn = CFG.notifyFunction || "send-enquiry-email";
    fetch(URL + "/functions/v1/" + fn, {
      method: "POST",
      headers: {
        "apikey": KEY,
        "Authorization": "Bearer " + KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }).catch(function () { /* enquiry already saved — mail is best-effort */ });
  }

  function queueOffline(payload) {
    try {
      var q = JSON.parse(localStorage.getItem("technoone_enquiries_queue") || "[]");
      payload._queued_at = new Date().toISOString();
      q.push(payload);
      localStorage.setItem("technoone_enquiries_queue", JSON.stringify(q));
    } catch (e) { /* localStorage unavailable — WhatsApp/e-mail fallback still offered */ }
  }

  function handleEnquiry(form) {
    var btn = form.querySelector("button[type='submit']");
    var payload = buildPayload(form);

    /* Honeypot: real users never fill this hidden field */
    if (form.querySelector("[name='website_url']") && form.querySelector("[name='website_url']").value.trim() !== "") {
      setStatus(form, "success", "Thank you. Your enquiry has been received. Our team will contact you shortly.");
      form.reset();
      return Promise.resolve();
    }

    if (btn) { btn.disabled = true; btn.dataset.original = btn.innerHTML; btn.innerHTML = "Sending…"; }

    function done() { if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.original || "Submit"; } }

    if (!URL || !KEY) {
      queueOffline(payload); done();
      setStatus(form, "error",
        "Online submission is not configured yet. Your details are saved on this device — please reach us instantly via " +
        '<a href="' + waHref(summaryText(payload)) + '" target="_blank" rel="noopener">WhatsApp</a> or ' +
        '<a href="mailto:' + (CFG.email || "technowings04@gmail.com") + '">e-mail</a>.');
      return Promise.resolve();
    }

    return fetch(URL + "/rest/v1/" + TABLE, {
      method: "POST",
      headers: {
        "apikey": KEY,
        "Authorization": "Bearer " + KEY,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(payload)
    }).then(function (res) {
      done();
      if (res.ok) {
        notifyOwner(payload);
        var ref = "TO-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
        setStatus(form, "success",
          "✅ <strong>Thank you, " + (payload.full_name || "") + ".</strong> Your " +
          (payload.type === "demo" ? "demo request" : payload.type === "quote" ? "quote request" : "enquiry") +
          " has been submitted successfully (Ref: " + ref + "). Our team will get back to you within one business day. " +
          'Want a faster response? <a href="' + waHref(summaryText(payload)) + '" target="_blank" rel="noopener">Continue on WhatsApp</a>.');
        form.reset();
      } else {
        return res.text().then(function () { throw new Error("HTTP " + res.status); });
      }
    }).catch(function () {
      done();
      queueOffline(payload);
      setStatus(form, "error",
        "We could not submit online right now (network issue). Your details are saved on this device — " +
        "please send them instantly via " +
        '<a href="' + waHref(summaryText(payload)) + '" target="_blank" rel="noopener">WhatsApp</a> or ' +
        '<a href="mailto:' + (CFG.salesEmail || CFG.email || "sales@technoone.in") +
        '?subject=' + encodeURIComponent("TechnoOne enquiry — " + (payload.full_name || "")) +
        '&body=' + encodeURIComponent(summaryText(payload)) + '">e-mail</a>, and we will respond shortly.');
    });
  }

  document.querySelectorAll("form[data-supabase-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      handleEnquiry(form);
    });
  });

  /* ---------- Newsletter (footer) ---------- */
  document.querySelectorAll("form[data-newsletter-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var emailInput = form.querySelector("input[type='email']");
      var status = form.parentElement.querySelector(".newsletter-status") || form.querySelector(".newsletter-status");
      var email = emailInput ? emailInput.value.trim() : "";
      if (!email) return;
      function say(msg) { if (status) status.textContent = msg; }
      if (!URL || !KEY) { say("Thank you for subscribing."); form.reset(); return; }
      fetch(URL + "/rest/v1/" + NL_TABLE, {
        method: "POST",
        headers: {
          "apikey": KEY,
          "Authorization": "Bearer " + KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({ email: email, source_page: location.pathname.split("/").pop() || "index.html" })
      }).then(function (res) {
        if (res.ok || res.status === 409) { say("✓ Subscribed successfully. Welcome aboard!"); form.reset(); }
        else { say("Could not subscribe right now. Please try again later."); }
      }).catch(function () { say("Could not subscribe right now. Please try again later."); });
    });
  });
})();
