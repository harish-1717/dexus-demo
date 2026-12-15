# DEXUS 2K26 — Intercollegiate Technology Symposium Website

Official animated symposium & registration platform for **DEXUS 2K26**, conducted by the **Department of Data Science, Ayya Nadar Janaki Ammal College (ANJAC), Sivakasi** on **23 December 2026**.

## Features

- **Authentic Design System**: Colors (`#070E23` midnight navy, `#04D2FD` electric cyan, `#D946EF` neon magenta, `#FF0030` crimson rules frame, `#FBBF24` gold accents), logos, brochure posters, committee details, and 7 official events extracted directly from the DEXUS 2K26 invitation brochure.
- **High-Craft Animations**: Cinematic DEXUS logo loader, interactive canvas particle network, cursor-following ambient glow, GSAP ScrollTrigger parallax, 3D tilt event cards, animated modals, and `prefers-reduced-motion` support.
- **4-Step Registration & Payment Workflow**:
  - Firebase Authentication (Email/Password + Google Sign-In)
  - Eligible streams validation (`Computer Science`, `Information Technology`, `Data Science`, `Computer Applications`)
  - Optional College Logo upload + mandatory ₹200 Payment Proof upload via Firebase Storage
  - Atomic duplicate-registration prevention & unique `DX26-XXXXXX` pass IDs
  - Printable confirmation pass (`/confirmation/:registrationId`)
- **Protected Admin Dashboard (`/admin`)**:
  - Strictly gated by Firebase Auth custom claim (`admin: true`) or `/admins/{uid}` active registry
  - Search & filter by participant, college, event, and payment status
  - Payment proof inspection modal with Verify / Reject actions and CSV export
- **Production Security Rules & Vercel Serverless APIs**:
  - `firestore.rules` & `storage.rules`
  - `/api/admin/verify-payment` and `/api/admin/update-status` using `firebase-admin` via environment variables (no hardcoded credentials).

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Populate `.env` with your Firebase Web App credentials (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`).

> **Note on Payment QR & Bank Details**: The supplied invitation brochure (`assets/event description backpage.png`) leaves the QR box blank and omits bank coordinates. Clearly marked placeholders appear in the Payment section (`src/data/symposiumData.js` -> `PAYMENT_PLACEHOLDER_DETAILS`). Replace them with official ANJAC bank/UPI details before opening registrations.

---

## Deploying Firebase Rules & Granting Admin Access

1. **Install / Authenticate Firebase CLI**:
   ```bash
   npx firebase login
   npx firebase use <your-firebase-project-id>
   ```
2. **Deploy Security Rules**:
   ```bash
   npx firebase deploy --only firestore:rules,storage
   ```
3. **Grant Admin Role** (either method works):
   - **Option A (Custom Claim via Admin SDK script)**:
     ```js
     await admin.auth().setCustomUserClaims(ADMIN_UID, { admin: true });
     ```
   - **Option B (Firestore `/admins/{uid}` document via Firebase Console)**:
     Create document `admins/<ADMIN_UID>` with `{ active: true, email: "hod@example.com" }`.

---

## Testing Security Rules with Firebase Emulator Suite

Running the Firestore Rules test suite requires **Java 21+** (used by the Firebase Local Emulator Suite):

```bash
npm test                  # Runs unit tests (validators, ID generator)
npm run test:rules        # Runs Firebase Emulator Suite rules tests (requires Java 21+)
```

---

## Deploying to Vercel

1. Push the repository to GitHub (`.gitignore` excludes `.env` and `serviceAccountKey.json`).
2. Import the project in Vercel (`npm run build`, output directory `dist`).
3. Add **Environment Variables** in Vercel Project Settings:
   - Client variables: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - Optional server-side admin API toggle & credentials:
     - `VITE_USE_ADMIN_API=true`
     - `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
4. Deploy — `vercel.json` handles SPA routing and `/api/*` serverless endpoints.
