import io
import csv
import json
import logging
from fpdf import FPDF
from datetime import datetime

logger = logging.getLogger(__name__)

class ReportService:
    @classmethod
    def generate_json(cls, data):
        """Converts user carbon and profile data to formatted JSON."""
        return json.dumps(data, indent=2)

    @classmethod
    def generate_csv(cls, history_logs):
        """Generates a downloadable CSV string from carbon history logs."""
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write headers
        writer.writerow([
            "Date", "Travel Emissions (kg CO2e)", "Food Emissions (kg CO2e)", 
            "Energy Emissions (kg CO2e)", "Total Emissions (kg CO2e)", 
            "Carbon Budget (kg CO2e)", "Remaining Budget (kg CO2e)", "Streak Count"
        ])
        
        # Write rows
        for log in sorted(history_logs, key=lambda x: x.get("date", "")):
            writer.writerow([
                log.get("date", ""),
                log.get("travelEmissions", 0.0),
                log.get("foodEmissions", 0.0),
                log.get("energyEmissions", 0.0),
                log.get("totalEmissions", 0.0),
                log.get("budget", 15.0),
                log.get("remaining", 15.0),
                log.get("streakCount", 0)
            ])
            
        return output.getvalue()

    @classmethod
    def generate_pdf(cls, user_profile, history_logs, suggestions, achievements):
        """
        Creates a premium PDF report using fpdf2.
        Contains stats, environmental equivalence calculations, charts (tables), suggestions, and badges.
        """
        # Calculations for environmental impact metrics
        total_budget = sum(log.get("budget", 15.0) for log in history_logs)
        total_emitted = sum(log.get("totalEmissions", 0.0) for log in history_logs)
        total_saved = max(0.0, total_budget - total_emitted)
        
        # Conversions
        # 1 mature tree absorbs ~20kg CO2 per year (~0.054 kg/day). Let's use 20kg cumulative saving = 1 tree.
        equivalent_trees = round(total_saved / 20.0, 2)
        # Average car emits ~0.4 kg CO2 per mile (0.25 kg/km)
        equivalent_miles = round(total_saved / 0.402, 1)
        # Average electricity grid emissions ~0.385 kg CO2 per kWh
        equivalent_kwh = round(total_saved / 0.385, 1)
        
        # Compute averages
        count = len(history_logs)
        avg_emissions = round(total_emitted / max(1, count), 2)
        best_day = min(history_logs, key=lambda x: x.get("totalEmissions", 999.0)) if history_logs else {}
        worst_day = max(history_logs, key=lambda x: x.get("totalEmissions", 0.0)) if history_logs else {}

        # Set up PDF document
        pdf = FPDF(orientation='P', unit='mm', format='A4')
        pdf.set_auto_page_break(auto=True, margin=15)
        pdf.add_page()
        
        # Color Palette Definitions (Apple Elegant / Eco Dark-Green)
        c_primary = (16, 185, 129)   # Emerald Green #10b981
        c_secondary = (30, 41, 59)   # Slate Dark #1e293b
        c_text = (71, 85, 105)       # Slate Gray #475569
        c_bg = (248, 250, 252)       # Light Gray #f8fafc

        # --- Page Header ---
        pdf.set_fill_color(*c_secondary)
        pdf.rect(0, 0, 210, 50, 'F')
        
        pdf.set_text_color(255, 255, 255)
        pdf.set_font("Helvetica", "B", 24)
        pdf.text(15, 20, "EcoTrack")
        
        pdf.set_font("Helvetica", "", 12)
        pdf.text(15, 28, "Personal Carbon AI Footprint Tracker - Performance Report")
        
        pdf.set_font("Helvetica", "I", 10)
        report_date = datetime.now().strftime("%B %d, %Y")
        pdf.text(15, 36, f"Generated: {report_date}")
        
        # User Metadata badge (Right side)
        pdf.set_font("Helvetica", "B", 10)
        pdf.text(140, 20, f"User: {user_profile.get('displayName', 'Eco Warrior')}")
        pdf.set_font("Helvetica", "", 10)
        pdf.text(140, 26, f"Email: {user_profile.get('email', 'N/A')}")
        pdf.text(140, 32, f"Level: {user_profile.get('level', 1)} | XP: {user_profile.get('xp', 0)}")

        # --- Content Start ---
        pdf.set_y(55)
        pdf.set_text_color(*c_secondary)
        
        # Summary Header
        pdf.set_font("Helvetica", "B", 16)
        pdf.cell(0, 10, "Environmental Impact Summary", ln=True)
        pdf.ln(2)
        
        # Grid of Impact Statistics
        pdf.set_fill_color(*c_bg)
        pdf.set_draw_color(226, 232, 240)
        
        # Block 1: Total Carbon Saved
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(60, 8, "Carbon Offset (Saved)", border=1, fill=True, align='C')
        # Block 2: Budget Utilization
        pdf.cell(60, 8, "Avg Daily Emissions", border=1, fill=True, align='C')
        # Block 3: Log Streak
        pdf.cell(60, 8, "Best Logged Day", border=1, fill=True, align='C')
        pdf.ln()
        
        pdf.set_font("Helvetica", "B", 14)
        pdf.set_text_color(*c_primary)
        pdf.cell(60, 12, f"{round(total_saved, 1)} kg CO2e", border=1, align='C')
        pdf.set_text_color(*c_secondary)
        pdf.cell(60, 12, f"{avg_emissions} kg CO2e", border=1, align='C')
        best_val = best_day.get('totalEmissions', 0.0) if best_day else 0.0
        pdf.cell(60, 12, f"{best_val} kg CO2e", border=1, align='C')
        pdf.ln(15)

        # Environmental Equivalents Cards (Beautiful full width layout)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_text_color(*c_secondary)
        pdf.cell(0, 8, "What does your saved carbon represent?", ln=True)
        pdf.ln(2)
        
        # Card backgrounds
        pdf.set_fill_color(*c_bg)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(*c_text)
        
        # Row 1: Trees
        pdf.cell(10, 10, " ", border=0, fill=True) # left spacer
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_text_color(*c_primary)
        pdf.cell(60, 10, f"{equivalent_trees} Trees Saved", fill=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(*c_text)
        pdf.cell(110, 10, "Equivalent to the amount of CO2 absorbed by mature forest trees in a year.", fill=True, ln=True)
        
        # Row 2: Car Miles
        pdf.cell(10, 10, " ", border=0, fill=True)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_text_color(*c_primary)
        pdf.cell(60, 10, f"{equivalent_miles} Car Miles Avoided", fill=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(*c_text)
        pdf.cell(110, 10, "Equivalent to taking gasoline passenger vehicles off the road for these miles.", fill=True, ln=True)
        
        # Row 3: Electricity
        pdf.cell(10, 10, " ", border=0, fill=True)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_text_color(*c_primary)
        pdf.cell(60, 10, f"{equivalent_kwh} kWh Energy Saved", fill=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(*c_text)
        pdf.cell(110, 10, "Equivalent to powering a standard house worth of clean electrical usage.", fill=True, ln=True)
        pdf.ln(10)

        # --- Recent Activities Table ---
        pdf.set_font("Helvetica", "B", 14)
        pdf.set_text_color(*c_secondary)
        pdf.cell(0, 8, "Recent Logged Activity", ln=True)
        pdf.ln(2)
        
        # Table Header
        pdf.set_font("Helvetica", "B", 10)
        pdf.set_fill_color(*c_secondary)
        pdf.set_text_color(255, 255, 255)
        pdf.cell(40, 8, "Date", border=1, fill=True)
        pdf.cell(35, 8, "Travel (kg)", border=1, fill=True, align='R')
        pdf.cell(35, 8, "Food (kg)", border=1, fill=True, align='R')
        pdf.cell(35, 8, "Energy (kg)", border=1, fill=True, align='R')
        pdf.cell(35, 8, "Daily Total (kg)", border=1, fill=True, align='R')
        pdf.ln()
        
        pdf.set_text_color(*c_text)
        pdf.set_font("Helvetica", "", 10)
        
        # Print top 8 items of history
        table_logs = sorted(history_logs, key=lambda x: x.get("date", ""), reverse=True)[:8]
        fill = False
        for log in table_logs:
            pdf.set_fill_color(248, 250, 252) if fill else pdf.set_fill_color(255, 255, 255)
            pdf.cell(40, 8, log.get("date", ""), border=1, fill=True)
            pdf.cell(35, 8, f"{log.get('travelEmissions', 0.0):.2f}", border=1, fill=True, align='R')
            pdf.cell(35, 8, f"{log.get('foodEmissions', 0.0):.2f}", border=1, fill=True, align='R')
            pdf.cell(35, 8, f"{log.get('energyEmissions', 0.0):.2f}", border=1, fill=True, align='R')
            
            # Highlight total red if it exceeds budget, green if it is under
            tot = log.get('totalEmissions', 0.0)
            budg = log.get('budget', 15.0)
            if tot > budg:
                pdf.set_text_color(239, 68, 68) # Red #ef4444
            else:
                pdf.set_text_color(16, 185, 129) # Green
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(35, 8, f"{tot:.2f}", border=1, fill=True, align='R')
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(*c_text)
            pdf.ln()
            fill = not fill
            
        pdf.ln(5)
        
        # Page Break for AI recommendations and badges
        pdf.add_page()
        
        # --- Section 2: AI Suggestions ---
        pdf.set_font("Helvetica", "B", 16)
        pdf.set_text_color(*c_secondary)
        pdf.cell(0, 10, "Personalized AI Sustainability Recommendations", ln=True)
        pdf.ln(2)
        
        for idx, sug in enumerate(suggestions[:3]):
            pdf.set_fill_color(*c_bg)
            # Suggestion Box
            pdf.set_font("Helvetica", "B", 11)
            pdf.set_text_color(*c_secondary)
            pdf.cell(0, 8, f"{idx+1}. {sug.get('title')}", fill=True, ln=True)
            
            pdf.set_font("Helvetica", "I", 9)
            pdf.set_text_color(*c_primary)
            pdf.cell(50, 6, f"Estimated Savings: {sug.get('estimated_savings')}", fill=True)
            pdf.set_text_color(*c_text)
            pdf.cell(40, 6, f"Difficulty: {sug.get('difficulty')}", fill=True)
            pdf.cell(40, 6, f"Cost: {sug.get('cost')}", fill=True)
            pdf.cell(50, 6, f"Impact: {sug.get('impact')}", fill=True, ln=True)
            
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(*c_text)
            
            # Print Description with multi-cell to handle wrapping
            pdf.multi_cell(0, 5, sug.get('description'), fill=True)
            pdf.ln(2)
            
            # Action Steps
            pdf.set_font("Helvetica", "B", 9)
            pdf.cell(0, 5, "Key Steps to implement:", ln=True)
            pdf.set_font("Helvetica", "", 9)
            for step in sug.get("action_steps", []):
                pdf.cell(5, 5, "- ")
                pdf.multi_cell(0, 5, step)
            pdf.ln(4)

        # --- Section 3: Gamification Badges ---
        pdf.ln(2)
        pdf.set_font("Helvetica", "B", 14)
        pdf.set_text_color(*c_secondary)
        pdf.cell(0, 8, "Gamification & Achievement Milestones Unlocked", ln=True)
        pdf.ln(2)
        
        if achievements:
            for badge in achievements:
                pdf.set_fill_color(*c_bg)
                pdf.set_font("Helvetica", "B", 10)
                pdf.set_text_color(*c_primary)
                pdf.cell(40, 7, f"[{badge.get('badgeIcon', '⭐')}] {badge.get('badgeName')}", border=1, fill=True)
                pdf.set_font("Helvetica", "", 9)
                pdf.set_text_color(*c_text)
                pdf.cell(140, 7, f" {badge.get('description')} (Unlocked on {badge.get('unlockedAt', '')[:10]})", border=1, fill=True, ln=True)
        else:
            pdf.set_font("Helvetica", "I", 10)
            pdf.cell(0, 8, "No achievement badges unlocked yet. Keep logging carbon habits daily to unlock badges!", ln=True)

        # --- PDF Footer ---
        # Draw a line above footer
        pdf.set_draw_color(203, 213, 225)
        pdf.line(10, 280, 200, 280)
        pdf.set_y(281)
        pdf.set_font("Helvetica", "I", 8)
        pdf.set_text_color(148, 163, 184)
        pdf.cell(0, 5, "EcoTrack Carbon Report | Powered by Groq AI and Carbon Interface API", align='C')

        # Return PDF string as bytearray
        return bytes(pdf.output())
