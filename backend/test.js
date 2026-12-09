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

import 'dotenv/config';
import { mealsParse } from './services/foodParser.service.js';

const casosDePrueba = [
  [{ role: 'user', content: '150g de avena cruda' }],
  [{ role: 'user', content: '2 huevos medianos y 1 huevo grande' }],
  [{ role: 'user', content: '2 huevos pequeños cocidos y 1 taza de arroz cocido' }],
  [{ role: 'user', content: 'hola, ¿cómo estás?' }],
  [
    { role: 'user', content: 'comí 100g de pollo' },
    { role: 'assistant', content: '¿Era crudo o cocido?' },
    { role: 'user', content: 'cocido, a la plancha' },
  ],
];

for (const [index, messages] of casosDePrueba.entries()) {
  console.log(`\n--- Caso ${index + 1} ---`);
  console.log('Entrada:', messages.map((m) => `${m.role}: ${m.content}`).join(' | '));
  try {
    const resultado = await mealsParse(messages);
    console.log('Salida:', JSON.stringify(resultado, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}