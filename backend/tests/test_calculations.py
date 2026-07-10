import pytest
from app.services.carbon_service import CarbonService

def test_travel_calculations():
    """Verify travel calculation outputs under different transport modes and passenger scales."""
    # Test Petrol Car
    # Factor is 0.18 kg CO2/km
    # 100km * 0.18 / 1 passenger = 18.0 kg CO2e
    assert CarbonService.calculate_travel("car_petrol", 100, 1) == 18.0
    
    # 100km * 0.18 / 2 passengers = 9.0 kg CO2e
    assert CarbonService.calculate_travel("car_petrol", 100, 2) == 9.0
    
    # Test flight (calculated per passenger km)
    # 1000km * 0.25 * 2 passengers = 500.0 kg CO2e
    assert CarbonService.calculate_travel("flight", 1000, 2) == 500.0
    
    # Test walking (0 emissions)
    assert CarbonService.calculate_travel("walking", 50, 1) == 0.0

def test_food_calculations():
    """Verify diet footprint calculations and food waste penalty scaling."""
    # Omnivore base = 5.6 kg CO2e/day
    assert CarbonService.calculate_food("omnivore", False) == 5.6
    
    # Vegan base = 2.9 kg CO2e/day, waste penalty adds 10% (3.19 kg CO2e)
    assert CarbonService.calculate_food("vegan", True) == 3.19
    
    # Meat heavy base = 7.2 kg CO2e/day
    assert CarbonService.calculate_food("meat_heavy", False) == 7.2

def test_energy_calculations():
    """Verify utility emissions with gas, water, and renewable electricity offsets."""
    # Electricity: 100 kWh * 0.385 = 38.5 kg CO2e
    assert CarbonService.calculate_energy(100, 0, 0, 0, 0) == 38.5
    
    # Electricity with 50% renewable mix: 100 * 0.385 * 0.50 = 19.25 kg CO2e
    assert CarbonService.calculate_energy(100, 0, 0, 0, 50) == 19.25
    
    # Gas: 10 m3 * 2.03 = 20.3 kg CO2e
    assert CarbonService.calculate_energy(0, 10, 0, 0, 0) == 20.3
