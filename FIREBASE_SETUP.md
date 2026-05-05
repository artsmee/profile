# Firebase Setup Guide for Imee Isanan Portfolio

## Overview
Firebase **Firestore** provides free cloud database for your gallery:
- **Firestore Database** - Store artwork metadata AND images as base64
- **Cross-device sync** - Works on any device/browser
- **No backend code needed** - All client-side
- **No Storage needed** - Images embedded in documents (800KB max per image)

> **Note:** Firebase Storage now requires paid plan. We use Firestore only with base64 images.

## Free Tier Limits (Spark Plan)
| Feature | Limit |
|---------|-------|
| Firestore Storage | 1 GB total |
| Firestore Reads | 50,000/day |
| Firestore Writes | 20,000/day |
| Max image size | ~800KB per artwork |

> **Note:** For a personal art portfolio, these limits are more than enough!

---

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **"Add project"**
3. Enter project name: `imee-art-portfolio` (or any name)
4. Disable Google Analytics (optional, for simplicity)
5. Click **Create project**

---

## Step 2: Enable Firestore Database

1. In Firebase Console, click **Build** → **Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** (allows read/write for 30 days)
4. Select location: **asia-southeast1 (Singapore)** (closest to Philippines)
5. Click **Enable**

> **⚠️ Important:** Test mode allows anyone to read/write. For production, add security rules (see bottom).

> **⚠️ Storage Notice:** Firebase Storage requires paid plan. We're using Firestore only.

---

## Step 3: Enable Google Authentication

1. In Firebase Console, click **Build** → **Authentication**
2. Click **Get started**
3. Under **Sign-in method** tab, click **Google**
4. Toggle **Enable**
5. Add support email: `imee.isanan143@gmail.com`
6. Click **Save**

## Step 4: Get Config Values

1. Click **Project Overview** (gear icon) → **Project settings**
2. Under **Your apps**, click **</> (Web)**
3. Enter app nickname: `portfolio`
4. Click **Register app**
5. Copy the `firebaseConfig` object values

---

## Step 5: Update Config File

Open `firebase-config.js` and replace placeholder values:

```javascript
const firebaseConfig = {
    apiKey: "AIzaSyB...",           // From Firebase console
    authDomain: "imee-art-portfolio.firebaseapp.com",
    projectId: "imee-art-portfolio",
    storageBucket: "imee-art-portfolio.appspot.com",  // Optional now
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};
```

---

## Step 6: Secure Firestore Rules

In Firebase Console → Firestore Database → **Rules**, add:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /gallery/{document} {
      // Anyone can view the gallery
      allow read: if true;
      
      // Only imee.isanan143@gmail.com can write
      allow write: if request.auth != null && 
                     request.auth.token.email == 'imee.isanan143@gmail.com';
    }
  }
}
```

Click **Publish**.

---

## Step 7: Test It

1. Open `admin.html` in browser
2. Click **Sign in with Google**
3. **Only** `imee.isanan143@gmail.com` can access - other emails will be rejected
4. Add an artwork with image (under 800KB)
5. Open `index.html` - artwork should appear with ☁️ Cloud badge

---

## Admin Access

**Authorized email only:** `imee.isanan143@gmail.com`

The admin panel (`admin.html`) now requires Google Sign-In. If someone tries to sign in with a different Gmail, they'll see:
> "Access denied. Email [their-email] is not authorized."

---

## Image Size Guidelines

| Original Size | Recommended |
|---------------|-------------|
| Phone photo (2-4MB) | Resize to 1200x800, 70% quality |
| Camera photo (5MB+) | Resize to 1200x800, 60% quality |
| Digital art | Export as JPEG at 80% quality |

**Tools to resize:**
- Online: [picresize.com](https://picresize.com), [squoosh.app](https://squoosh.app)
- Windows: Paint, Photos app
- Mac: Preview

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Firebase not loaded" | Check internet, verify SDK URLs |
| "Permission denied" | Firestore rules in locked mode, enable test mode |
| "Document too large" | Image > 800KB, resize it |
| Images slow to load | Images are large, resize before upload |

---

## Alternative: Stay Local (No Firebase)

Don't want Firebase? Use localStorage-only:

1. Edit `admin.html`:
   ```html
   <script src="admin.js"></script>  <!-- Instead of admin-firestore-only.js -->
   ```

2. Remove Firebase scripts from `index.html` (optional)

3. Gallery works with browser storage only

---

## Cost Warning

Firebase Spark plan is **completely free**. Limits:
- 50,000 reads/day = ~1,600 page views/day
- 20,000 writes/day = ~650 uploads/day

You'll never hit these with a personal portfolio.
