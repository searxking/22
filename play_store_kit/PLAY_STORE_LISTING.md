# SEARX — Google Play Console Publishing Kit

## 1. Store Listing Details (Policy-Compliant)

- **App Name (max 30 chars):**
  `SEARX`
- **Package Name (`applicationId`):**
  `com.aistudio.searx.kxmpzq`
- **Short Description (80 chars max — currently 77 chars):**
  `Lightweight offline calculator, unit converter, and everyday utility toolkit.`
- **Full Description:**
```text
SEARX is a fast, lightweight, and completely offline calculator and unit converter built for everyday speed and clarity.

Everything runs locally on your device with a clean, distraction-free interface, light and dark themes, and zero unnecessary permissions.

KEY TOOLS INCLUDED:

1. Standard & Scientific Calculator
• Instant live expression preview as you type
• Scientific functions: sin, cos, tan (DEG / RAD), √, x², xʸ, log, ln, π, and e
• Persistent local calculation history with one-tap reuse and clear
• One-tap copy result to clipboard

2. Unit Converter (8 Categories)
• Length (mm, cm, m, km, in, ft, yd, mi, nmi)
• Weight & Mass (mg, g, kg, t, oz, lb, st)
• Temperature (°C, °F, K)
• Area (cm², m², km², ha, ft², yd², acre, mi²)
• Volume (mL, L, m³, tsp, tbsp, fl oz, cup, gal)
• Speed (m/s, km/h, mph, knot, ft/s)
• Digital Storage (B, KB, MB, GB, TB)
• Time (ms, s, min, hr, day, wk, yr)
• Quick unit swap and live all-units comparison grid

3. Everyday Utility Calculators
• Discount & Sales Tax Calculator — calculate final price, savings, and tax
• Tip & Bill Splitter — quick tip presets and per-person split
• BMI Calculator — Metric and Imperial support with healthy range reference
• Age & Date Calculator — exact age in years, months, days, and birthday countdown

PRIVACY-FIRST & OFFLINE
• Works 100% offline — no internet connection required
• Zero sensitive permissions requested
• No ads, no tracking, and no account sign-in required
```
- **App Category:** `Tools`
- **Tags:** `Calculator`, `Unit converter`, `Utilities`
- **Developer Contact Email:** `searxking@gmail.com`

---

## 2. Graphic Assets Included in `play_store_kit/`

1. **App Icon (512 × 512 PNG):** `play_store_kit/searx_icon_512x512.png`
2. **Feature Graphic (1024 × 500 PNG):** `play_store_kit/searx_feature_graphic_1024x500.png`
3. **Screenshots (Recommended 4–6 PNG/JPEG images):**
   Capture these views directly from the AI Studio Streaming Android Emulator (or a real device) in portrait (1080×1920 or 16:9):
   - **Screenshot 1:** Calculator tab (dark mode) with a scientific expression and live result
   - **Screenshot 2:** Unit Converter tab showing Length/Weight conversion + All Units comparison grid
   - **Screenshot 3:** Tools tab showing Discount & Tax or Tip & Bill Splitter
   - **Screenshot 4:** Light mode view of Calculator or BMI Checker
   - **Screenshot 5 (Optional):** In-app Privacy Policy & App Info dialog

---

## 3. Google Play Console Declarations (Minimum Rejection Setup)

1. **Privacy Policy URL:**
   Upload `play_store_kit/privacy_policy.html` to a free public HTTPS host (e.g., GitHub Pages, Google Sites, or Netlify Drop) and paste its public HTTPS URL into **App content > Privacy policy**.
2. **App Access:**
   Select **"All functionality in my app is available without any access restrictions"** (no login required).
3. **Ads:**
   Select **"No, my app does not contain ads"**.
4. **Content Rating:**
   Complete the IARC questionnaire as a **Utility / Productivity / Tool** app with no user-generated content, no social features, no location sharing, and no purchases -> receives **Everyone / PEGI 3**.
5. **Target Audience:**
   Select **13–15, 16–17, and 18 and over** (avoid selecting Under 13 unless specifically targeting children, which avoids extra Families Policy reviews).
6. **Data Safety Form:**
   - Does your app collect or share any of the required user data types? -> **No**
   - Because SEARX requests zero permissions, has zero analytics/ads, and stores history strictly locally on-device.
7. **Closed Testing Note (for new personal Play Console accounts):**
   Google Play requires new personal developer accounts (created after Nov 2023) to run a closed test with **12 testers opted-in for 14 continuous days** before applying for Production access.

---

## 4. Generating Signed `.aab` and `.apk`

- Use the AI Studio **Settings / Export** menu to generate the signed **APK / AAB**, or export the project ZIP and open in Android Studio (**Build > Generate Signed Bundle / APK**) with your Play Console upload keystore (`my-upload-key.jks`).
- Google Play Console requires a **signed `.aab` (Android App Bundle)** for store upload; `.apk` is for direct sideloading/testing.
