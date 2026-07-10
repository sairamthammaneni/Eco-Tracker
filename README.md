# EcoTrack – Personal Carbon AI Footprint Tracker

EcoTrack is a production-ready, premium-quality full-stack web application designed to help users track, analyze, and offset their personal daily carbon footprint using dynamic calculation engines and AI-driven suggestions.

It features an Apple-inspired minimalist dark/light UI, smooth Framer Motion page animations, dynamic progress rings, statistical breakdown charts, and gamification streaks.

---

## 🚀 Key Features

- **Standard/Google Authentication:** Secure login using Firebase Auth, exchanging credentials for signed JWT tokens on the backend.
- **Dual-Mode Persistence (Firestore/SQLite):** Automatically switches from production Firebase Firestore to a local SQLite database if Firebase configurations are absent.
- **Multi-Step Habit Wizard:** Responsive wizard tracking transit modes, passenger carpool shares, diet types, food waste penalties, household utility levels, and solar offsets.
- **AI Recommendation Engine (Groq / Heuristics):** Fetches 3 actionable eco-recommendations using Groq API (`llama-3.3-70b-versatile`), with rules-based heuristic fallback if keys are missing.
- **Interactive Analytics:** Heatmap density calendars, 30-day line graphs, and 14-day stacked bar charts mapping historical averages and budget limits.
- **Gamified Achievements:** Streak milestone awards, XP progression levels, achievement badges, and active challenges.
- **Multi-Format Reports:** Compiles and streams PDF statements, CSV logs, and JSON data.
- **Admin Command Portal:** System metrics tables, database user management, and API telemetry views.

---

## 🛠️ Technology Stack

- **Frontend:** React.js, TypeScript, Vite, Tailwind CSS v4, React Router, Framer Motion, Axios, Chart.js, React Hot Toast
- **Backend:** Python Flask, Flask REST API, PyJWT, Firebase Admin SDK, FPDF2, Gunicorn
- **Database:** Firebase Cloud Firestore (SQLite fallback locally)
- **APIs:** Groq API (llama-3.3-70b-versatile), Carbon Interface API

---

## 📂 Project Directory Structure

```
EcoTrack/
├── frontend/             # Vite + React (TypeScript) Application
├── backend/              # Flask REST API Web Server
├── docs/                 # Detailed system documentation
│   ├── architecture.md
│   ├── api_documentation.md
│   ├── installation.md
│   ├── deployment.md
│   ├── developer_guide.md
│   └── user_manual.md
├── firebase/             # Cloud firestore rule structures
├── .env.example          # Environment configuration template
└── README.md             # Project overview (this file)
```

---

## ⏱️ Quick Start (Local Setup)

For full setup procedures, review the [Installation Guide](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/installation.md).

### 1. Launch the Backend
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\Activate.ps1
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
python app.py
```
*Backend server will listen at `http://localhost:5000`.*

### 2. Launch the Frontend
```bash
cd ../frontend
npm install
npm run dev
```
*Vite frontend will launch at `http://localhost:3000`.*

---

## 📄 Complete Project Documentation Links

For detailed implementation and usage notes, refer to the following documents:
- 🧭 **[System Architecture](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/architecture.md)**
- 📖 **[REST API References](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/api_documentation.md)**
- 🛠️ **[Installation Guide](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/installation.md)**
- ☁️ **[Production Deployment Guide](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/deployment.md)**
- 💻 **[Developer & Customization Guide](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/developer_guide.md)**
- 📘 **[User Operations Manual](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/docs/user_manual.md)**
