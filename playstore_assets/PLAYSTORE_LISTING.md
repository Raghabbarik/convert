# SmoothConvert — Google Play Store Submission Kit

This kit contains all the assets, signing keys, app bundle (`.aab`), APK (`.apk`), graphics, and listing metadata needed to publish **SmoothConvert** on Google Play Store.

---

## 📦 1. Upload Files Overview

| Asset Name | Location / Filename | Dimensions / Format | Purpose |
| :--- | :--- | :--- | :--- |
| **Android App Bundle** | [`SmoothConvert.aab`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/SmoothConvert.aab) | `.aab` (Signed Release, 15.9 MB, `v1.0.17` / code `18`) | **Mandatory bundle to upload in Google Play Console (Release)** |
| **Direct Install APK** | [`SmoothConvert.apk`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/SmoothConvert.apk) | `.apk` (Signed Release, 19.68 MB, `v1.0.17` / code `18`) | For direct testing on any Android phone |
| **App Icon** | [`playstore_icon_512.png`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/playstore_icon_512.png) | `512 x 512 px` (32-bit RGB PNG, no alpha) | High-res store icon |
| **Feature Graphic** | [`playstore_feature_graphic_1024x500.png`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/playstore_feature_graphic_1024x500.png) | `1024 x 500 px` (RGB PNG) | Mandatory top banner in Play Store |
| **Phone Screenshot 1** | [`screenshot_1_home.png`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/screenshot_1_home.png) | `1080 x 2400 px` | Store screenshot (Light Mode / Studio) |
| **Phone Screenshot 2** | [`screenshot_2_darkmode.png`](file:///c:/Users/rragh/Downloads/convert-main/convert-main/playstore_assets/screenshot_2_darkmode.png) | `1080 x 2400 px` | Store screenshot (Dark Mode / Sync) |
| **Keystore File** | `android/app/smoothconvert-release.keystore` | RSA 2048-bit (valid until 2054) | Production signing key |

---

## 🔑 2. Release Keystore Credentials

> [!IMPORTANT]
> Keep this file and these passwords safe. You will need this same keystore for all future app updates on Google Play.

- **Keystore File**: `android/app/smoothconvert-release.keystore`
- **Keystore Password**: `SmoothConvert2026!`
- **Key Alias**: `smoothconvert`
- **Key Password**: `SmoothConvert2026!`
- **Validity**: 10,000 days (until year 2054)
- **SHA-1 Fingerprint**: `D6:40:DF:10:D6:86:C3:CA:83:17:AC:8A:0D:50:28:5B:05:CC:31:47`
- **SHA-256 Fingerprint**: `5C:09:F8:E0:AA:BF:A7:03:5B:54:A2:01:32:7A:B4:38:4F:A6:14:AE:49:06:C2:8C:A9:5F:8B:F9:AD:99:8C:12`

---

## 📝 3. Store Listing Copy (Copy & Paste Ready)

### **App Name** (Max 30 characters)
```text
SmoothConvert - PDF & Files
```

### **Short Description** (Max 80 characters)
```text
Fast, private PDF editor, converter, merger, compressor & document scanner.
```

### **Full Description** (Max 4,000 characters)
```text
SmoothConvert is your all-in-one, privacy-focused file & PDF studio. Convert, merge, split, compress, edit, protect, and scan PDFs and images directly on your device — fast, clean, and free.

🔒 ON-DEVICE PROCESSING & PRIVACY
Core PDF and image tools process files directly on your mobile device without requiring sign-up or accounts. Optional Cloud QR sharing lets you generate scannable links for small images or PDFs when needed.

⚡ COMPREHENSIVE PDF & FILE TOOLS:

• Merge PDF: Combine multiple PDF files into one clean document in seconds.
• Split PDF: Extract specific pages or split large documents into individual files.
• Compress PDF: Reduce file sizes significantly while preserving sharp visual quality.
• PDF to Image & Image to PDF: Convert JPG, PNG, WebP to PDF and extract images from PDFs with crystal-clear resolution.
• Camera Document Scanner: Scan physical receipts, forms, IDs, and documents using your camera with automatic perspective correction and contrast enhancement.
• Rotate & Reorder: Rearrange, rotate, or delete unwanted pages effortlessly.
• Password Protect & Unlock: Add or remove PDF passwords and encryption.
• OCR (Text Recognition): Extract editable text from scanned documents and images.
• Watermark & Page Numbers: Brand documents with custom watermarks, stamps, and page numbers.
• QR Code Generator & Scanner: Create customizable QR codes (URL, text, or image/PDF) and scan instantly.

✨ KEY ADVANTAGES:
✔ No Account Required: Open and convert immediately with no login gates.
✔ Beautiful Dark & Light Mode: Eye-friendly themes automatically synced with your phone.
✔ Clean, Intuitive Interface: No confusing menus, immediate access to all tools.
✔ Fast Native Downloads: Converted files save directly to your mobile Downloads folder with instant notifications.

Download SmoothConvert today and experience seamless document conversion!
```

---

## 📋 4. Google Play Console Form Answers (2025/2026 Compliant)

When completing the setup checklists in Google Play Console, use these exact answers:

### A. App Access
- **Select**: *All functionality is available without special access.*

### B. Ads & Advertising ID
- **Ads**: Select *Yes, my app contains ads.*
- **Does your app use an advertising ID?**: Select *Yes* → Check *Advertising or marketing*.

### C. Content Rating Questionnaire
- **Category**: *Utility, Productivity, Communication, or other*
- **Violence / Sexuality / Language / Controlled Substances**: *No*
- **Calculated Rating**: **Everyone / PEGI 3** (universal rating)

### D. Target Audience and Content
- **Target Age**: *18 and over* (recommended) or *13 and over*.
- **Appeal to Children**: *No*

### E. Data Safety Form (CRITICAL — Must Match Privacy Policy & AdMob SDK)
- **Does your app collect or share any of the required user data types?**: **Yes** *(required because Google AdMob collects Device / Advertising ID and diagnostic telemetry, and optional Cloud QR sharing transmits user-uploaded files)*.
- **Is all of the user data collected by your app encrypted in transit?**: **Yes** (HTTPS).
- **Do you provide a way for users to request that their data is deleted?**: **No** (no user accounts exist; files are temporary).
- **Data Types to Declare**:
  1. **Device or other IDs** → *Collected & Shared* (Purpose: *Advertising or marketing*, *Analytics*, *App functionality* via Google AdMob).
  2. **App activity / App info & performance** → *Collected* (Crash logs / Diagnostics via Google AdMob).
  3. **Photos and videos / Files and docs** → *Optional, Collected* (Only if the user explicitly uses the optional *Image / PDF to QR* cloud link tool; core tools run locally).

### F. Privacy Policy URL
- URL: `https://smoothconvert.vercel.app/privacy`

---

## 🚀 5. Step-by-Step Google Play Console Guide

1. **Sign In**: Go to [Google Play Console](https://play.google.com/console).
2. **Create App**:
   - App Name: `SmoothConvert - PDF & Files`
   - Default Language: `English (United States)`
   - App or Game: `App`
   - Free or Paid: `Free`
   - Accept the Developer Program Policies and US Export Laws, then click **Create app**.
3. **Set up Store Listing**:
   - Upload **App icon**: `playstore_assets/playstore_icon_512.png`
   - Upload **Feature graphic**: `playstore_assets/playstore_feature_graphic_1024x500.png`
   - Upload **Phone screenshots**: `playstore_assets/screenshot_1_home.png` and `playstore_assets/screenshot_2_darkmode.png`
   - Fill in **Short description** and **Full description** from Section 3 above.
4. **Complete App Content Tasks**:
   - Fill out Privacy Policy, App Access, Ads, Content Rating, Target Audience, and Data Safety (using the answers from Section 4).
5. **Create Production Release**:
   - In left menu, click **Production** (under *Release*).
   - Click **Create new release**.
   - Under *App bundles*, click **Upload** and select `playstore_assets/SmoothConvert.aab`.
   - Release name: `1.0.17 (18)`
   - Release notes:
     ```text
     Production release of SmoothConvert — All-in-One PDF & File Studio.
     • 36+ fast, private in-browser PDF, image, and utility tools.
     • Distinct colorful vector tool logos across Light & Dark mode.
     • Instant Share, native Android Downloads, external Chrome links for hosted URLs, and short URL QR sharing.
     ```
   - Click **Next** -> **Review release** -> **Start rollout to Production**!
