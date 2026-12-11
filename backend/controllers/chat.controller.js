import { mealsParse } from "../services/foodParser.service.js";
import { foodSearch } from "../services/foodSearch.service.js";
import { foodCalculation, sumFoods } from "../services/calculation.service.js";
import { getEssentialNutrients, getFoodNutrition } from "../services/nutrition.service.js";
import { cleanMessage } from "../utils/foodNormalizer.js";

const nutritionCache = new Map();

export async function sendChat(req, res) {
  if (!Array.isArray(req.body.messages) || req.body.messages.length === 0) {
    return res.status(400).json({
      error: "wrong request",
    });
  }

  try {
    const foods = await mealsParse(req.body.messages);
    if (foods.length === 0) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.end(
        "Escribe el alimento y la cantidad aproximada (por ejemplo: 150g de avena cruda o 2 huevos cocidos)."
      );
    }

    const processedFoods = [];

    for (const food of foods) {
      const baseEnglish = cleanMessage(food.nombre_ingles || food.nombre || "");
      const grams = Number(food.gramos) || 100;
      const state = food.estado || "sin_especificar";
      const displayName = food.nombre || baseEnglish || "Alimento";
      const cacheKey = `${baseEnglish}|${state}`;

      let nutrientsPer100g = nutritionCache.get(cacheKey);
      let matchedDescription = baseEnglish;

      if (!nutrientsPer100g) {
        if (!baseEnglish) {
          processedFoods.push({
            name: displayName,
            grams,
            state,
            notFound: true,
          });
          continue;
        }

        const stateHint =
          state === "crudo" ? "raw" : state === "cocido" ? "cooked" : "";
        const searchQuery =
          stateHint && !baseEnglish.includes(stateHint)
            ? `${baseEnglish} ${stateHint}`
            : baseEnglish;

        const results = await foodSearch(searchQuery, "Foundation");
        const topMatch = Array.isArray(results) ? results[0] : null;
        const fdcId = topMatch?.fdcId;

        if (!fdcId) {
          processedFoods.push({
            name: displayName,
            grams,
            state,
            notFound: true,
          });
          continue;
        }

        const foodData = await getFoodNutrition(fdcId);
        nutrientsPer100g = getEssentialNutrients(foodData);
        matchedDescription = foodData?.description || topMatch?.description || baseEnglish;

        nutritionCache.set(cacheKey, nutrientsPer100g);
      }

      const calculatedMacros = foodCalculation(nutrientsPer100g, grams);
      processedFoods.push({
        name: displayName,
        matchedDescription,
        grams,
        state,
        estimatedGrams: Boolean(food.gramos_estimados),
        assumedState: state === "sin_especificar",
        notFound: false,
        macros: calculatedMacros,
      });
    }

    const foundFoods = processedFoods.filter(
      (item) => !item.notFound && Array.isArray(item.macros)
    );
    const totalMacros = sumFoods(foundFoods.map((item) => item.macros));
    const markdownResponse = formatNutritionMarkdown(processedFoods, totalMacros);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end(markdownResponse);
  } catch (error) {
    if (!res.headersSent) {
      return res.status(500).json({
        error: "Error",
      });
    }
  }
}

function formatMacroValue(amount, unit = "") {
  const num = Number(amount) || 0;
  const rounded = Number.isInteger(num) ? num : num.toFixed(1);
  return unit ? `${rounded} ${unit.toLowerCase()}` : `${rounded}`;
}

function formatMacrosList(macros = []) {
  return macros
    .map((m) => `  - **${m.name}:** ${formatMacroValue(m.amount, m.unit)}`)
    .join("\n");
}

function formatNutritionMarkdown(processedFoods, totalMacros) {
  const sections = [];

  sections.push("### Desglose por alimento");

  for (const item of processedFoods) {
    const stateLabel = item.state && item.state !== "sin_especificar" ? ` (${item.state})` : "";
    const gramsLabel = item.grams ? `${item.grams}g` : "cantidad sin especificar";

    if (item.notFound) {
      sections.push(`- **${item.name}** — ${gramsLabel}${stateLabel}: *No encontrado en USDA*`);
      continue;
    }

    sections.push(
      `- **${item.name}** — ${gramsLabel}${stateLabel}\n${formatMacrosList(item.macros)}`
    );
  }

  const foundCount = processedFoods.filter((item) => !item.notFound).length;
  if (foundCount > 0 && Array.isArray(totalMacros) && totalMacros.length > 0) {
    sections.push(`\n### Total\n${formatMacrosList(totalMacros).replace(/^ {2}- /gm, "- ")}`);
  }

  const notes = [];
  if (processedFoods.some((item) => item.estimatedGrams)) {
    notes.push("Algunos gramos fueron estimados.");
  }
  if (processedFoods.some((item) => item.assumedState)) {
    notes.push("El estado del alimento (crudo/cocido) se asumió por defecto.");
  }

  if (notes.length > 0) {
    sections.push(`\n> **Notas:** ${notes.join(" ")}`);
  }

  return sections.join("\n");
}