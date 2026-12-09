const API_BASE_URL = "https://api.nal.usda.gov/fdc/v1";
const API_KEY = process.env.USDA_API_KEY 

//dataType has to be either Foundation or Branded
export async function foodSearch(query, dataType, {pageSize = 10, signal} = {}){
    const trimmedQuery = query?.trim();
    const trimmedDataType = typeof dataType === "string" ? dataType.trim() : "";
    if(!trimmedQuery){
        return [];
    }

    const params = new URLSearchParams({
        api_key: API_KEY,
        query: trimmedQuery,
        pageSize: String(pageSize)
    });

    if(trimmedDataType){
        params.set("dataType", trimmedDataType);
    }

    const url = `${API_BASE_URL}/foods/search?${params.toString()}`;

    try{
        const response =    await fetch(url, {
            method: "GET",
            headers: {
                Accept: "application/json",
            },
            signal,
        });

        if(!response.ok){
            throw new Error(`Error in USDA API (${response.status})`)
        }

        const data = await response.json()
        return data.foods ?? []
    } catch(error){
        if(error?.name === "AbortError"){
            return null;
        }
        throw error;
    }
}
