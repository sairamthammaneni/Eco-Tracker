import os
import json
import sqlite3
import logging
from datetime import datetime
import firebase_admin
from firebase_admin import credentials, firestore
from app.config import Config

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DBService:
    _instance = None
    
    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super(DBService, cls).__new__(cls, *args, **kwargs)
            cls._instance._initialized = False
        return cls._instance
        
    def __init__(self):
        if self._initialized:
            return
            
        self.use_firebase = False
        self.db = None
        self.sqlite_conn = None
        
        # Try to initialize Firebase
        if Config.FIREBASE_SERVICE_ACCOUNT_KEY:
            try:
                # Key can be a filepath or a raw JSON string
                if os.path.exists(Config.FIREBASE_SERVICE_ACCOUNT_KEY):
                    cred = credentials.Certificate(Config.FIREBASE_SERVICE_ACCOUNT_KEY)
                else:
                    # Try parsing as JSON string
                    cred_dict = json.loads(Config.FIREBASE_SERVICE_ACCOUNT_KEY)
                    cred = credentials.Certificate(cred_dict)
                
                # Check if app is already initialized
                if not firebase_admin._apps:
                    firebase_admin.initialize_app(cred)
                self.db = firestore.client()
                self.use_firebase = True
                logger.info("Firebase Firestore successfully initialized as the database engine.")
            except Exception as e:
                logger.warning(f"Failed to initialize Firebase Admin SDK: {e}. Falling back to SQLite mode.")
        else:
            logger.info("No FIREBASE_SERVICE_ACCOUNT_KEY specified. Initializing SQLite local fallback engine.")
            
        if not self.use_firebase:
            self._init_sqlite()
            
        self._initialized = True

    def _init_sqlite(self):
        """Initializes local SQLite database schema if Firestore is unavailable."""
        db_path = Config.SQLITE_DB_PATH
        db_dir = os.path.dirname(db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
            
        self.sqlite_conn = sqlite3.connect(db_path, check_same_thread=False)
        self.sqlite_conn.row_factory = sqlite3.Row
        
        cursor = self.sqlite_conn.cursor()
        
        # Users Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                uid TEXT PRIMARY KEY,
                email TEXT UNIQUE,
                displayName TEXT,
                photoURL TEXT,
                role TEXT DEFAULT 'user',
                targetDailyBudget REAL DEFAULT 15.0,
                xp INTEGER DEFAULT 0,
                level INTEGER DEFAULT 1,
                createdAt TEXT
            )
        """)
        
        # Carbon History Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS carbon_history (
                id TEXT PRIMARY KEY,
                userId TEXT,
                date TEXT,
                travelEmissions REAL DEFAULT 0,
                foodEmissions REAL DEFAULT 0,
                energyEmissions REAL DEFAULT 0,
                totalEmissions REAL DEFAULT 0,
                budget REAL DEFAULT 15.0,
                remaining REAL DEFAULT 15.0,
                streakCount INTEGER DEFAULT 0,
                createdAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Travel Logs Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS travel_logs (
                id TEXT PRIMARY KEY,
                userId TEXT,
                date TEXT,
                transportType TEXT,
                distance REAL,
                passengers INTEGER,
                emissions REAL,
                createdAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Food Logs Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS food_logs (
                id TEXT PRIMARY KEY,
                userId TEXT,
                date TEXT,
                diet TEXT,
                foodWaste INTEGER,
                emissions REAL,
                createdAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Energy Logs Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS energy_logs (
                id TEXT PRIMARY KEY,
                userId TEXT,
                date TEXT,
                electricity REAL,
                gas REAL,
                solar REAL,
                waterUsage REAL,
                renewablePercentage REAL,
                emissions REAL,
                createdAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Achievements Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS achievements (
                id TEXT PRIMARY KEY,
                userId TEXT,
                badgeId TEXT,
                badgeName TEXT,
                badgeIcon TEXT,
                description TEXT,
                unlockedAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Streaks Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS streaks (
                userId TEXT PRIMARY KEY,
                currentStreak INTEGER DEFAULT 0,
                longestStreak INTEGER DEFAULT 0,
                lastLoggedDate TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Notifications Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                userId TEXT,
                title TEXT,
                message TEXT,
                type TEXT,
                read INTEGER DEFAULT 0,
                createdAt TEXT,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Settings Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                userId TEXT PRIMARY KEY,
                theme TEXT DEFAULT 'light',
                dailyBudget REAL DEFAULT 15.0,
                notificationsEnabled INTEGER DEFAULT 1,
                emailNotifications INTEGER DEFAULT 1,
                FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
            )
        """)
        
        # Seed an admin user and a default test user if empty
        cursor.execute("SELECT COUNT(*) FROM users")
        if cursor.fetchone()[0] == 0:
            now_str = datetime.utcnow().isoformat()
            # Seed test admin
            cursor.execute(
                "INSERT INTO users (uid, email, displayName, role, targetDailyBudget, xp, level, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                ("admin123", "admin@ecotrack.ai", "System Admin", "admin", 15.0, 1000, 3, now_str)
            )
            # Seed test user
            cursor.execute(
                "INSERT INTO users (uid, email, displayName, role, targetDailyBudget, xp, level, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                ("user123", "eco.enthusiast@gmail.com", "Eco Pioneer", "user", 15.0, 320, 1, now_str)
            )
            # Seed default settings
            cursor.execute("INSERT INTO settings (userId, theme, dailyBudget, notificationsEnabled, emailNotifications) VALUES (?, ?, ?, ?, ?)", ("admin123", "dark", 15.0, 1, 1))
            cursor.execute("INSERT INTO settings (userId, theme, dailyBudget, notificationsEnabled, emailNotifications) VALUES (?, ?, ?, ?, ?)", ("user123", "light", 15.0, 1, 1))
            
            # Seed default streaks
            cursor.execute("INSERT INTO streaks (userId, currentStreak, longestStreak, lastLoggedDate) VALUES (?, ?, ?, ?)", ("user123", 3, 5, datetime.utcnow().strftime("%Y-%m-%d")))
            
            # Seed some mock carbon history logs
            import random
            from datetime import timedelta
            today = datetime.utcnow()
            for i in range(15):
                log_date = (today - timedelta(days=i)).strftime("%Y-%m-%d")
                cid = f"ch_{i}_{log_date}"
                travel = round(random.uniform(2.0, 6.0), 2)
                food = round(random.uniform(1.5, 4.5), 2)
                energy = round(random.uniform(3.0, 8.0), 2)
                total = round(travel + food + energy, 2)
                budget = 15.0
                rem = round(budget - total, 2)
                cursor.execute(
                    "INSERT INTO carbon_history (id, userId, date, travelEmissions, foodEmissions, energyEmissions, totalEmissions, budget, remaining, streakCount, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (cid, "user123", log_date, travel, food, energy, total, budget, rem, 3, (today - timedelta(days=i)).isoformat())
                )
                
            self.sqlite_conn.commit()
            
        self.sqlite_conn.commit()
        logger.info("SQLite local database engine schema checks complete.")

    # --- Database Helpers ---
    
    def _execute_sqlite(self, query, params=(), commit=False, fetchall=False, fetchone=False):
        cursor = self.sqlite_conn.cursor()
        cursor.execute(query, params)
        if commit:
            self.sqlite_conn.commit()
            return cursor.lastrowid
        if fetchall:
            return [dict(row) for row in cursor.fetchall()]
        if fetchone:
            res = cursor.fetchone()
            return dict(res) if res else None
        return None

    # --- User Profile Handlers ---
    
    def get_user(self, uid):
        if self.use_firebase:
            doc = self.db.collection("users").document(uid).get()
            return doc.to_dict() if doc.exists else None
        else:
            return self._execute_sqlite("SELECT * FROM users WHERE uid = ?", (uid,), fetchone=True)
            
    def get_user_by_email(self, email):
        if self.use_firebase:
            docs = self.db.collection("users").where("email", "==", email).limit(1).get()
            return docs[0].to_dict() if docs else None
        else:
            return self._execute_sqlite("SELECT * FROM users WHERE email = ?", (email,), fetchone=True)
            
    def create_user(self, uid, data):
        if self.use_firebase:
            self.db.collection("users").document(uid).set(data)
            # Default settings
            self.db.collection("settings").document(uid).set({
                "userId": uid, "theme": "light", "dailyBudget": data.get("targetDailyBudget", 15.0),
                "notificationsEnabled": True, "emailNotifications": True
            })
            # Default streak
            self.db.collection("streaks").document(uid).set({
                "userId": uid, "currentStreak": 0, "longestStreak": 0, "lastLoggedDate": ""
            })
            return data
        else:
            self._execute_sqlite(
                "INSERT INTO users (uid, email, displayName, photoURL, role, targetDailyBudget, xp, level, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (uid, data.get("email"), data.get("displayName", ""), data.get("photoURL", ""), data.get("role", "user"), data.get("targetDailyBudget", 15.0), data.get("xp", 0), data.get("level", 1), data.get("createdAt")),
                commit=True
            )
            self._execute_sqlite("INSERT OR IGNORE INTO settings (userId, theme, dailyBudget, notificationsEnabled, emailNotifications) VALUES (?, ?, ?, ?, ?)", (uid, "light", data.get("targetDailyBudget", 15.0), 1, 1), commit=True)
            self._execute_sqlite("INSERT OR IGNORE INTO streaks (userId, currentStreak, longestStreak, lastLoggedDate) VALUES (?, ?, ?, ?)", (uid, 0, 0, ""), commit=True)
            return data

    def update_user(self, uid, data):
        if self.use_firebase:
            self.db.collection("users").document(uid).update(data)
        else:
            set_clause = ", ".join([f"{k} = ?" for k in data.keys()])
            params = list(data.values()) + [uid]
            self._execute_sqlite(f"UPDATE users SET {set_clause} WHERE uid = ?", params, commit=True)
            
    def delete_user(self, uid):
        if self.use_firebase:
            # Delete user sub-records (in actual app, delete all linked collections as well)
            self.db.collection("users").document(uid).delete()
            self.db.collection("settings").document(uid).delete()
            self.db.collection("streaks").document(uid).delete()
            # Clean up history logs in Firestore
            for col in ["carbon_history", "travel_logs", "food_logs", "energy_logs", "achievements", "notifications"]:
                docs = self.db.collection(col).where("userId", "==", uid).get()
                for doc in docs:
                    doc.reference.delete()
        else:
            self._execute_sqlite("DELETE FROM users WHERE uid = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM settings WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM streaks WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM carbon_history WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM travel_logs WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM food_logs WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM energy_logs WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM achievements WHERE userId = ?", (uid,), commit=True)
            self._execute_sqlite("DELETE FROM notifications WHERE userId = ?", (uid,), commit=True)

    def list_users(self):
        if self.use_firebase:
            docs = self.db.collection("users").get()
            return [doc.to_dict() for doc in docs]
        else:
            return self._execute_sqlite("SELECT * FROM users", fetchall=True)

    # --- Habit & Carbon History Handlers ---
    
    def log_travel(self, data):
        if self.use_firebase:
            self.db.collection("travel_logs").document(data["id"]).set(data)
        else:
            self._execute_sqlite(
                "INSERT INTO travel_logs (id, userId, date, transportType, distance, passengers, emissions, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (data["id"], data["userId"], data["date"], data["transportType"], data["distance"], data["passengers"], data["emissions"], data["createdAt"]),
                commit=True
            )
            
    def log_food(self, data):
        if self.use_firebase:
            self.db.collection("food_logs").document(data["id"]).set(data)
        else:
            self._execute_sqlite(
                "INSERT INTO food_logs (id, userId, date, diet, foodWaste, emissions, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (data["id"], data["userId"], data["date"], data["diet"], 1 if data["foodWaste"] else 0, data["emissions"], data["createdAt"]),
                commit=True
            )
            
    def log_energy(self, data):
        if self.use_firebase:
            self.db.collection("energy_logs").document(data["id"]).set(data)
        else:
            self._execute_sqlite(
                "INSERT INTO energy_logs (id, userId, date, electricity, gas, solar, waterUsage, renewablePercentage, emissions, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (data["id"], data["userId"], data["date"], data["electricity"], data["gas"], data["solar"], data["waterUsage"], data["renewablePercentage"], data["emissions"], data["createdAt"]),
                commit=True
            )
            
    def get_carbon_history(self, userId, limit=30):
        if self.use_firebase:
            docs = self.db.collection("carbon_history")\
                .where("userId", "==", userId)\
                .order_by("date", direction=firestore.Query.DESCENDING)\
                .limit(limit).get()
            return [doc.to_dict() for doc in docs]
        else:
            return self._execute_sqlite(
                "SELECT * FROM carbon_history WHERE userId = ? ORDER BY date DESC LIMIT ?",
                (userId, limit),
                fetchall=True
            )

    def get_carbon_day(self, userId, date):
        if self.use_firebase:
            docs = self.db.collection("carbon_history")\
                .where("userId", "==", userId)\
                .where("date", "==", date).limit(1).get()
            return docs[0].to_dict() if docs else None
        else:
            return self._execute_sqlite(
                "SELECT * FROM carbon_history WHERE userId = ? AND date = ?",
                (userId, date),
                fetchone=True
            )

    def upsert_carbon_history(self, data):
        if self.use_firebase:
            self.db.collection("carbon_history").document(data["id"]).set(data)
        else:
            # Check if it exists
            exists = self._execute_sqlite("SELECT id FROM carbon_history WHERE userId = ? AND date = ?", (data["userId"], data["date"]), fetchone=True)
            if exists:
                self._execute_sqlite(
                    "UPDATE carbon_history SET travelEmissions = ?, foodEmissions = ?, energyEmissions = ?, totalEmissions = ?, budget = ?, remaining = ?, streakCount = ? WHERE userId = ? AND date = ?",
                    (data["travelEmissions"], data["foodEmissions"], data["energyEmissions"], data["totalEmissions"], data["budget"], data["remaining"], data["streakCount"], data["userId"], data["date"]),
                    commit=True
                )
            else:
                self._execute_sqlite(
                    "INSERT INTO carbon_history (id, userId, date, travelEmissions, foodEmissions, energyEmissions, totalEmissions, budget, remaining, streakCount, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (data["id"], data["userId"], data["date"], data["travelEmissions"], data["foodEmissions"], data["energyEmissions"], data["totalEmissions"], data["budget"], data["remaining"], data["streakCount"], data["createdAt"]),
                    commit=True
                )

    # --- Settings Handlers ---
    
    def get_settings(self, userId):
        if self.use_firebase:
            doc = self.db.collection("settings").document(userId).get()
            return doc.to_dict() if doc.exists else None
        else:
            return self._execute_sqlite("SELECT * FROM settings WHERE userId = ?", (userId,), fetchone=True)
            
    def update_settings(self, userId, data):
        if self.use_firebase:
            self.db.collection("settings").document(userId).update(data)
        else:
            set_clause = ", ".join([f"{k} = ?" for k in data.keys()])
            params = list(data.values()) + [userId]
            self._execute_sqlite(f"UPDATE settings SET {set_clause} WHERE userId = ?", params, commit=True)

    # --- Streaks Handlers ---
    
    def get_streak(self, userId):
        if self.use_firebase:
            doc = self.db.collection("streaks").document(userId).get()
            return doc.to_dict() if doc.exists else None
        else:
            return self._execute_sqlite("SELECT * FROM streaks WHERE userId = ?", (userId,), fetchone=True)
            
    def update_streak(self, userId, currentStreak, longestStreak, lastLoggedDate):
        if self.use_firebase:
            self.db.collection("streaks").document(userId).set({
                "userId": userId, "currentStreak": currentStreak, "longestStreak": longestStreak, "lastLoggedDate": lastLoggedDate
            })
        else:
            self._execute_sqlite(
                "INSERT OR REPLACE INTO streaks (userId, currentStreak, longestStreak, lastLoggedDate) VALUES (?, ?, ?, ?)",
                (userId, currentStreak, longestStreak, lastLoggedDate),
                commit=True
            )

    # --- Achievements Handlers ---
    
    def get_achievements(self, userId):
        if self.use_firebase:
            docs = self.db.collection("achievements").where("userId", "==", userId).get()
            return [doc.to_dict() for doc in docs]
        else:
            return self._execute_sqlite("SELECT * FROM achievements WHERE userId = ?", (userId,), fetchall=True)
            
    def award_achievement(self, data):
        if self.use_firebase:
            # Avoid duplicate badges
            badge_id = data["badgeId"]
            uid = data["userId"]
            docs = self.db.collection("achievements").where("userId", "==", uid).where("badgeId", "==", badge_id).limit(1).get()
            if not docs:
                self.db.collection("achievements").document(data["id"]).set(data)
                return True
            return False
        else:
            exists = self._execute_sqlite("SELECT id FROM achievements WHERE userId = ? AND badgeId = ?", (data["userId"], data["badgeId"]), fetchone=True)
            if not exists:
                self._execute_sqlite(
                    "INSERT INTO achievements (id, userId, badgeId, badgeName, badgeIcon, description, unlockedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (data["id"], data["userId"], data["badgeId"], data["badgeName"], data["badgeIcon"], data["description"], data["unlockedAt"]),
                    commit=True
                )
                return True
            return False

    # --- Notifications Handlers ---
    
    def get_notifications(self, userId, unread_only=False):
        if self.use_firebase:
            q = self.db.collection("notifications").where("userId", "==", userId)
            if unread_only:
                q = q.where("read", "==", False)
            docs = q.order_by("createdAt", direction=firestore.Query.DESCENDING).get()
            return [doc.to_dict() for doc in docs]
        else:
            if unread_only:
                return self._execute_sqlite("SELECT * FROM notifications WHERE userId = ? AND read = 0 ORDER BY createdAt DESC", (userId,), fetchall=True)
            return self._execute_sqlite("SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC", (userId,), fetchall=True)
            
    def add_notification(self, data):
        if self.use_firebase:
            self.db.collection("notifications").document(data["id"]).set(data)
        else:
            self._execute_sqlite(
                "INSERT INTO notifications (id, userId, title, message, type, read, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (data["id"], data["userId"], data["title"], data["message"], data["type"], 1 if data["read"] else 0, data["createdAt"]),
                commit=True
            )
            
    def mark_notifications_read(self, userId):
        if self.use_firebase:
            docs = self.db.collection("notifications").where("userId", "==", userId).where("read", "==", False).get()
            for doc in docs:
                doc.reference.update({"read": True})
        else:
            self._execute_sqlite("UPDATE notifications SET read = 1 WHERE userId = ?", (userId,), commit=True)
