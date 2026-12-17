const API_BASE_URL = "https://api.nal.usda.gov/fdc/v1";
const API_KEY = process.env.USDA_API_KEY;

function rankFood(foods, state) {
    if (!state || state === "sin_especificar" || !Array.isArray(foods)) {
        return foods;
    }

    const scoreFood = (food) => {
        const description = String(food?.description || "").toLowerCase();
        let score = 0;
        const cookedTerms = /\b(cooked|boiled|steamed|prepared|roasted|grilled|baked|fried)\b/;
        const uncookedTerms = /\b(raw|dry|uncooked)\b/;

        if (state === "cocido" || state === "cocinado") {
            if (cookedTerms.test(description)) {
                score += 15;
            }
            if (uncookedTerms.test(description)) {
                score -= 15;
            }
        }

        if (state === "crudo") {
            if (uncookedTerms.test(description)) {
                score += 15;
            }
            if (cookedTerms.test(description)) {
                score -= 15;
            }
        }
        return score;
    };

    return foods
        .map((food, index) => ({ food, index, score: scoreFood(food) }))
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(({ food }) => food);
}

function normalizeDataTypes(dataType) {
    const values = Array.isArray(dataType) ? dataType : [dataType];
    return [...new Set(values
        .filter((value) => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean))];
}

async function searchFoodType(query, dataType, pageSize, signal) {
    const params = new URLSearchParams({
        api_key: API_KEY,
        query,
        pageSize: String(pageSize),
    });

    if (dataType) {
        params.set("dataType", dataType);
    }

    const url = `${API_BASE_URL}/foods/search?${params.toString()}`;
    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
        },
        signal,
    });

    if (!response.ok) {
        const errorDetails = await response.text();
        throw new Error(
            `Error in USDA API (${response.status}) for data type "${dataType || "default"}": ${errorDetails}`
        );
    }

    return response.json();
}

export async function foodSearch(query, dataType, { pageSize = 10, signal, state } = {}) {
    const trimmedQuery = query?.trim();
    if (!trimmedQuery) {
        return [];
    }

    const dataTypes = normalizeDataTypes(dataType);
    const searchTypes = dataTypes.length > 0 ? dataTypes : [""];

    try {
        const settledResponses = await Promise.allSettled(
            searchTypes.map((type) => searchFoodType(trimmedQuery, type, pageSize, signal))
        );
        const responses = [];
        const failures = [];

        settledResponses.forEach((result, index) => {
            if (result.status === "fulfilled") {
                responses.push(result.value);
                return;
            }

            if (result.reason?.name === "AbortError") {
                return;
            }

            failures.push(result.reason);
            console.warn(
                `USDA food search failed for data type "${searchTypes[index] || "default"}":`,
                result.reason
            );
        });

        if (responses.length === 0) {
            if (failures.length === 0) {
                return null;
            }
            throw new AggregateError(failures, "All USDA food searches failed");
        }

        const foods = responses.flatMap((response) =>
            Array.isArray(response?.foods) ? response.foods : []
        );
        const seenIds = new Set();
        const uniqueFoods = foods.filter((food) => {
            if (food?.fdcId == null) {
                return true;
            }
            if (seenIds.has(food.fdcId)) {
                return false;
            }
            seenIds.add(food.fdcId);
            return true;
        });

        return rankFood(uniqueFoods, state);
    } catch (error) {
        if (error?.name === "AbortError") {
            return null;
        }
        throw error;
    }
}
