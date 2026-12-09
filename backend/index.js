import express from 'express';
import cors from 'cors';
import { Ollama } from 'ollama';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 3000;

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const ollama = new Ollama({ host: OLLAMA_HOST });
const model_name = process.env.MODEL_NAME || 'gemma3:12b';

// Cuántas estimaciones independientes se piden por alimento (se usa la mediana).
// Más = más estable pero más lento. 3 es un buen punto de partida.
const SAMPLES = 3;
const KEEP_ALIVE = '30m'; // mantiene el modelo cargado en memoria entre mensajes

app.use(cors());
app.use(express.json());

/* ------------------------------------------------------------------ */
/* Paso 1: el LLM solo EXTRAE (alimento, gramos, estado) en JSON        */
/* ------------------------------------------------------------------ */

const extractionSchema = {
  type: 'object',
  properties: {
    alimentos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nombre: { type: 'string' },
          gramos: { type: 'number' },
          gramos_estimados: { type: 'boolean' },
          estado: { type: 'string', enum: ['crudo', 'cocido', 'sin_especificar'] },
          se_cocina: { type: 'boolean' },
        },
        required: ['nombre', 'gramos', 'gramos_estimados', 'estado', 'se_cocina'],
      },
    },
  },
  required: ['alimentos'],
};

const extractionPrompt = {
  role: 'system',
  content: `Extraes los alimentos del ÚLTIMO mensaje del usuario para una app de conteo de macros. Responde solo con JSON.
- nombre: nombre genérico del alimento en español, en singular, sin palabras de cocción ni cantidades (ej: "pechuga de pollo sin piel", "avena en hojuelas", "arroz blanco", "huevo entero", "aguacate").
- gramos: cantidad en gramos. Si el usuario da gramos, úsalos tal cual. Para líquidos tipo agua, 1 ml = 1 g.
  Si da piezas, tazas o cucharadas, estima los gramos y pon gramos_estimados en true.
  Referencias aproximadas: 1 huevo grande = 50 g; 1 tortilla de maíz = 26 g; 1 plátano mediano = 118 g; 1 rebanada de pan de caja = 28 g; 1 taza de arroz cocido = 160 g; 1 taza de leche = 245 g; 1 cucharada de aceite = 14 g.
- estado: "crudo" o "cocido" SOLO si el usuario lo dice (crudo, cocido, hervido, asado, a la plancha, frito...). Si no lo dice, "sin_especificar".
- se_cocina: true si el alimento normalmente se cocina antes de comerse (carne, pescado, huevo, arroz, pasta, legumbres, avena...). false si se come tal cual (fruta, leche, aceite, pan, yogur, queso...).
- Si el último mensaje no contiene ningún alimento con cantidad (saludo, pregunta, agradecimiento), responde {"alimentos": []}.
- Los mensajes anteriores solo sirven de contexto para correcciones como "no, era cocido".`,
};

