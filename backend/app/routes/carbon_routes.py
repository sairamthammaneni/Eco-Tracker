import logging
from datetime import datetime
from flask import Blueprint, request, jsonify, g
from app.middleware.auth import require_auth
from app.services.db_service import DBService
from app.services.carbon_service import CarbonService

logger = logging.getLogger(__name__)
carbon_bp = Blueprint("carbon", __name__)
db_service = DBService()

@carbon_bp.route("/carbon/calculate", methods=["POST"])
@require_auth
def calculate_on_the_fly():
    """Performs carbon footprint calculations statelessly based on user input fields."""
    data = request.get_json() or {}
    
    # 1. Travel calculation
    travel_data = data.get("travel", {})
    t_type = travel_data.get("transportType", "walking")
    t_dist = float(travel_data.get("distance", 0.0))
    t_pass = int(travel_data.get("passengers", 1))
    travel_emissions = CarbonService.calculate_travel(t_type, t_dist, t_pass)
    
    # 2. Food calculation
    food_data = data.get("food", {})
    f_diet = food_data.get("diet", "omnivore")
    f_waste = bool(food_data.get("foodWaste", False))
    food_emissions = CarbonService.calculate_food(f_diet, f_waste)
    
    # 3. Energy calculation
    energy_data = data.get("energy", {})
    e_elec = float(energy_data.get("electricity", 0.0))
    e_gas = float(energy_data.get("gas", 0.0))
    e_solar = float(energy_data.get("solar", 0.0))
    e_water = float(energy_data.get("waterUsage", 0.0))
    e_renew = float(energy_data.get("renewablePercentage", 0.0))
    energy_emissions = CarbonService.calculate_energy(e_elec, e_gas, e_solar, e_water, e_renew)
    
    total = round(travel_emissions + food_emissions + energy_emissions, 2)
    
    return jsonify({
        "travelEmissions": travel_emissions,
        "foodEmissions": food_emissions,
        "energyEmissions": energy_emissions,
        "totalEmissions": total
    }), 200

@carbon_bp.route("/carbon/today", methods=["GET"])
@require_auth
def get_today_carbon():
    """Retrieves or initializes today's carbon log values."""
    today_str = datetime.utcnow().strftime("%Y-%m-%d")
    
    log = db_service.get_carbon_day(g.user_id, today_str)
    if not log:
        # Fetch user's budget settings
        settings = db_service.get_settings(g.user_id)
        budget = settings.get("dailyBudget", 15.0) if settings else 15.0
        
        # Return empty template
        log = {
            "id": f"ch_{g.user_id}_{today_str}",
            "userId": g.user_id,
            "date": today_str,
            "travelEmissions": 0.0,
            "foodEmissions": 0.0,
            "energyEmissions": 0.0,
            "totalEmissions": 0.0,
            "budget": budget,
            "remaining": budget,
            "streakCount": 0,
            "createdAt": datetime.utcnow().isoformat()
        }
        
    return jsonify(log), 200

@carbon_bp.route("/carbon/history", methods=["GET"])
@require_auth
def get_history():
    """Gets chronological carbon footprint logs for current user."""
    limit = request.args.get("limit", default=30, type=int)
    history = db_service.get_carbon_history(g.user_id, limit=limit)
    return jsonify(history), 200

@carbon_bp.route("/carbon/stats", methods=["GET"])
@require_auth
def get_stats():
    """Calculates statistics: average, best/worst days, monthly totals, and trees saved."""
    history = db_service.get_carbon_history(g.user_id, limit=30)
    
    if not history:
        return jsonify({
            "average": 0.0,
            "bestDay": {"date": "N/A", "totalEmissions": 0.0},
            "worstDay": {"date": "N/A", "totalEmissions": 0.0},
            "monthlyTotal": 0.0,
            "carbonSaved": 0.0,
            "budgetUsagePercentage": 0.0,
            "treesSaved": 0.0
        }), 200
        
    # Calculate values
    count = len(history)
    total_emissions = sum(h.get("totalEmissions", 0.0) for h in history)
    avg_emissions = round(total_emissions / count, 2)
    
    best_day = min(history, key=lambda x: x.get("totalEmissions", 999.0))
    worst_day = max(history, key=lambda x: x.get("totalEmissions", 0.0))
    
    total_budget = sum(h.get("budget", 15.0) for h in history)
    carbon_saved = max(0.0, round(total_budget - total_emissions, 2))
    
    budget_usage = round((total_emissions / max(1.0, total_budget)) * 100, 1)
    
    # 1 mature tree absorbs ~20kg CO2 per year (~0.054kg/day).
    # We will use: 20kg saved = 1 tree year equivalent.
    trees_saved = round(carbon_saved / 20.0, 2)
    
    return jsonify({
        "average": avg_emissions,
        "bestDay": {
            "date": best_day.get("date"),
            "totalEmissions": best_day.get("totalEmissions")
        },
        "worstDay": {
            "date": worst_day.get("date"),
            "totalEmissions": worst_day.get("totalEmissions")
        },
        "monthlyTotal": round(total_emissions, 2),
        "carbonSaved": carbon_saved,
        "budgetUsagePercentage": budget_usage,
        "treesSaved": trees_saved
    }), 200

@carbon_bp.route("/achievements", methods=["GET"])
@require_auth
def get_achievements():
    """Gets achievements unlocked by the current user."""
    achievements = db_service.get_achievements(g.user_id)
    return jsonify(achievements), 200

