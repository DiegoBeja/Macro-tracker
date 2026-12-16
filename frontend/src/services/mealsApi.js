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

export async function registrerFood(){
    const response = await fetch(`/api/meals`)
}