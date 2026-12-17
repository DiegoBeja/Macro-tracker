export async function getSummary(date, signal) {
    const response = await fetch(`/api/summary?date=${encodeURIComponent(date)}`, {
        method: 'GET',
        signal,
        headers: {
            'ngrok-skip-browser-warning': 'true',
        },
    });

    if(!response.ok){
        throw new Error(`Server Error (${response.status})`);
    }

    return response.json();
}

export async function registrerFood(mealData, signal){
    const response = await fetch(`/api/meals`, {
        method: 'POST',
        signal,
        headers:{
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify(mealData),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error del servidor (${response.status})`);
    }

    return response.json();
}