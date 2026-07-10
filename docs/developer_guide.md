# EcoTrack Developer & Customization Guide

This document is designed for developers who wish to modify, extend, or maintain the EcoTrack application.

---

## 1. Modifying Carbon Emission Factors

If you need to update standard calculations (e.g., when local grids become cleaner or transit parameters change), you can modify the emission factors directly in the backend code:

- **File Path:** [`backend/app/services/carbon_service.py`](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/backend/app/services/carbon_service.py)
- **Data Dictionary:**
  - `TRAVEL_FACTORS`: Carbon emitted in kg CO2e per passenger-kilometer.
  - `FOOD_FACTORS`: Carbon emitted in kg CO2e per day of adherence.
  - `ENERGY_FACTORS`: Carbon emitted per unit of utility consumed (electricity in kWh, gas in m³, solar generation offset, and water in Liters).

Example:
```python
# To change electric car factor to represent a cleaner grid mix:
TRAVEL_FACTORS = {
    ...
    "electric_car": 0.035, # Decreased from 0.05
    ...
}
```

---

## 2. Extending database schemas (SQLite & Firestore)

To append new columns or fields to user statistics or daily logs:

1. **Firestore (Production):** Update the frontend submission models inside the multi-step logger and the database parsing logic in `habit_routes.py`.
2. **SQLite (Sandbox Fallback):**
   - **File Path:** [`backend/app/services/db_service.py`](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/backend/app/services/db_service.py)
   - Locate the `_init_sqlite()` method.
   - Append the new columns inside the table creation statements:
     ```python
     cursor.execute("""
         CREATE TABLE IF NOT EXISTS users (
             ...
             new_column TEXT DEFAULT ''
         )
     """)
     ```

---

## 3. Customizing AI Prompting Styles

To change how the Groq AI llama model generates suggestions or format output constraints:

- **File Path:** [`backend/app/services/ai_service.py`](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/backend/app/services/ai_service.py)
- **Prompt String:** Modify `system_prompt` inside `get_suggestions()`.
- **Note:** Ensure any changes to the prompt enforce raw JSON array syntax with the keys `title`, `description`, `estimated_savings`, `difficulty`, `cost`, `impact`, and `action_steps`, as the frontend parser maps explicitly to this structure.

---

## 4. Setting Up New Gamification Badges

To award new badges to users when specific milestones are reached:

1. **Define the Badge Model:**
   - **Frontend File Path:** [`frontend/src/pages/Leaderboard.tsx`](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/frontend/src/pages/Leaderboard.tsx)
   - Append the new badge definition inside the `allBadges` array.
2. **Implement Backend Verification:**
   - **Backend File Path:** [`backend/app/routes/habit_routes.py`](file:///c:/Users/saira/OneDrive/Desktop/EcoTrack/backend/app/routes/habit_routes.py)
   - Locate the `badge_data` array inside `process_streak_and_xp()`.
   - Append the new badge rules and verification constraints.
