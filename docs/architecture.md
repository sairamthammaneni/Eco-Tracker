# EcoTrack Technical Architecture Diagram & Guide

This document describes the high-level architecture, module dependencies, and data flow of the EcoTrack application.

---

## 1. High-Level Architecture Overview

EcoTrack is built as a decoupled, multi-tier web application consisting of a single-page React frontend, a RESTful Flask API backend, and a dual-mode database repository backing to either Firebase Firestore or a local SQLite instance.

```
+-------------------------------------------------------------+
|                                                             |
|                       Vite React Client                     |
|                                                             |
+-------+------------------+-----------------------+----------+
        |                  |                       |
        | Auth Token       | REST API Requests     | Auth Redirects
        v                  v                       v
+-------+------------------+-----------------------+----------+
|                                                             |
|                         Flask REST API                      |
|                                                             |
+-------+------------------+-----------------------+----------+
        |                  |                       |
        | Firebase Auth    | Calculations (Carbon) | LLM Advice
        v                  v                       v
+-------+----------+ +-----+---------------+ +-----+----------+
| Firebase Console | | Carbon Interface API| | Groq LLM API    |
| (Authentication) | | (External API)      | | (External API)  |
+-------+----------+ +-----+---------------+ +-----+----------+
        |                  |                       |
        | DB Write         | Local Factors fallback| Prompt Fallback Heuristic
        v                  v                       v
+-------+----------+ +-----+---------------+ +-----+----------+
|  Cloud Firestore | | Local Calc Engines  | | Suggestions Engine|
|  (Production DB) | | (Local Fallback Calc) | | (Rule Fallback)  |
+------------------+ +---------------------+ +----------------+
        |
        | Credentials Missing
        v
+------------------+
| Local SQLite DB  |
| (Sandbox DB)     |
+------------------+
```

---

## 2. Dynamic Dual-Mode Design Pattern

To support out-of-the-box local running without requiring active Firebase credentials, EcoTrack implements the **Dual-Mode Pattern** across key services:

### A. Database Layer (`db_service.py`)
- **Credentials Present:** Seamlessly interfaces with Cloud Firestore.
- **Credentials Absent:** Replicates the Firestore interface using a local `sqlite3` database file (`ecotrack.db`) automatically created on start.

### B. Carbon Engine (`carbon_service.py`)
- **Key Present:** Queries the Carbon Interface API for vehicle distance and flight estimates.
- **Key Absent:** Performs instant, local calculations using fallback tables of scientific emission factors.

### C. AI suggestion Engine (`ai_service.py`)
- **Key Present:** Contacts the Groq API model `llama-3.3-70b-versatile` using structured prompts to generate recommendation JSON lists.
- **Key Absent:** Evaluates emission averages using rules-based heuristics and selects matching recommendation templates based on the user's highest footprints.

---

## 3. JWT Authentication & Handshake Flow

The security system uses custom JWT tokens generated on the Flask backend, which contain the user's ID, email, and role (e.g. `admin`, `user`).

```
  Client (React)              Flask REST Backend            Firebase Admin SDK
      |                               |                             |
      | 1. Sign In (Google/Email)     |                             |
      |------------------------------>|                             |
      |                               | 2. Verify Client Auth Token |
      |                               |---------------------------->|
      |                               |                             |
      |                               | 3. Auth Token Validated     |
      |                               |<----------------------------|
      |                               |                             |
      |                               | 4. Fetch/Upsert User Profile|
      |                               |---> Writes to DB            |
      |                               |                             |
      |                               | 5. Issue JWT Session Token  |
      |<------------------------------| ( HS256 Signed token )      |
      |                               |                             |
      | 6. API Request                |                             |
      |    (Authorization: Bearer)    |                             |
      |------------------------------>|                             |
      |                               | 7. Decodes JWT locally      |
      |                               |    (Checks exp, role)       |
      |                               |                             |
      |                               | 8. Returns Resource         |
      |<------------------------------|                             |
```
