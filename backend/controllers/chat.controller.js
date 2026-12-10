import { mealsParse } from "../services/foodParser.service.js";
import { foodSearch } from "../services/foodSearch.service.js";
import { foodCalculation } from "../services/calculation.service.js";
import { getEssentialNutrients, getFoodNutrition } from "../services/nutrition.service.js";
import { cleanMessage } from "../utils/foodNormalizer.js";

export async function sendChat(req, res){
    if(!Array.isArray(req.body.messages) || req.body.messages.length === 0){
        return res.status(400).json({
            error: "wrong request"
        });
    }

    try{
        const foods = await mealsParse(req.body.messages);
        if (foods.length === 0) {
            res.setHeader("Content-Type", "text/plain; charset=utf-8");
            return res.end("Escribe el alimento y la cantidad aproximada (por ejemplo: 150g de avena cruda o 2 huevos cocidos).");
        }

        const processedFoods = [];
        for(const food of foods){
            const normalized = cleanMessage(food);
            const { searchTerm, cacheKey, grams, displayName, state } = normalized;

            let nutrientsPer100g = nutritionCache.get(cacheKey);
            let matchedDescription = normalized.matchedDescription || searchTerm;

            if (!nutrientsPer100g) {
                const search = await foodSearch(searchTerm);

                if (!search || !search.fdcId) {
                    processedFoods.push({
                        name: displayName || food.name,
                        grams,
                        state,
                        notFound: true,
                    });
                    continue;
                }

                const foodData = await getFoodNutrition(search.fdcId);
                nutrientsPer100g = getEssentialNutrients(foodData);
                matchedDescription = foodData?.description || searchTerm;

                nutritionCache.set(cacheKey, nutrientsPer100g);
            }

            const calculatedMacros = foodCalculation(nutrientsPer100g, grams);
            processedFoods.push({
                name: displayName || food.name,
                matchedDescription,
                grams,
                state,
                estimatedGrams: Boolean(food.estimatedGrams),
                assumedState: Boolean(food.assumedState),
                notFound: false,
                macros: calculatedMacros,
            });
        }
    } catch(error){
        res.status(500).json({
            error: "Error"
        })
    }

}