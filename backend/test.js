import { getFoodDate } from "./repositories/meals.repository.js";
import { pool } from "./config/db.js";

const resultado = await getFoodDate("2026-12-15");
console.log(resultado);

await pool.end();