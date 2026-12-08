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