# EcoTrack API Endpoint Documentation

This document describes the REST API endpoints provided by the EcoTrack Flask backend, including payloads, response formats, and authorization requirements.

---

## 1. Authentication Endpoints

### A. Register Account
- **Route:** `POST /users/register`
- **Auth Required:** None (Rate-limited)
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "secure_password_123",
    "displayName": "Jane Doe"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "message": "User registered successfully.",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "uid": "local_1bcf35",
      "email": "user@example.com",
      "displayName": "Jane Doe",
      "role": "user",
      "xp": 0,
      "level": 1,
      "createdAt": "2026-07-06T03:00:00Z"
    }
  }
  ```

### B. Standard Login
- **Route:** `POST /users/login`
- **Auth Required:** None (Rate-limited)
- **Request Body (Sandbox Mode):**
  ```json
  {
    "email": "user@example.com",
    "password": "secure_password_123"
  }
  ```
- **Request Body (Firebase Mode):**
  ```json
  {
    "firebaseToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6Ik..."
  }
  ```
- **Response (200 OK):** Returns custom JWT token and profile dictionary.

### C. Google Login Handshake
- **Route:** `POST /users/google`
- **Request Body:** `{ "firebaseToken": "..." }` or `{ "email": "...", "displayName": "..." }` (fallback).
- **Response (200 OK):** Returns custom JWT token.

### D. User Profile & Settings
- **Route:** `GET /users/profile`
- **Auth Required:** Yes (JWT Bearer Token)
- **Response (200 OK):**
  ```json
  {
    "profile": {
      "uid": "local_1bcf35",
      "email": "user@example.com",
      "displayName": "Jane Doe",
      "role": "user",
      "xp": 350,
      "level": 1,
      "createdAt": "2026-07-06T03:00:00Z"
    },
    "settings": {
      "userId": "local_1bcf35",
      "theme": "dark",
      "dailyBudget": 15.0,
      "notificationsEnabled": 1,
      "emailNotifications": 1
    },
    "streak": {
      "userId": "local_1bcf35",
      "currentStreak": 3,
      "longestStreak": 5,
      "lastLoggedDate": "2026-07-05"
    }
  }
  ```

---

## 2. Habits & Calculation Endpoints

### A. Calculate On-The-Fly
- **Route:** `POST /carbon/calculate`
- **Auth Required:** Yes
- **Request Body:** Compiles travel, food, and energy structures (see payload models).
- **Response (200 OK):** Returns computed travel, food, energy, and total emissions.

### B. Log Daily Habit Wizard
- **Route:** `POST /habits/add`
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "date": "2026-07-06",
    "travel": {
      "transportType": "car_petrol",
      "distance": 45,
      "passengers": 2
    },
    "food": {
      "diet": "omnivore",
      "foodWaste": false
    },
    "energy": {
      "electricity": 12,
      "gas": 2,
      "solar": 4,
      "waterUsage": 120,
      "renewablePercentage": 30
    }
  }
  ```
- **Response (210 Created):** Returns calculations details, streaks, and achievements earned.

---

## 3. Suggestions & Reports Endpoints

### A. Get AI Suggestions
- **Route:** `GET /ai/suggestions`
- **Auth Required:** Yes
- **Response (200 OK):** Returns a list of 3 recommendation JSON objects.

### B. Download Reports
- **Routes:** `GET /reports/pdf`, `GET /reports/csv`, `GET /reports/json`
- **Auth Required:** Yes
- **Response:** Streams download files with correct MIME headers.

---

## 4. Administrative Endpoints

### A. Admin stats
- **Route:** `GET /admin/stats`
- **Auth Required:** Yes (Admin role required)
- **Response (200 OK):** Returns global platform usage metrics and API telemetry.

### B. User Management
- **Route:** `GET /admin/users` - List user objects.
- **Route:** `DELETE /admin/users/<uid>` - Delete user and associated sub-records.
