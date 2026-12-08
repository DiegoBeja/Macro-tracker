const API_BASE_URL = "https://api.nal.usda.gov/fdc/v1";
const API_KEY = process.env.USDA_API_KEY 
const ESSENTIAL_NUTRIENTS = [
    "Energy",
    "Protein",
    "Total lipid (fat)",
    "Carbohydrate, by difference",
    "Fiber, total dietary",
];

export async function getFoodNutrition(fcdId, {signal} = {}){
    if(fcdId == undefined || fcdId == null || String(fcdId).trim() === ""){
        throw new Error("Please enter a FcdID");
    }

    const params = new URLSearchParams({
        api_key: API_KEY,
    });

    const url = `${API_BASE_URL}/food/${fcdId}?${params.toString()}`;

    try{ 
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Accept: "application/json",
            },
            signal,
        });

        if(!response.ok){
            throw new Error("USDA API Error");
        }
        const data = await response.json();

        return data;
    } catch(error){
        if(error?.name === "AbortError"){
            return null;
        }
        throw error;
    }
}

export function getEssentialNutrients(food) {
    return food.foodNutrients
        .filter(nutrient =>
            ESSENTIAL_NUTRIENTS.includes(nutrient.nutrient.name)
        )
        .map(nutrient => ({
            name: nutrient.nutrient.name,
            amount: nutrient.amount,
            unit: nutrient.nutrient.unitName,
        }));
}