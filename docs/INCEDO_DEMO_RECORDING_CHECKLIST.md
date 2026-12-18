# Smart Banking Portal — Screen Recording Checklist

Use this checklist before, during, and after recording your 4–6 minute leadership demonstration.

---

## 1. Pre-Recording Environment Setup (5–10 minutes prior)

- [ ] **Wake the Render Free backend** ~60 seconds before recording so there is no 45–60s cold-start delay on camera:
  - Open `https://smart-banking-api-4dr6.onrender.com/health` in a background tab and confirm it shows `Healthy`.
- [ ] **Prepare synthetic demo assets (no real PII or real IDs):**
  - Save a harmless 1-page sample PDF locally (for example `demo-passport-sample.pdf` containing dummy text — never a real passport, Aadhaar, PAN, or driver's license).
  - Prepare a synthetic customer email such as `demo.client@example.test`.
- [ ] **Set display & browser geometry:**
  - Use a desktop browser width of **at least `1440px`** (full-screen 1080p recommended). Avoid `1280px` width because `/agent/tickets` and `/admin/tickets` action buttons clip slightly on the right edge at `1280x800`.
  - Set browser zoom to `100%` (or `90%` on smaller laptop screens so tables fit comfortably).
- [ ] **Prepare 3 clean browser sessions (recommended for smooth role transitions):**
  - **Window / Profile 1 (Customer):** Signed into `https://smart-banking-portal.onrender.com` as your synthetic demo customer (`demo.client@example.test`), starting on `/dashboard`.
  - **Window / Profile 2 (Support Agent):** Pre-signed into `https://smart-banking-portal.onrender.com` using the seeded Support Agent account (`<seeded-agent-email>` with password read privately from your local gitignored `.env.render.local`), resting on `/agent/dashboard`.
  - **Window / Profile 3 (Admin):** Pre-signed into `https://smart-banking-portal.onrender.com` using the seeded Admin account (`<seeded-admin-email>` with password read privately from `.env.render.local`), resting on `/admin/dashboard`.
  - *(Alternative: If using one browser window, pause screen recording while logging between roles so you never spend camera time typing passwords.)*
- [ ] **Strict Secret & Privacy Hygiene:**
  - Close VS Code / IDE windows, terminal tabs, Finder windows showing `.env*` files, and Render/Neon/Backblaze dashboards.
  - Turn on **macOS Focus / Do Not Disturb** so notifications or messages do not pop up during recording.
  - Hide browser bookmarks bar (`Cmd+Shift+B`) and keep Browser DevTools **closed**.
  - **NEVER** show `.env.render.local`, `.env.neon.local`, `.env.b2.local`, JWT tokens, or passwords anywhere on screen.

---

## 2. Quick Smoke Check Before Hitting Record

- [ ] Customer Window on `/products` loads all 4 wealth products immediately.
- [ ] Support Agent Window on `/agent/dashboard` displays queue metrics cleanly.
- [ ] Admin Window on `/admin/dashboard` displays oversight charts cleanly.
- [ ] Microphone audio level tested (clear voice, low background noise).

---

## 3. During Recording Reminders

- [ ] Follow the timed sequence in [`INCEDO_DEMO_FLOW.md`](INCEDO_DEMO_FLOW.md) (**target: 4:45 – 5:30**).
- [ ] Do **not** click **Run Analysis** expecting live AI output — explain honestly that AI Copilot is disabled (`HTTP 503`) to avoid paid LLM usage in this ₹0 demo.
- [ ] Do **not** claim notifications are implemented.
- [ ] Mention the security controls visibly in action: private KYC bucket (`Pending Verification` -> `Verified`), presigned download, and role-scoped access.

---

## 4. Post-Recording Cleanup

- [ ] Review the recorded video end-to-end to verify:
  - Audio is clear and transitions feel smooth.
  - Zero credentials, `.env` files, personal emails, or OS notifications appeared.
  - Total duration sits cleanly between **4 and 6 minutes**.
- [ ] Optional: From the Admin KYC view (`<seeded-admin-email>`), delete the synthetic `demo-passport-sample.pdf` document if you want Backblaze B2 kept empty after recording.
- [ ] **Do not** delete the seeded Support Agent/Admin accounts or the 4 seeded `BankingProducts` in Neon.
