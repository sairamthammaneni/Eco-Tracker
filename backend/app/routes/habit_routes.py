import logging
import uuid
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify, g
from app.middleware.auth import require_auth
from app.services.db_service import DBService
from app.services.carbon_service import CarbonService

logger = logging.getLogger(__name__)
habit_bp = Blueprint("habits", __name__)
db_service = DBService()

def process_streak_and_xp(user_id, date_str, total_emitted, budget):
    """Calculates streaks, updates user XP/Level, and returns achievements/notifications earned."""
    notifications = []
    badges_earned = []
    
    # 1. Process Streak
    streak_record = db_service.get_streak(user_id)
    current_streak = 0
    longest_streak = 0
    last_logged = ""
    
    if streak_record:
        current_streak = streak_record.get("currentStreak", 0)
        longest_streak = streak_record.get("longestStreak", 0)
        last_logged = streak_record.get("lastLoggedDate", "")
        
    today_dt = datetime.strptime(date_str, "%Y-%m-%d")
    
    if last_logged:
        last_dt = datetime.strptime(last_logged, "%Y-%m-%d")
        diff = (today_dt - last_dt).days
        
        if diff == 1:
            # Logged consecutive day
            current_streak += 1
        elif diff > 1:
            # Broken streak
            current_streak = 1
        elif diff == 0:
            # Already logged today, keep streak unchanged
            pass
    else:
        # First log ever
        current_streak = 1
        
    if current_streak > longest_streak:
        longest_streak = current_streak
        
    db_service.update_streak(user_id, current_streak, longest_streak, date_str)
    
    # 2. Process XP
    # Base XP for logging
    xp_gained = 50
    
    # Under-budget bonus
    if total_emitted <= budget:
        xp_gained += 50
        
    # Streak bonus
    if current_streak > 0 and current_streak % 7 == 0:
        xp_gained += 100
        notifications.append({
            "id": f"notif_{uuid.uuid4().hex[:8]}",
            "userId": user_id,
            "title": "Streak Milestone!",
            "message": f"Congratulations! You've maintained a {current_streak}-day carbon logging streak.",
            "type": "streak",
            "read": False,
            "createdAt": datetime.utcnow().isoformat()
        })
        
    # Retrieve user to update XP
    user = db_service.get_user(user_id)
    if user:
        old_xp = user.get("xp", 0)
        old_level = user.get("level", 1)
        
        new_xp = old_xp + xp_gained
        # Level Formula: level up every 500 XP
        new_level = (new_xp // 500) + 1
        
        update_data = {"xp": new_xp, "level": new_level}
        db_service.update_user(user_id, update_data)
        
        if new_level > old_level:
            notifications.append({
                "id": f"notif_{uuid.uuid4().hex[:8]}",
                "userId": user_id,
                "title": "Level Up!",
                "message": f"Awesome job! You reached Level {new_level}.",
                "type": "level",
                "read": False,
                "createdAt": datetime.utcnow().isoformat()
            })
            
    # 3. Check & Award Badges
    badge_data = [
        {
            "badgeId": "first_log",
            "badgeName": "Eco Pioneer",
            "badgeIcon": "🌱",
            "description": "Logged your carbon footprint for the first time.",
            "condition": lambda: True
        },
        {
            "badgeId": "eco_warrior",
            "badgeName": "Carbon Crusader",
            "badgeIcon": "⚔️",
            "description": "Maintained a 7-day carbon logging streak.",
            "condition": lambda: current_streak >= 7
        },
        {
            "badgeId": "zero_waste",
            "badgeName": "Zero Waste Knight",
            "badgeIcon": "🍎",
            "description": "Logged a day without any domestic food waste.",
            "condition": lambda: True # Handled at caller if food_waste is false
        }
    ]
    
    for b in badge_data:
        # Check Zero Waste specific check
        if b["badgeId"] == "zero_waste" and total_emitted > budget:
            # Skip if budget exceeded (just an optional constraint)
            continue
            
        if b["condition"]():
            now_iso = datetime.utcnow().isoformat()
            award_success = db_service.award_achievement({
                "id": f"ach_{user_id}_{b['badgeId']}",
                "userId": user_id,
                "badgeId": b["badgeId"],
                "badgeName": b["badgeName"],
                "badgeIcon": b["badgeIcon"],
                "description": b["description"],
                "unlockedAt": now_iso
            })
            if award_success:
                badges_earned.append(b)
                notifications.append({
                    "id": f"notif_{uuid.uuid4().hex[:8]}",
                    "userId": user_id,
                    "title": "Badge Unlocked!",
                    "message": f"You earned the '{b['badgeName']}' badge: {b['description']}",
                    "type": "achievement",
                    "read": False,
                    "createdAt": now_iso
                })
                
    # Save all notifications
    for n in notifications:
        db_service.add_notification(n)
        
    return xp_gained, current_streak, badges_earned

@habit_bp.route("/habits/add", methods=["POST"])
@require_auth
def add_habit_log():
    """Submit daily habits wizard. Calculates and saves detailed logs, streaks, and XP rewards."""
    data = request.get_json() or {}
    date_str = data.get("date", datetime.utcnow().strftime("%Y-%m-%d"))
    
    # 1. Travel Log
    travel_data = data.get("travel", {})
    t_type = travel_data.get("transportType", "walking")
    t_dist = float(travel_data.get("distance", 0.0))
    t_pass = int(travel_data.get("passengers", 1))
    travel_emissions = CarbonService.calculate_travel(t_type, t_dist, t_pass)
    
    t_log_id = f"travel_{g.user_id}_{date_str}"
    db_service.log_travel({
        "id": t_log_id,
        "userId": g.user_id,
        "date": date_str,
        "transportType": t_type,
        "distance": t_dist,
        "passengers": t_pass,
        "emissions": travel_emissions,
        "createdAt": datetime.utcnow().isoformat()
    })
    
    # 2. Food Log
    food_data = data.get("food", {})
    f_diet = food_data.get("diet", "omnivore")
    f_waste = bool(food_data.get("foodWaste", False))
    food_emissions = CarbonService.calculate_food(f_diet, f_waste)
    
    f_log_id = f"food_{g.user_id}_{date_str}"
    db_service.log_food({
        "id": f_log_id,
        "userId": g.user_id,
        "date": date_str,
        "diet": f_diet,
        "foodWaste": f_waste,
        "emissions": food_emissions,
        "createdAt": datetime.utcnow().isoformat()
    })
    
    # 3. Energy Log
    energy_data = data.get("energy", {})
    e_elec = float(energy_data.get("electricity", 0.0))
    e_gas = float(energy_data.get("gas", 0.0))
    e_solar = float(energy_data.get("solar", 0.0))
    e_water = float(energy_data.get("waterUsage", 0.0))
    e_renew = float(energy_data.get("renewablePercentage", 0.0))
    energy_emissions = CarbonService.calculate_energy(e_elec, e_gas, e_solar, e_water, e_renew)
    
    e_log_id = f"energy_{g.user_id}_{date_str}"
    db_service.log_energy({
        "id": e_log_id,
        "userId": g.user_id,
        "date": date_str,
        "electricity": e_elec,
        "gas": e_gas,
        "solar": e_solar,
        "waterUsage": e_water,
        "renewablePercentage": e_renew,
        "emissions": energy_emissions,
        "createdAt": datetime.utcnow().isoformat()
    })
    
    # 4. Create or Update daily carbon history
    total_emissions = round(travel_emissions + food_emissions + energy_emissions, 2)
    
    # Fetch current user budget
    settings = db_service.get_settings(g.user_id)
    budget = settings.get("dailyBudget", 15.0) if settings else 15.0
    remaining = round(budget - total_emissions, 2)
    
    # Streak & XP tracking
    xp_gained, streak_count, badges = process_streak_and_xp(g.user_id, date_str, total_emissions, budget)
    
    # Check extra Badge condition for Food Waste (Zero Waste Knight)
    if not f_waste and len(badges) == 0:
        # Check if they unlocked zero_waste
        now_iso = datetime.utcnow().isoformat()
        award_success = db_service.award_achievement({
            "id": f"ach_{g.user_id}_zero_waste",
            "userId": g.user_id,
            "badgeId": "zero_waste",
            "badgeName": "Zero Waste Knight",
            "badgeIcon": "🍎",
            "description": "Logged a day without any domestic food waste.",
            "unlockedAt": now_iso
        })
        if award_success:
            badges.append({
                "badgeId": "zero_waste",
                "badgeName": "Zero Waste Knight",
                "badgeIcon": "🍎",
                "description": "Logged a day without any domestic food waste."
            })
            # Add notification
            db_service.add_notification({
                "id": f"notif_{uuid.uuid4().hex[:8]}",
                "userId": g.user_id,
                "title": "Badge Unlocked!",
                "message": "You earned the 'Zero Waste Knight' badge.",
                "type": "achievement",
                "read": False,
                "createdAt": now_iso
            })
            
    # Save daily footprint history
    db_service.upsert_carbon_history({
        "id": f"ch_{g.user_id}_{date_str}",
        "userId": g.user_id,
        "date": date_str,
        "travelEmissions": travel_emissions,
        "foodEmissions": food_emissions,
        "energyEmissions": energy_emissions,
        "totalEmissions": total_emissions,
        "budget": budget,
        "remaining": remaining,
        "streakCount": streak_count,
        "createdAt": datetime.utcnow().isoformat()
    })
    
    return jsonify({
        "message": "Habit and emissions log saved successfully.",
        "totalEmissions": total_emissions,
        "remainingBudget": remaining,
        "streak": streak_count,
        "xpGained": xp_gained,
        "badgesEarned": badges
    }), 201

@habit_bp.route("/habits/history", methods=["GET"])
@require_auth
def get_habit_history():
    """Gets detailed component logs (travel, food, and energy logs) for reviews."""
    if db_service.use_firebase:
        # Load component records from firestore
        travel = [doc.to_dict() for doc in db_service.db.collection("travel_logs").where("userId", "==", g.user_id).get()]
        food = [doc.to_dict() for doc in db_service.db.collection("food_logs").where("userId", "==", g.user_id).get()]
        energy = [doc.to_dict() for doc in db_service.db.collection("energy_logs").where("userId", "==", g.user_id).get()]
    else:
        travel = db_service._execute_sqlite("SELECT * FROM travel_logs WHERE userId = ?", (g.user_id,), fetchall=True)
        food = db_service._execute_sqlite("SELECT * FROM food_logs WHERE userId = ?", (g.user_id,), fetchall=True)
        energy = db_service._execute_sqlite("SELECT * FROM energy_logs WHERE userId = ?", (g.user_id,), fetchall=True)
        
    return jsonify({
        "travel": travel,
        "food": food,
        "energy": energy
    }), 200

@habit_bp.route("/habits/update", methods=["PUT"])
@require_auth
def update_habit_log():
    """Allows updating an existing day's logs."""
    # Re-use add_habit_log since add handles upsert operations transparently.
    return add_habit_log()

@habit_bp.route("/habits/delete", methods=["DELETE"])
@require_auth
def delete_habit_log():
    """Deletes an emissions and habit record for a specific date."""
    date_str = request.args.get("date")
    if not date_str:
        return jsonify({"error": "Bad Request", "message": "Date query parameter is required."}), 400
        
    # Delete from component log tables
    t_id = f"travel_{g.user_id}_{date_str}"
    f_id = f"food_{g.user_id}_{date_str}"
    e_id = f"energy_{g.user_id}_{date_str}"
    ch_id = f"ch_{g.user_id}_{date_str}"
    
    if db_service.use_firebase:
        db_service.db.collection("travel_logs").document(t_id).delete()
        db_service.db.collection("food_logs").document(f_id).delete()
        db_service.db.collection("energy_logs").document(e_id).delete()
        db_service.db.collection("carbon_history").document(ch_id).delete()
    else:
        db_service._execute_sqlite("DELETE FROM travel_logs WHERE id = ?", (t_id,), commit=True)
        db_service._execute_sqlite("DELETE FROM food_logs WHERE id = ?", (f_id,), commit=True)
        db_service._execute_sqlite("DELETE FROM energy_logs WHERE id = ?", (e_id,), commit=True)
        db_service._execute_sqlite("DELETE FROM carbon_history WHERE id = ?", (ch_id,), commit=True)
        
    return jsonify({"message": f"Logs for {date_str} successfully deleted."}), 200
