// import 'dotenv/config';
// import {
//     getFoodNutrition,
//     getEssentialNutrients
// } from "./services/nutrition.service.js";
// import { foodSearch } from './services/foodSearch.service.js';
// import { foodCalculation } from './services/calculation.service.js';

// async function test() {
//     try {
//         const comida = await foodSearch('chicken breast cooked', 'Foundation', { pageSize: 5 });
//         console.log("Proteina: ", comida[2].fdcId);

//         const food = await getFoodNutrition(comida[2].fdcId);

//         console.log("Alimento:", food.description);

//         const nutrients = getEssentialNutrients(food);

//         console.log("Nutrientes esenciales:");
//         console.log(JSON.stringify(nutrients, null, 2));

//         const macros = foodCalculation(nutrients, 200);
//         console.log("Macros por 200 gr: ", macros);

//     } catch (error) {
//         console.error(error);
//     }
// }

// test();

import { sumFoods } from "./services/calculation.service.js"; // ajusta la ruta si está en otro lado

// Supongamos que estos dos arreglos ya salieron de foodCalculation(nutritions, userGrams)
const polloCalculado = [
    { name: "Energy", amount: 168, unit: "KCAL" },
    { name: "Protein", amount: 33.75, unit: "G" },
    { name: "Total lipid (fat)", amount: 2.9, unit: "G" },
    { name: "Carbohydrate, by difference", amount: 0, unit: "G" },
    { name: "Fiber, total dietary", amount: 0, unit: "G" },
];

const arrozCalculado = [
    { name: "Energy", amount: 195, unit: "KCAL" },
    { name: "Protein", amount: 4.05, unit: "G" },
    { name: "Total lipid (fat)", amount: 0.42, unit: "G" },
    { name: "Carbohydrate, by difference", amount: 42.3, unit: "G" },
    { name: "Fiber, total dietary", amount: 0.6, unit: "G" },
];

// 1. Suma de dos alimentos
const totalComida = sumFoods([polloCalculado, arrozCalculado]);
console.log("Total comida:", JSON.stringify(totalComida, null, 2));

// 2. Caso vacío (debe regresar los 5 nutrientes en 0)
const totalVacio = sumFoods([]);
console.log("Lista vacía:", JSON.stringify(totalVacio, null, 2));

// 3. Arreglo con un nutriente desconocido (debe ignorarlo sin tronar)
const conExtra = sumFoods([
    polloCalculado,
    [{ name: "Sodium, Na", amount: 120, unit: "MG" }],
]);
console.log("Con nutriente extra:", JSON.stringify(conExtra, null, 2));