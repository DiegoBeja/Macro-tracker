const API_BASE_URL = "https://api.nal.usda.gov/fdc/v1";
const API_KEY = process.env.USDA_API_KEY 
const ESSENTIAL_NUTRIENTS = [
    { label: "Energy", ids: [2048, 2047, 1008], defaultUnit: "KCAL" },
    { label: "Protein", ids: [1003], defaultUnit: "G" },
    { label: "Total lipid (fat)", ids: [1004], defaultUnit: "G" },
    { label: "Carbohydrate, by difference", ids: [1005], defaultUnit: "G" },
    { label: "Fiber, total dietary", ids: [1079], defaultUnit: "G" },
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
    const list = food?.foodNutrients ?? [];

    return ESSENTIAL_NUTRIENTS.map((target) => {
        const found = target.ids
            .map((id) =>
                list.find((n) => (n?.nutrient?.id ?? n?.nutrientId) === id)
            )
            .find(Boolean);

        return {
            name: target.label,
            amount: found ? (found.amount ?? found.value ?? 0) : 0,
            unit: found?.nutrient?.unitName ?? found?.unitName ?? target.defaultUnit,
        };
    });
}