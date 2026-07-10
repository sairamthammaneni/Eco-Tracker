import requests
import logging
from app.config import Config

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class CarbonService:
    # Scientific local emission factors (kg CO2e per unit)
    # Travel factors are per kilometer
    TRAVEL_FACTORS = {
        "car_petrol": 0.18,   # Petrol Sedan average
        "car_diesel": 0.17,   # Diesel average
        "electric_car": 0.05, # Grid carbon share for EV charging
        "bus": 0.08,          # Public bus per passenger km
        "metro": 0.03,         # Subway per passenger km
        "train": 0.04,        # Commuter rail per passenger km
        "walking": 0.0,
        "cycling": 0.0,
        "flight": 0.25        # Commercial flight per passenger km
    }
    
    # Food factors are per day of adherence (kg CO2e / day)
    FOOD_FACTORS = {
        "meat_heavy": 7.2,    # High beef/lamb consumption
        "omnivore": 5.6,      # Average mixed diet
        "vegetarian": 3.8,    # No meat, includes dairy/eggs
        "vegan": 2.9          # Strict plant-based
    }
    
    # Energy utility factors
    ENERGY_FACTORS = {
        "electricity_kwh": 0.385, # Average grid carbon intensity kg/kWh
        "gas_m3": 2.03,          # Natural gas combustion kg/m3
        "solar_kwh": 0.02,        # Lifecycle offset (solar panels carbon input)
        "water_liter": 0.0003     # Water treatment and supply footprint
    }

    @classmethod
    def calculate_travel(cls, transport_type, distance, passengers=1):
        """Calculates travel emissions. Attempts external API, falls back to local calculations."""
        distance = float(distance)
        passengers = max(1, int(passengers))
        
        # Check if Carbon Interface is active
        if Config.CARBON_INTERFACE_API_KEY:
            try:
                headers = {
                    "Authorization": f"Bearer {Config.CARBON_INTERFACE_API_KEY}",
                    "Content-Type": "application/json"
                }
                
                # Standard endpoint for Carbon Interface estimations
                url = "https://www.carboninterface.com/api/v1/estimates"
                
                # Map inputs to API estimates format
                payload = {}
                if transport_type == "flight":
                    payload = {
                        "type": "flight",
                        "passengers": passengers,
                        "legs": [
                            # Approximate a medium-haul leg based on distance
                            # API requires airport codes; so we fallback for local or mock if not using standard airports.
                            # Since we work with raw distances, custom API estimates might fail.
                            # We can use the vehicle model endpoint if it is a car.
                        ]
                    }
                elif "car" in transport_type:
                    # Use a standard mid-size vehicle estimation if API key is active
                    payload = {
                        "type": "vehicle",
                        "distance_unit": "km",
                        "distance_value": distance,
                        # Standard average car ID in Carbon Interface API
                        "vehicle_model_id": "7268a9b7-17e8-4c8d-a318-0aef00e3d578"
                    }
                
                if payload:
                    response = requests.post(url, json=payload, headers=headers, timeout=10)
                    if response.status_code == 201:
                        data = response.json()
                        # Extract carbon emissions in kg (API returns grams/carbon_g, carbon_lb, carbon_kg, carbon_mt)
                        emissions_kg = data["data"]["attributes"]["carbon_kg"]
                        # Adjust for passengers for vehicles
                        if "car" in transport_type:
                            emissions_kg = emissions_kg / passengers
                        logger.info(f"Carbon Interface API successfully calculated travel emissions: {emissions_kg} kg")
                        return round(emissions_kg, 2)
            except Exception as e:
                logger.warning(f"Carbon Interface API call failed: {e}. Falling back to local calculator.")

        # Fallback local calculation
        factor = cls.TRAVEL_FACTORS.get(transport_type, 0.1)
        # Total emissions divided by passengers (except flight which is calculated per seat)
        if transport_type == "flight":
            emissions = distance * factor * passengers
        else:
            emissions = (distance * factor) / passengers
            
        return round(emissions, 2)

    @classmethod
    def calculate_food(cls, diet, food_waste=False):
        """Calculates food emissions based on diet and waste penalty (10%)."""
        base_emissions = cls.FOOD_FACTORS.get(diet, 5.6)
        if food_waste:
            base_emissions *= 1.10 # Apply 10% penalty
        return round(base_emissions, 2)

    @classmethod
    def calculate_energy(cls, electricity, gas, solar=0.0, water_usage=0.0, renewable_percentage=0.0):
        """Calculates energy emissions with renewable offsets."""
        electricity = float(electricity)
        gas = float(gas)
        solar = float(solar)
        water_usage = float(water_usage)
        renewable_percentage = float(renewable_percentage)
        
        # Calculate electricity emissions and apply renewable percentage offsets
        elec_factor = cls.ENERGY_FACTORS["electricity_kwh"]
        elec_emissions = electricity * elec_factor
        
        # Renewable reduction (if customer gets electricity from green grid or offset credits)
        offset_multiplier = max(0.0, 1.0 - (renewable_percentage / 100.0))
        net_elec_emissions = elec_emissions * offset_multiplier
        
        # Gas emissions
        gas_emissions = gas * cls.ENERGY_FACTORS["gas_m3"]
        
        # Solar offset (solar generation reduces emissions, lifecycle footprint of panel adds slightly)
        # Net saving from solar offsets electricity usage
        solar_savings = solar * (elec_factor - cls.ENERGY_FACTORS["solar_kwh"])
        net_elec_emissions = max(0.0, net_elec_emissions - solar_savings)
        
        # Water emissions
        water_emissions = water_usage * cls.ENERGY_FACTORS["water_liter"]
        
        total_energy = net_elec_emissions + gas_emissions + water_emissions
        return round(total_energy, 2)

    @classmethod
    def calculate_budget(cls, user_profile):
        """Calculates user budget metrics."""
        budget = user_profile.get("targetDailyBudget", 15.0)
        return budget
