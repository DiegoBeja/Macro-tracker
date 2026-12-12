import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { foodSearch } from "./foodSearch.service.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
    globalThis.fetch = originalFetch;
});

test("searches all requested USDA datasets and ranks cooked matches first", async () => {
    const requestedDataTypes = [];
    const resultsByDataType = {
        Foundation: [{ fdcId: 1, description: "Rice, white, raw" }],
        "SR Legacy": [{ fdcId: 2, description: "Rice, white, cooked" }],
        "Survey (FNDDS)": [{ fdcId: 3, description: "Rice, white, dry" }],
    };

    globalThis.fetch = async (url) => {
        const params = new URL(url).searchParams;
        requestedDataTypes.push(params.get("dataType"));
        assert.equal(params.get("pageSize"), "25");
        return {
            ok: true,
            json: async () => ({ foods: resultsByDataType[params.get("dataType")] }),
        };
    };

    const results = await foodSearch(
        "rice cooked",
        ["Foundation", "SR Legacy", "Survey (FNDDS)"],
        { state: "cocido", pageSize: 25 }
    );

    assert.deepEqual(requestedDataTypes, ["Foundation", "SR Legacy", "Survey (FNDDS)"]);
    assert.equal(results[0].fdcId, 2);
});

test("ranks dry foods as uncooked matches", async () => {
    globalThis.fetch = async () => ({
        ok: true,
        json: async () => ({
            foods: [
                { fdcId: 1, description: "Oats, cooked" },
                { fdcId: 2, description: "Oats, dry" },
            ],
        }),
    });

    const results = await foodSearch("oats raw", "Foundation", { state: "crudo" });

    assert.equal(results[0].fdcId, 2);
});