async function extractFoods(messages) {
  const response = await ollama.chat({
    model: model_name,
    messages: [extractionPrompt, ...messages.slice(-4)],
    format: extractionSchema,
    stream: false,
    keep_alive: KEEP_ALIVE,
    options: { temperature: 0 },
  });

  try {
    const foods = JSON.parse(response.message.content).alimentos ?? [];
    return foods.filter((f) => f.nombre && Number.isFinite(f.gramos) && f.gramos > 0);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Paso 2: el LLM estima la composición POR 100 g (varias veces)        */
/* ------------------------------------------------------------------ */

// "referencia" va primero a propósito: obliga al modelo a nombrar el alimento
// exacto (y su estado) antes de escribir los números.
const per100Schema = {
  type: 'object',
  properties: {
    referencia: { type: 'string' },
    kcal_100g: { type: 'number' },
    proteina_100g: { type: 'number' },
    carbohidratos_100g: { type: 'number' },
    grasa_100g: { type: 'number' },
  },
  required: ['referencia', 'kcal_100g', 'proteina_100g', 'carbohidratos_100g', 'grasa_100g'],
};

const per100Prompt = `Eres un nutricionista clínico experto en tablas de composición de alimentos. Tu referencia es USDA FoodData Central.
Te pedirán la composición por 100 g de UN alimento en un estado. Responde solo con JSON.
- referencia: escribe primero el nombre específico del alimento y su estado tal como aparecería en la tabla (ej: "Pechuga de pollo sin piel, cruda"). Hazlo antes de dar los números.
- Da valores POR 100 g del alimento tal como se pesa en ese estado. "Cocido" es cocción sin grasa ni sal añadida. Crudo y cocido son entradas distintas: el agua cambia los valores.
- Si el estado es "tal cual", el alimento se consume sin cocinar (fruta, leche, aceite, pan...): ignora crudo/cocido.
- Usa los valores que recuerdes de USDA. No inventes ni redondees a números "bonitos".
- kcal_100g debe ser coherente con los macros (aprox. 4×proteína + 4×carbohidratos + 9×grasa).

Valores de referencia USDA por 100 g (kcal / proteína g / carbohidratos g / grasa g):
- Pechuga de pollo sin piel, cruda: 120 / 22.5 / 0 / 2.6
- Pechuga de pollo sin piel, cocida: 165 / 31.0 / 0 / 3.6
- Arroz blanco de grano largo, crudo: 365 / 7.1 / 80.0 / 0.7
- Arroz blanco de grano largo, cocido: 130 / 2.7 / 28.2 / 0.3
- Pasta seca, cruda: 371 / 13.0 / 74.7 / 1.5
- Pasta, cocida: 158 / 5.8 / 30.9 / 0.9
- Huevo entero, crudo: 143 / 12.6 / 0.7 / 9.5
- Frijoles negros, cocidos: 132 / 8.9 / 23.7 / 0.5
- Aguacate, crudo: 160 / 2.0 / 8.5 / 14.7`;

async function estimateOnce(nombre, estado) {
  const response = await ollama.chat({
    model: model_name,
    messages: [
      { role: 'system', content: per100Prompt },
      { role: 'user', content: `Alimento: ${nombre}\nEstado: ${estado}` },
    ],
    format: per100Schema,
    stream: false,
    keep_alive: KEEP_ALIVE,
    options: { temperature: 0.5 }, // algo de variación para que las muestras sirvan
  });

  try {
    const d = JSON.parse(response.message.content);
    const nums = [d.kcal_100g, d.proteina_100g, d.carbohidratos_100g, d.grasa_100g];
    if (nums.some((v) => !Number.isFinite(v) || v < 0)) return null;
    // Imposibles físicos: 100 g no pueden tener más de 100 g de macros ni más de ~900 kcal
    if (d.proteina_100g + d.carbohidratos_100g + d.grasa_100g > 101 || d.kcal_100g > 910) return null;
    return d;
  } catch {
    return null;
  }
}

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// La misma comida siempre da los mismos números (importante para llevar un registro).
const per100Cache = new Map();

async function getPer100g(nombre, estado) {
  const key = `${nombre.trim().toLowerCase()}|${estado}`;
  if (per100Cache.has(key)) return per100Cache.get(key);

  const samples = (
    await Promise.all(Array.from({ length: SAMPLES }, () => estimateOnce(nombre, estado)))
  ).filter(Boolean);
  if (samples.length === 0) return null;

  const pick = (field) => samples.map((s) => s[field]);
  const result = {
    kcal: median(pick('kcal_100g')),
    proteina: median(pick('proteina_100g')),
    carbohidratos: median(pick('carbohidratos_100g')),
    grasa: median(pick('grasa_100g')),
    variable: false,
    kcalCorregida: false,
  };

  // Incertidumbre: ¿las estimaciones coinciden entre sí?
  const kcals = pick('kcal_100g');
  const spread = (Math.max(...kcals) - Math.min(...kcals)) / (result.kcal || 1);
  result.variable = samples.length > 1 && spread > 0.15;

  // Coherencia: las kcal deben cuadrar con los macros (Atwater, con margen amplio)
  const atwater = result.proteina * 4 + result.carbohidratos * 4 + result.grasa * 9;
  if (Math.abs(result.kcal - atwater) > Math.max(15, atwater * 0.2)) {
    result.kcal = atwater;
    result.kcalCorregida = true;
  }

  // Solo para depurar en los logs del contenedor
  const closest = samples.reduce((a, b) =>
    Math.abs(a.kcal_100g - result.kcal) <= Math.abs(b.kcal_100g - result.kcal) ? a : b
  );
  console.log(
    `[100g] ${nombre} (${estado}) -> "${closest.referencia}" ` +
      `${r1(result.kcal)} kcal | P ${r1(result.proteina)} | C ${r1(result.carbohidratos)} | G ${r1(result.grasa)}` +
      `${result.variable ? ' | VARIABLE' : ''}${result.kcalCorregida ? ' | KCAL CORREGIDA' : ''}`
  );

  per100Cache.set(key, result);
  return result;
}

/* ------------------------------------------------------------------ */
/* Paso 3: el CÓDIGO hace la matemática                                 */
/* ------------------------------------------------------------------ */

async function lookupFood(item) {
  // Regla: si dice "crudo/cocido" se respeta; si no, y el alimento se cocina, se asume crudo.
  const asumido = item.estado === 'sin_especificar' && item.se_cocina;
  const estado = item.estado !== 'sin_especificar' ? item.estado : item.se_cocina ? 'crudo' : 'tal cual';

  const per100 = await getPer100g(item.nombre, estado);
  if (!per100) return { item, noEncontrado: true };

  const factor = item.gramos / 100;
  return {
    item,
    estado,
    asumido,
    per100,
    total: {
      kcal: per100.kcal * factor,
      proteina: per100.proteina * factor,
      carbohidratos: per100.carbohidratos * factor,
      grasa: per100.grasa * factor,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Paso 4: respuesta en español formateada por código (sin tablas:      */
/* react-markdown sin remark-gfm las mostraría como texto plano)        */
/* ------------------------------------------------------------------ */

const r1 = (n) => Math.round(n * 10) / 10;
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function macroLines(t) {
  return [
    `- Calorías: ${r1(t.kcal)} kcal`,
    `- Proteína: ${r1(t.proteina)} g`,
    `- Carbohidratos: ${r1(t.carbohidratos)} g`,
    `- Grasa: ${r1(t.grasa)} g`,
  ].join('\n');
}

function formatResponse(results) {
  const found = results.filter((r) => !r.noEncontrado);
  const totals = { kcal: 0, proteina: 0, carbohidratos: 0, grasa: 0 };
  const notes = [];
  let out = '';

  for (const r of results) {
    if (r.noEncontrado) {
      out += `**${capitalize(r.item.nombre)}**\n\nNo pude estimar este alimento. Intenta describirlo de otra forma.\n\n`;
      continue;
    }

    const estadoTxt = r.estado === 'tal cual' ? '' : ` (${r.estado})`;
    out += `**${r1(r.item.gramos)} g · ${capitalize(r.item.nombre)}**${estadoTxt}\n\n${macroLines(r.total)}\n\n`;

    for (const k of Object.keys(totals)) totals[k] += r.total[k];

    if (r.asumido) notes.push(`No indicaste si "${r.item.nombre}" es crudo o cocido; calculé como crudo.`);
    if (r.item.gramos_estimados) notes.push(`Los gramos de "${r.item.nombre}" son una estimación; pésalo para mayor precisión.`);
    if (r.per100.variable) notes.push(`Las estimaciones de "${r.item.nombre}" variaron entre sí; tómalo como aproximado.`);
  }

  if (found.length > 1) out += `**Total**\n\n${macroLines(totals)}\n\n`;
  if (notes.length) out += notes.map((n) => `_${n}_`).join('\n\n');

  return out.trim();
}

/* ------------------------------------------------------------------ */

// Solo para conversación normal (saludos, preguntas sin alimentos).
// Los números de macros NUNCA salen de aquí.
const chat_system_prompt = {
  role: 'system',
  content: `Eres un asistente de nutrición. Responde siempre en español, breve y directo.
NO calcules ni recuerdes macronutrientes de memoria en esta conversación. Si el usuario quiere los macros de un alimento,
pídele que escriba el alimento y la cantidad en gramos (por ejemplo: "150g de avena cruda").`,
};

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'server running' });
});

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'it needs to be an array of message' });
  }

  try {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const foods = await extractFoods(messages);

    // Caso alimentos: estimación del LLM por 100 g + matemática en código
    if (foods.length > 0) {
      const results = await Promise.all(foods.map(lookupFood));
      res.write(formatResponse(results));
      return res.end();
    }

    // Caso conversación normal: streaming del LLM
    const response = await ollama.chat({
      model: model_name,
      messages: [chat_system_prompt, ...messages],
      stream: true,
      keep_alive: KEEP_ALIVE,
      options: { temperature: 0.3 },
    });

    for await (const chunk of response) {
      res.write(chunk.message.content);
    }

    res.end();
  } catch (error) {
    console.error('Error to comunicate to ollama', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'internal server error' });
    } else {
      res.end();
    }
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`servidor escuchando en http://localhost:${PORT}`);
});