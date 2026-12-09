export function foodCalculation(nutritions, userGrams){
    if(userGrams <= 0){
        return null;
    }

    if(!Array.isArray(nutritions)){
        throw new Error("Needs to be an arary");
    }
    const factor = userGrams/100;

    const newMacros = nutritions.map((item) => {
        return {
            ...item, amount: item.amount * factor
        };
    });

    return newMacros;
}

export function sumFoods(meals){
    if(!Array.isArray(meals)){
        throw new Error("Meals needs to be an array");
    }

    const meal = [
        { name: "Energy", amount: 0, unit: "KCAL" },
        { name: "Protein", amount: 0, unit: "G" },
        { name: "Total lipid (fat)", amount: 0, unit: "G" },
        { name: "Carbohydrate, by difference", amount: 0, unit: "G" },
        { name: "Fiber, total dietary", amount: 0, unit: "G" },
    ]

    meals.flat(Infinity).forEach((nurtient) => {
        const target = meal.find((item) => item.name === nurtient?.name);
        if(target){
            target.amount += Number(nurtient?.amount) || 0;
        }
    });

    return meal.map((item) => ({
        ...item,
        amount: Number(item.amount.toFixed(2)),
    }));
}