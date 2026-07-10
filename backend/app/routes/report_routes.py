import io
import logging
from datetime import datetime
from flask import Blueprint, send_file, g, jsonify
from app.middleware.auth import require_auth
from app.services.db_service import DBService
from app.services.report_service import ReportService
from app.services.ai_service import AIService

logger = logging.getLogger(__name__)
report_bp = Blueprint("reports", __name__)
db_service = DBService()

def get_report_data_payload():
    """Loads all variables required to compile a detailed report."""
    user_profile = db_service.get_user(g.user_id) or {}
    history = db_service.get_carbon_history(g.user_id, limit=30)
    suggestions = AIService.get_suggestions(history, user_profile)
    achievements = db_service.get_achievements(g.user_id)
    return user_profile, history, suggestions, achievements

@report_bp.route("/reports/pdf", methods=["GET"])
@require_auth
def download_pdf_report():
    """Compiles and generates a downloadable PDF performance summary."""
    try:
        user_profile, history, suggestions, achievements = get_report_data_payload()
        pdf_bytes = ReportService.generate_pdf(user_profile, history, suggestions, achievements)
        
        return send_file(
            io.BytesIO(pdf_bytes),
            mimetype="application/pdf",
            as_attachment=True,
            download_name=f"ecotrack_report_{datetime.utcnow().strftime('%Y%m%d')}.pdf"
        )
    except Exception as e:
        logger.error(f"Error creating PDF: {e}")
        return jsonify({"error": "Internal Server Error", "message": f"Could not generate PDF: {str(e)}"}), 500

@report_bp.route("/reports/csv", methods=["GET"])
@require_auth
def download_csv_report():
    """Compiles and exports user carbon logs in CSV formatting."""
    try:
        history = db_service.get_carbon_history(g.user_id, limit=60)
        csv_string = ReportService.generate_csv(history)
        
        return send_file(
            io.BytesIO(csv_string.encode("utf-8")),
            mimetype="text/csv",
            as_attachment=True,
            download_name=f"ecotrack_footprint_{datetime.utcnow().strftime('%Y%m%d')}.csv"
        )
    except Exception as e:
        logger.error(f"Error creating CSV: {e}")
        return jsonify({"error": "Internal Server Error", "message": f"Could not generate CSV: {str(e)}"}), 500

@report_bp.route("/reports/json", methods=["GET"])
@require_auth
def download_json_report():
    """Exports user history, profile status, and active badges in JSON format."""
    try:
        user_profile, history, suggestions, achievements = get_report_data_payload()
        report_payload = {
            "exportDate": datetime.utcnow().isoformat(),
            "userProfile": user_profile,
            "carbonHistory": history,
            "aiSuggestions": suggestions,
            "unlockedAchievements": achievements
        }
        json_string = ReportService.generate_json(report_payload)
        
        return send_file(
            io.BytesIO(json_string.encode("utf-8")),
            mimetype="application/json",
            as_attachment=True,
            download_name=f"ecotrack_data_{datetime.utcnow().strftime('%Y%m%d')}.json"
        )
    except Exception as e:
        logger.error(f"Error creating JSON: {e}")
        return jsonify({"error": "Internal Server Error", "message": f"Could not generate JSON: {str(e)}"}), 500
