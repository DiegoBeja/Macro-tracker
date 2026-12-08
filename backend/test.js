import 'dotenv/config';
import {
    getFoodNutrition,
    getEssentialNutrients
} from "./services/nutrition.service.js";
import { foodSearch } from './services/foodSearch.service.js';
import { foodCalculation } from './services/calculation.service.js';

async function test() {
    try {
        const comida = await foodSearch('chicken breast cooked', 'Foundation', { pageSize: 5 });
        console.log("Proteina: ", comida[2].fdcId);

        const food = await getFoodNutrition(comida[2].fdcId);

        console.log("Alimento:", food.description);

        const nutrients = getEssentialNutrients(food);

        console.log("Nutrientes esenciales:");
        console.log(JSON.stringify(nutrients, null, 2));

        const macros = foodCalculation(nutrients, 200);
        console.log("Macros por 200 gr: ", macros);

    } catch (error) {
        console.error(error);
    }
}

test();

// import { foodCalculation } from "./services/calculation.service.js"; // ajusta la ruta si está en otro archivo

// const mockNutritions = [
//     { name: "Energy", amount: 200, unit: "KCAL" },
//     { name: "Protein", amount: 20, unit: "G" },
//     { name: "Total lipid (fat)", amount: 5, unit: "G" },
//     { name: "Carbohydrate, by difference", amount: 10, unit: "G" },
//     { name: "Fiber, total dietary", amount: 2, unit: "G" },
// ];

// // 1. Prueba con 150 g (factor 1.5 -> Protein debe ser 30, Energy 300)
// const resultado150 = foodCalculation(mockNutritions, 150);
// console.log("150 g:", JSON.stringify(resultado150, null, 2));

// // 2. Prueba con 50 g (factor 0.5 -> Protein debe ser 10, Energy 100)
// const resultado50 = foodCalculation(mockNutritions, 50);
// console.log("50 g:", JSON.stringify(resultado50, null, 2));

// // 3. Comprueba que mockNutritions NO haya sido mutado (Protein sigue en 20)
// console.log("Original intacto:", mockNutritions[1].amount);

// // 4. Casos límite: 0 g y gramaje negativo
// console.log("0 g:", foodCalculation(mockNutritions, 0));
// console.log("-20 g:", foodCalculation(mockNutritions, -20));