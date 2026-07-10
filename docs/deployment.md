# EcoTrack Production Deployment Guide

This document explains how to deploy the EcoTrack application to cloud environments for public production use.

---

## 1. Database & Auth Setup (Google Firebase Console)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add Project**.
2. **Enable Firestore Database:**
   - In the sidebar, select **Build > Firestore Database**.
   - Click **Create Database** and configure the location near your users. Start in test or production mode (apply the security rules from `firebase/firestore.rules`).
3. **Enable Firebase Authentication:**
   - Select **Build > Authentication > Get Started**.
   - Enable the **Email/Password** provider.
   - Enable the **Google** sign-in provider.
4. **Generate Service Account Private Key:**
   - Navigate to **Project Settings (Gear icon) > Service Accounts**.
   - Under Firebase Admin SDK, select Python and click **Generate new private key**.
   - Save this JSON file securely (this will be loaded on the Render backend).
5. **Get Client Credentials:**
   - In **Project Settings > General**, scroll down to **Your apps** and add a Web app.
   - Copy the `firebaseConfig` keys for the frontend configuration.

---

## 2. Deploying Backend (Render / Heroku)

Deploy the Flask API to **Render** using a Web Service:

1. Connect your GitHub repository to your Render dashboard.
2. Create a new **Web Service** and choose the `backend/` path or configure the root directories.
3. Configure the following settings:
   - **Environment:** `Python`
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `gunicorn --config backend/gunicorn.conf.py app:app` (ensure current directory contains `app.py` or set CWD in render shell)
4. Add the following **Environment Variables** in Render:
   - `FLASK_ENV=production`
   - `JWT_SECRET=your_long_production_secret_key`
   - `FIREBASE_SERVICE_ACCOUNT_KEY=paste_raw_json_string_here` (or path to a service account JSON configured via disk mounts)
   - `CARBON_INTERFACE_API_KEY=your_carbon_interface_api_key`
   - `GROQ_API_KEY=your_groq_api_key`
5. Click **Deploy Web Service** and record the public API URL (e.g., `https://ecotrack-api.onrender.com`).

---

## 3. Deploying Frontend (Vercel / Netlify)

Deploy the single-page React app to **Vercel**:

1. Log in to Vercel and click **Add New > Project**.
2. Connect your GitHub repository and select the **Root Directory** as `frontend`.
3. Configure the build options:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add the following **Environment Variables**:
   - `VITE_FIREBASE_API_KEY=your_client_api_key`
   - `VITE_FIREBASE_AUTH_DOMAIN=your_project_auth_domain`
   - `VITE_FIREBASE_PROJECT_ID=your_project_id`
   - `VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id`
   - `VITE_FIREBASE_APP_ID=your_app_id`
5. Configure Vercel to route all frontend routes back to `index.html` (to support React Router routing) by creating a `frontend/vercel.json` file:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
6. Deploy the project. Vercel will host the web application.
