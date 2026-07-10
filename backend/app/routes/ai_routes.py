import logging
from flask import Blueprint, jsonify, g
from app.middleware.auth import require_auth
from app.services.db_service import DBService
from app.services.ai_service import AIService

logger = logging.getLogger(__name__)
ai_bp = Blueprint("ai", __name__)
db_service = DBService()

@ai_bp.route("/ai/suggestions", methods=["GET"])
@require_auth
def get_ai_suggestions():
    """Trigger AI engine to generate 3 customized carbon recommendations for the user."""
    # 1. Fetch last 30 logs to analyze user averages
    history = db_service.get_carbon_history(g.user_id, limit=30)
    
    # 2. Fetch user profile
    user_profile = db_service.get_user(g.user_id)
    
    # 3. Request suggestions from AI service
    suggestions = AIService.get_suggestions(history, user_profile)
    
    return jsonify({
        "suggestions": suggestions
    }), 200
