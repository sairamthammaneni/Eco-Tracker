import io
import csv
import logging
from datetime import datetime
from flask import Blueprint, jsonify, request, g, send_file
from app.middleware.auth import require_admin
from app.services.db_service import DBService

logger = logging.getLogger(__name__)
admin_bp = Blueprint("admin", __name__)
db_service = DBService()

@admin_bp.route("/admin/users", methods=["GET"])
@require_admin
def admin_get_users():
    """Gets list of all registered user profiles on the platform."""
    users = db_service.list_users()
    # Strip password hashes if any existed
    cleaned_users = []
    for u in users:
        u_copy = dict(u)
        u_copy.pop("passwordHash", None)
        cleaned_users.append(u_copy)
    return jsonify(cleaned_users), 200

@admin_bp.route("/admin/stats", methods=["GET"])
@require_admin
def admin_get_stats():
    """Compiles platform-wide usage metrics, carbon outputs, and simulated API usage statistics."""
    users = db_service.list_users()
    total_users = len(users)
    
    # Calculate global carbon stats
    total_logs = 0
    global_emissions = 0.0
    global_saved = 0.0
    
    if db_service.use_firebase:
        # Fetch all carbon history documents
        history_docs = db_service.db.collection("carbon_history").get()
        total_logs = len(history_docs)
        for doc in history_docs:
            data = doc.to_dict()
            global_emissions += data.get("totalEmissions", 0.0)
            budget = data.get("budget", 15.0)
            global_saved += max(0.0, budget - data.get("totalEmissions", 0.0))
    else:
        # SQLite queries
        stats = db_service._execute_sqlite("""
            SELECT 
                COUNT(*) as log_count, 
                SUM(totalEmissions) as sum_emissions,
                SUM(CASE WHEN budget > totalEmissions THEN budget - totalEmissions ELSE 0 END) as sum_saved
            FROM carbon_history
        """, fetchone=True)
        if stats:
            total_logs = stats.get("log_count", 0)
            global_emissions = stats.get("sum_emissions", 0.0) or 0.0
            global_saved = stats.get("sum_saved", 0.0) or 0.0
            
    avg_emissions = round(global_emissions / max(1, total_logs), 2)
    
    # Mock admin analytics for API usage telemetry
    api_telemetry = {
        "groq_requests": total_logs * 2 + 15, # Simulated
        "carbon_interface_requests": total_logs * 3 + 24, # Simulated
        "database_reads": total_logs * 5 + 102,
        "database_writes": total_logs + total_users
    }
    
    return jsonify({
        "platformMetrics": {
            "totalRegisteredUsers": total_users,
            "totalLoggedFootprints": total_logs,
            "globalEmissionsLoggedKg": round(global_emissions, 2),
            "globalCarbonOffsetsSavedKg": round(global_saved, 2),
            "averageDailyEmissionsKg": avg_emissions
        },
        "apiUsage": api_telemetry
    }), 200

@admin_bp.route("/admin/users/<uid>", methods=["DELETE"])
@require_admin
def admin_delete_user(uid):
    """Purges a user and all their records from the platform."""
    # Check if target is the current admin user to prevent self-deletion
    if uid == g.user_id:
        return jsonify({"error": "Conflict", "message": "Self-deletion is forbidden. Contact support."}), 409
        
    user = db_service.get_user(uid)
    if not user:
        return jsonify({"error": "Not Found", "message": "User not found in systems."}), 404
        
    db_service.delete_user(uid)
    return jsonify({"message": f"User {uid} and all linked records purged successfully."}), 200

@admin_bp.route("/admin/reports", methods=["GET"])
@require_admin
def admin_get_global_reports():
    """Generates an administrator CSV report compiling all user emissions summaries."""
    try:
        output = io.StringIO()
        writer = csv.writer(output)
        
        writer.writerow([
            "User UID", "Email", "Name", "XP", "Level", "Role", "Registered Date"
        ])
        
        users = db_service.list_users()
        for u in users:
            writer.writerow([
                u.get("uid"),
                u.get("email"),
                u.get("displayName"),
                u.get("xp", 0),
                u.get("level", 1),
                u.get("role", "user"),
                u.get("createdAt")
            ])
            
        return send_file(
            io.BytesIO(output.getvalue().encode("utf-8")),
            mimetype="text/csv",
            as_attachment=True,
            download_name=f"admin_users_audit_{datetime.utcnow().strftime('%Y%m%d')}.csv"
        )
    except Exception as e:
        logger.error(f"Global report export failed: {e}")
        return jsonify({"error": "Internal Server Error", "message": str(e)}), 500
