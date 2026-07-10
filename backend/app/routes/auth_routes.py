import os
import uuid
import hashlib
import logging
from datetime import datetime
from flask import Blueprint, request, jsonify, g
import firebase_admin
from firebase_admin import auth as firebase_auth
import jwt

from app.config import Config
from app.services.db_service import DBService
from app.middleware.auth import require_auth, rate_limit

logger = logging.getLogger(__name__)
auth_bp = Blueprint("auth", __name__)
db_service = DBService()

def generate_jwt(user_id, email, role):
    import jwt
    import datetime
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=Config.JWT_EXPIRATION_HOURS),
        "iat": datetime.datetime.utcnow()
    }
    return jwt.encode(payload, Config.JWT_SECRET, algorithm=Config.JWT_ALGORITHM)

def hash_password(password):
    salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000)
    return salt.hex() + ":" + key.hex()

def verify_password(stored_password, provided_password):
    try:
        salt_hex, key_hex = stored_password.split(":")
        salt = bytes.fromhex(salt_hex)
        key = bytes.fromhex(key_hex)
        new_key = hashlib.pbkdf2_hmac('sha256', provided_password.encode('utf-8'), salt, 100000)
        return key == new_key
    except Exception:
        return False

# Ensure local credentials table is created in SQLite fallback
if not db_service.use_firebase:
    cursor = db_service.sqlite_conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS local_credentials (
            userId TEXT PRIMARY KEY,
            passwordHash TEXT,
            FOREIGN KEY(userId) REFERENCES users(uid) ON DELETE CASCADE
        )
    """)
    db_service.sqlite_conn.commit()

@auth_bp.route("/users/register", methods=["POST"])
@rate_limit()
def register():
    """Registers a new user in Firebase Auth or local database fallback."""
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    display_name = data.get("displayName", "Eco Warrior")
    
    if not email or not password:
        return jsonify({"error": "Bad Request", "message": "Email and password are required fields."}), 400
        
    try:
        if db_service.use_firebase:
            # Register user in Firebase Authentication
            user_record = firebase_auth.create_user(
                email=email,
                password=password,
                display_name=display_name
            )
            uid = user_record.uid
            user_data = {
                "uid": uid,
                "email": email,
                "displayName": display_name,
                "photoURL": "",
                "role": "user",
                "createdAt": datetime.utcnow().isoformat(),
                "targetDailyBudget": 15.0,
                "xp": 0,
                "level": 1
            }
            db_service.create_user(uid, user_data)
            token = generate_jwt(uid, email, "user")
            return jsonify({
                "message": "User registered successfully under Firebase Auth.",
                "token": token,
                "user": user_data
            }), 201
        else:
            # Fallback SQLite registration
            # Check if user already exists
            existing_user = db_service.get_user_by_email(email)
            if existing_user:
                return jsonify({"error": "Conflict", "message": "A user with this email address already exists."}), 409
                
            uid = f"local_{uuid.uuid4().hex[:12]}"
            user_data = {
                "uid": uid,
                "email": email,
                "displayName": display_name,
                "photoURL": "",
                "role": "user",
                "createdAt": datetime.utcnow().isoformat(),
                "targetDailyBudget": 15.0,
                "xp": 0,
                "level": 1
            }
            db_service.create_user(uid, user_data)
            
            # Save local hashed password
            pass_hash = hash_password(password)
            db_service._execute_sqlite(
                "INSERT INTO local_credentials (userId, passwordHash) VALUES (?, ?)",
                (uid, pass_hash),
                commit=True
            )
            
            token = generate_jwt(uid, email, "user")
            return jsonify({
                "message": "User registered successfully in local sandbox database.",
                "token": token,
                "user": user_data
            }), 201
            
    except Exception as e:
        logger.error(f"Error during registration: {e}")
        return jsonify({"error": "Internal Server Error", "message": str(e)}), 500

@auth_bp.route("/users/login", methods=["POST"])
@rate_limit()
def login():
    """Logs in an existing user and returns a signed custom JWT."""
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    firebase_token = data.get("firebaseToken") # Optional, sent by client if doing Google/Email Auth directly via SDK
    
    try:
        # Case A: Client authenticated with Firebase directly and passed ID Token
        if firebase_token and db_service.use_firebase:
            decoded_token = firebase_auth.verify_id_token(firebase_token)
            uid = decoded_token["uid"]
            email = decoded_token.get("email", "")
            
            user_profile = db_service.get_user(uid)
            if not user_profile:
                # Create profile on-the-fly
                user_profile = {
                    "uid": uid,
                    "email": email,
                    "displayName": decoded_token.get("name", "Eco Warrior"),
                    "photoURL": decoded_token.get("picture", ""),
                    "role": "user",
                    "createdAt": datetime.utcnow().isoformat(),
                    "targetDailyBudget": 15.0,
                    "xp": 0,
                    "level": 1
                }
                db_service.create_user(uid, user_profile)
                
            token = generate_jwt(uid, email, user_profile.get("role", "user"))
            return jsonify({"token": token, "user": user_profile}), 200
            
        # Case B: Local email/password authentication
        if not email or not password:
            return jsonify({"error": "Bad Request", "message": "Email and password are required."}), 400
            
        if db_service.use_firebase:
            # In Firebase mode, if no firebaseToken was sent but email/password was sent,
            # we should raise an instruction or verify with Firebase REST API.
            # But the recommended workflow is: frontend SDK handles sign-in, sends firebaseToken to `/users/login`.
            # For robustness, we will report an error requesting the frontend token exchange.
            return jsonify({
                "error": "Unauthorized", 
                "message": "In production, authentication must be initiated by the frontend. Please verify Firebase client credentials."
            }), 401
        else:
            # Local SQLite authentication
            user_profile = db_service.get_user_by_email(email)
            if not user_profile:
                return jsonify({"error": "Unauthorized", "message": "Invalid email or password credentials."}), 401
                
            stored_cred = db_service._execute_sqlite(
                "SELECT passwordHash FROM local_credentials WHERE userId = ?",
                (user_profile["uid"],),
                fetchone=True
            )
            
            if not stored_cred or not verify_password(stored_cred["passwordHash"], password):
                return jsonify({"error": "Unauthorized", "message": "Invalid email or password credentials."}), 401
                
            token = generate_jwt(user_profile["uid"], email, user_profile.get("role", "user"))
            return jsonify({
                "message": "Successfully logged in via local authentication.",
                "token": token,
                "user": user_profile
            }), 200
            
    except Exception as e:
        logger.error(f"Error during login: {e}")
        return jsonify({"error": "Internal Server Error", "message": str(e)}), 500

@auth_bp.route("/users/google", methods=["POST"])
@rate_limit()
def google_login():
    """Handles Google Auth exchanges. Converts Firebase Google ID Token to custom JWT."""
    data = request.get_json() or {}
    firebase_token = data.get("firebaseToken")
    
    if not firebase_token:
        # SQLite local fallback mock Google Login (For testing frontend Google sign-in without Firebase)
        if not db_service.use_firebase:
            mock_uid = "google_mock_user_123"
            mock_email = data.get("email", "mock.google.user@gmail.com")
            mock_name = data.get("displayName", "Google Pioneer")
            mock_photo = data.get("photoURL", "")
            
            user_profile = db_service.get_user(mock_uid)
            if not user_profile:
                user_profile = {
                    "uid": mock_uid,
                    "email": mock_email,
                    "displayName": mock_name,
                    "photoURL": mock_photo,
                    "role": "user",
                    "createdAt": datetime.utcnow().isoformat(),
                    "targetDailyBudget": 15.0,
                    "xp": 0,
                    "level": 1
                }
                db_service.create_user(mock_uid, user_profile)
                
            token = generate_jwt(mock_uid, mock_email, "user")
            return jsonify({
                "message": "Mock Google login completed successfully (local sandbox fallback).",
                "token": token,
                "user": user_profile
            }), 200
            
        return jsonify({"error": "Bad Request", "message": "Firebase ID Token is missing."}), 400
        
    try:
        decoded_token = firebase_auth.verify_id_token(firebase_token)
        uid = decoded_token["uid"]
        email = decoded_token.get("email", "")
        name = decoded_token.get("name", "Google Eco Warrior")
        photo = decoded_token.get("picture", "")
        
        user_profile = db_service.get_user(uid)
        if not user_profile:
            user_profile = {
                "uid": uid,
                "email": email,
                "displayName": name,
                "photoURL": photo,
                "role": "user",
                "createdAt": datetime.utcnow().isoformat(),
                "targetDailyBudget": 15.0,
                "xp": 0,
                "level": 1
            }
            db_service.create_user(uid, user_profile)
            
        token = generate_jwt(uid, email, user_profile.get("role", "user"))
        return jsonify({"token": token, "user": user_profile}), 200
        
    except Exception as e:
        logger.error(f"Error during Google authentication exchange: {e}")
        return jsonify({"error": "Unauthorized", "message": f"Google token verification failed: {e}"}), 401

@auth_bp.route("/users/profile", methods=["GET"])
@require_auth
def profile():
    """Gets the profile and daily carbon tracking configurations of the current user."""
    user_profile = db_service.get_user(g.user_id)
    if not user_profile:
        return jsonify({"error": "Not Found", "message": "User profile not found in system databases."}), 404
        
    # Merge with settings & streak details
    settings = db_service.get_settings(g.user_id)
    streak = db_service.get_streak(g.user_id)
    
    return jsonify({
        "profile": user_profile,
        "settings": settings,
        "streak": streak
    }), 200

@auth_bp.route("/users/logout", methods=["POST"])
@require_auth
def logout():
    """Logs out user. Since JWT is stateless, we confirm token invalidation request."""
    return jsonify({"message": "Successfully logged out. Please destroy local token storage."}), 200
