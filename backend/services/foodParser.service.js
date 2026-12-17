import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const model = process.env.GEMINI_PARSER_MODEL;

const foodExtractionSchema = {
  type: Type.OBJECT,
  properties: {
    alimentos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nombre_ingles: {
            type: Type.STRING,
            description: 'Un nombre corto del alimento en ingles útil para buscar en USDA',
          },
          nombre: {
            type: Type.STRING,
            description: 'Nombre genérico del alimento en español (ej. huevo, avena en hojuelas, arroz).',
          },
          gramos: {
            type: Type.NUMBER,
            description: 'Cantidad total estimada o explícita en gramos (> 0).',
          },
          gramos_estimados: {
            type: Type.BOOLEAN,
            description: 'true si los gramos fueron estimados o convertidos desde piezas/tazas/tamaños.',
          },
          estado: {
            type: Type.STRING,
            enum: ['crudo', 'cocido', 'sin_especificar'],
            description: 'Estado del alimento según el texto.',
          },
          se_cocina: {
            type: Type.BOOLEAN,
            description: 'true si normalmente requiere cocción (huevo, arroz, avena, pollo, etc.).',
          },
        },
        required: ['nombre', 'nombre_ingles', 'gramos', 'gramos_estimados', 'estado', 'se_cocina'],
      },
    },
  },
  required: ['alimentos'],
};

const SYSTEM_INSTRUCTIONS = ` 
    Eres un extractor de alimentos para un contador de macros.
    Analiza los mensajes del usuario y devuelve SOLO los alimentos mencionados con su peso en gramos.

    Reglas de conversión orientativas cuando no se indiquen gramos exactos:
    - 1 huevo pequeño: ~40 g | 1 huevo mediano: ~50 g | 1 huevo grande: ~60 g
    - 1 tortilla de maíz: ~26 g
    - 1 plátano mediano: ~118 g
    - 1 rebanada de pan: ~28 g
    - 1 cucharada de aceite: ~14 g

    Reglas de estado:
    - Si dice "crudo" o similar -> "crudo"
    - Si dice "cocido", "cocida", "hervido", "a la plancha", etc. -> "cocido"
    - Si no especifica -> "cocido"

    Si el mensaje no contiene alimentos (por ejemplo un saludo o pregunta general), devuelve {"alimentos": []}.
`;

export async function mealsParse(message = []){
    if(!Array.isArray(message) || message.length === 0){
      return [];
    }
    const recentMessage = message
    .slice(-2)
    .filter((m) => m && typeof m.content === 'string')
    .map((m) => `${m.role || 'user'}: ${m.content.slice(0, 400)}`)
    .join('\n');
    
    if(!recentMessage.trim()){
      return [];
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: recentMessage,
      config: {
        systemInstruction: SYSTEM_INSTRUCTIONS,
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: foodExtractionSchema,
      },
    });

    let parsed;
    try{
      parsed = JSON.parse(response.text);
    } catch{

      return [];
    }

    if (!parsed || !Array.isArray(parsed.alimentos)) {
      return [];
    }

    return parsed.alimentos
    .filter(
      (item) =>
        item &&
        typeof item.nombre === 'string' &&
        item.nombre.trim().length > 0 &&
        typeof item.gramos === 'number' &&
        Number.isFinite(item.gramos) &&
        item.gramos > 0
    )
    .map((item) => ({
      nombre: item.nombre.trim().toLowerCase(),
      nombre_ingles: item.nombre_ingles.trim().toLowerCase(),
      gramos: Number(item.gramos.toFixed(1)),
      gramos_estimados: Boolean(item.gramos_estimados),
      estado: ['crudo', 'cocido', 'cocido'].includes(item.estado)
        ? item.estado
        : 'sin_especificar',
      se_cocina: Boolean(item.se_cocina),
    }));
}