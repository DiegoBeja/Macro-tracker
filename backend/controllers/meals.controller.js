import { insertFood,  getFoodDate} from "../repositories/meals.repository.js";
import { sumFoods } from "../services/calculation.service.js";

export async function getDailySummary(req, res){
    try{
        const {date} = req.query;
        if(!date){
            return res.status(400).json({error: "Date is required"});
        }

        const rawRows = await getFoodDate(date);
        const items = rawRows.map((item) => {
            const kcal = Number(item.kcal) || 0;
            const protein = Number(item.protein) || 0;
            const fats = Number(item.fats) || 0;
            const carbs = Number(item.carbs) || 0;
            const fiber = Number(item.fiber) || 0;

            return {
                ...item,
                name: item.name_food,
                kcal,
                protein,
                fats,
                carbs,
                fiber,
                gr: Number(item.gr) || 0,
                nutrients: [
                    { name: "Energy", amount: kcal, unit: "KCAL" },
                    { name: "Protein", amount: protein, unit: "G" },
                    { name: "Total lipid (fat)", amount: fats, unit: "G" },
                    { name: "Carbohydrate, by difference", amount: carbs, unit: "G" },
                    { name: "Fiber, total dietary", amount: fiber, unit: "G" },
                ],
            };
        });

        const desayuno = items.filter((item) => item.meal_type === "desayuno");
        const comida = items.filter((item) => item.meal_type === "comida");
        const cena = items.filter((item) => item.meal_type === "cena");

        const response = {
            date,
            totals: sumFoods(items.map((item) => item.nutrients)),
            meals: {
                desayuno: {
                    items: desayuno,
                    subtotal: sumFoods(desayuno.map((item) => item.nutrients)),
                },
                comida: {
                    items: comida,
                    subtotal: sumFoods(comida.map((item) => item.nutrients)),
                },
                cena: {
                    items: cena,
                    subtotal: sumFoods(cena.map((item) => item.nutrients)),
                },
            },
        };

        return res.status(200).json(response);
    } catch(error){
        console.log("Error", error);
        return res.status(500).json({ error: "Error interno al obtener el resumen." });
    }
}

export async function saveMealEntry(req, res) {
  try {
    const {
      name_food,
      kcal,
      protein = 0,
      fats = 0,
      carbs = 0,
      fiber = 0,
      gr,
      state_food = "cooked",
      date,
      meal_type,
    } = req.body;

    // Validación básica de campos obligatorios
    if (!name_food || kcal === undefined || !date || !meal_type) {
      return res.status(400).json({
        error: "Faltan datos obligatorios: name_food, kcal, date y meal_type.",
      });
    }

    const saved = await insertFood({
      name_food,
      kcal,
      protein,
      fats,
      carbs,
      fiber,
      gr,
      state_food,
      date,
      meal_type,
    });

    return res.status(201).json(saved);
  } catch (error) {
    console.error("Error guardando comida:", error);
    return res.status(500).json({ error: "Error interno al guardar la comida." });
  }
}