import logging
from flask import Flask, jsonify
from flask_cors import CORS

from app.config import Config
from app.middleware.auth import add_security_headers

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

def create_app():
    """Initializes Flask application, setups Blueprints, CORS, error handling and security headers."""
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Configure Cross-Origin Resource Sharing
    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
    
    # Register blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.carbon_routes import carbon_bp
    from app.routes.habit_routes import habit_bp
    from app.routes.ai_routes import ai_bp
    from app.routes.report_routes import report_bp
    from app.routes.admin_routes import admin_bp
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(carbon_bp)
    app.register_blueprint(habit_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(admin_bp)
    
    # Security header injector after each request completes
    app.after_request(add_security_headers)
    
    # Global Error Handlers
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({
            "error": "Bad Request",
            "message": error.description or "The server could not understand the request due to invalid syntax."
        }), 400
        
    @app.errorhandler(401)
    def unauthorized(error):
        return jsonify({
            "error": "Unauthorized",
            "message": error.description or "The request requires user authentication."
        }), 401
        
    @app.errorhandler(403)
    def forbidden(error):
        return jsonify({
            "error": "Forbidden",
            "message": error.description or "The server understood the request but refuses to authorize it."
        }), 403
        
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            "error": "Not Found",
            "message": error.description or "The requested resource could not be located on this server."
        }), 404
        
    @app.errorhandler(429)
    def too_many_requests(error):
        return jsonify({
            "error": "Too Many Requests",
            "message": error.description or "Too many requests sent in a short period of time."
        }), 429
        
    @app.errorhandler(500)
    def internal_error(error):
        logger.error(f"Internal system error occurred: {error}")
        return jsonify({
            "error": "Internal Server Error",
            "message": "An unexpected error occurred on our servers. Please try again later."
        }), 500
        
    return app
