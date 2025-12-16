-- Migration: Clean up old inconsistently named test users
-- Keeps: employee, stylist, food_manager, beauty_manager (referenced by orders)
-- Deletes the rest that don't follow {prefix}_{role}{n} naming

DELETE FROM users WHERE email IN (
    'food_supervisor',
    'beauty_supervisor',
    'food_manager2',
    'beauty_manager2',
    'waiter1',
    'waiter2',
    'bartender',
    'chef',
    'stylist2',
    'stylist3',
    'nail_tech',
    'massage_therapist',
    'classic_restaurant_admin',
    'classic_restaurant_manager',
    'classic_restaurant_emp1',
    'classic_restaurant_emp2',
    'classic_spa_admin',
    'classic_spa_manager',
    'classic_spa_emp1',
    'classic_spa_emp2'
);

-- Kept users (legacy, referenced by orders):
-- employee, stylist, food_manager, beauty_manager
