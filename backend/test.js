import 'dotenv/config';
import {
    getFoodNutrition,
    getEssentialNutrients
} from "./services/nutrition.service.js";

async function test() {
    try {
        const food = await getFoodNutrition(2710821);

        console.log("Alimento:", food.description);

        const nutrients = getEssentialNutrients(food);

        console.log("Nutrientes esenciales:");
        console.log(JSON.stringify(nutrients, null, 2));

    } catch (error) {
        console.error(error);
    }
}

test();