import { pool } from "../config/db.js";

export async function getFoodDate(date){
    const {rows} = await pool.query(
        `select m.id_meal, m.date, m.meal_type, f.name_food, f.kcal, f.protein, f.fats, f.carbs, f.fiber, f.gr, f.state_food 
        from meal_entries m join food f on m.id_food = f.id_food where m.date=$1`, [date]
    );
    return rows;
}

export async function insertFood({name_food, kcal, protein, fats, carbs, fiber, gr, state_food, date, meal_type}){
    const client = await pool.connect();
    try{
        await client.query("begin");
    
        const queryFood = `
        insert into food(name_food, kcal, protein, fats, carbs, fiber, gr, state_food) 
        values ($1, $2, $3, $4, $5, $6, $7, $8)
        returning *;
        `;
    
        const values = [name_food, kcal, protein, fats, carbs, fiber, gr, state_food];
        const {rows: foodRows} = await client.query(queryFood, values);
        const newFood = foodRows[0];
    
        const queryMeal = `
        insert into meal_entries(id_food, date, meal_type)
        values ($1, $2, $3)
        returning *;
        `;
    
        const values_meal = [newFood.id_food, date, meal_type];
        const {rows: mealRows} = await client.query(queryMeal, values_meal);
    
        await client.query("commit");
    
        return {
            food: newFood,
            meal: mealRows[0],
        };
    } catch(error){
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}