# EcoTrack Installation Guide

This document describes the step-by-step procedure to set up the EcoTrack application locally for development and testing.

---

## 1. Prerequisites
Ensure you have the following installed on your machine:
- **Node.js** (v18.0.0 or higher) & **npm** (v9.0.0 or higher)
- **Python** (v3.9.0 or higher)
- **Git**

---

## 2. Setting Up the Backend

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment:**
   - **Windows (PowerShell):**
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install python packages:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Setup local Environment File:**
   - Copy `.env.example` from the root workspace to `backend/.env`:
     ```bash
     cp ../.env.example .env
     ```
   - Edit `backend/.env` with your secrets. Leaving database and API credentials blank automatically triggers SQLite, local math factors, and rule-based AI suggestions fallback.

5. **Start Flask Development Server:**
   ```bash
   python app.py
   ```
   The backend API will run on `http://localhost:5000`.

---

## 3. Setting Up the Frontend

1. **Navigate to the frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install node dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment File:**
   - Copy `.env.example` from root to `frontend/.env.local`:
     ```bash
     cp ../.env.example .env.local
     ```
   - Note: If using client-side Firebase Auth, fill in the `VITE_FIREBASE_` environment variables. If left blank, the client automatically defaults to direct HTTP REST routes against the Flask server (SQLite backend).

4. **Start Vite Development Server:**
   ```bash
   npm run dev
   ```
   The frontend UI will run on `http://localhost:3000`.

---

## 4. Running Verification Tests

1. **Verify Backend Logic:**
   Navigate back to the root of the project and execute:
   - **Windows:**
     ```powershell
     $env:PYTHONPATH="backend"
     .\venv\Scripts\python -m pytest backend/
     ```
   - **macOS / Linux:**
     ```bash
     export PYTHONPATH=backend
     ./venv/bin/pytest backend/
     ```
