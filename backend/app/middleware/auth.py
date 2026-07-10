import jwt
import time
from functools import wraps
from flask import request, jsonify, g
from app.config import Config

# In-memory dictionary for sliding window rate limiting
rate_limit_store = {}

def rate_limit():
    """Simple sliding window rate limiter middleware."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            # Client identifier (IP address)
            client_ip = request.remote_addr or "127.0.0.1"
            current_time = time.time()
            
            # Initialize or clean old timestamps
            if client_ip not in rate_limit_store:
                rate_limit_store[client_ip] = []
                
            # Filter timestamps to stay within the rate limit window
            timestamps = [t for t in rate_limit_store[client_ip] if current_time - t < Config.RATE_LIMIT_WINDOW]
            rate_limit_store[client_ip] = timestamps
            
            if len(timestamps) >= Config.RATE_LIMIT_LIMIT:
                return jsonify({
                    "error": "Too Many Requests",
                    "message": f"Rate limit exceeded. Max {Config.RATE_LIMIT_LIMIT} requests per {Config.RATE_LIMIT_WINDOW} seconds."
                }), 429
                
            rate_limit_store[client_ip].append(current_time)
            return f(*args, **kwargs)
        return decorated
    return decorator

def require_auth(f):
    """Decorator to require JWT authentication on endpoints."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Express JWT as Bearer token in Authorization header
        if "Authorization" in request.headers:
            auth_header = request.headers["Authorization"]
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
                
        if not token:
            return jsonify({
                "error": "Unauthorized",
                "message": "Token is missing from the Authorization header."
            }), 401
            
        try:
            # Decode the custom backend JWT
            payload = jwt.decode(token, Config.JWT_SECRET, algorithms=[Config.JWT_ALGORITHM])
            g.user_id = payload["user_id"]
            g.user_email = payload["email"]
            g.user_role = payload.get("role", "user")
        except jwt.ExpiredSignatureError:
            return jsonify({
                "error": "Unauthorized",
                "message": "Token has expired. Please log in again."
            }), 401
        except jwt.InvalidTokenError:
            return jsonify({
                "error": "Unauthorized",
                "message": "Invalid token. Please authenticate."
            }), 401
            
        return f(*args, **kwargs)
    return decorated

def require_admin(f):
    """Decorator to restrict access to admin users only."""
    @wraps(f)
    @require_auth
    def decorated(*args, **kwargs):
        if getattr(g, "user_role", "user") != "admin":
            return jsonify({
                "error": "Forbidden",
                "message": "Access restricted. Administrator privileges required."
            }), 403
        return f(*args, **kwargs)
    return decorated

def add_security_headers(response):
    """Sets standard security headers to prevent clickjacking, XSS, and MIME-sniffing."""
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none';"
    return response
