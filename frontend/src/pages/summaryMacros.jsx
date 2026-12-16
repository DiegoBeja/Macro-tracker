import "./summaryMacros.css"
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSummary } from "../services/mealsApi.js";

export default function Summary(){
    const [date, setNewDate] = useState(new Date());
    const targetCalories = 2400;
    const navigate = useNavigate();

    const [summaryData, setSummaryData]= useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const formattedDate = date.toLocaleDateString("en-CA");

    useEffect(() => {
        const controller = new AbortController();

        async function getDailySummary(){
            setError(null);
            setLoading(true);

            try{
                const data = await getSummary(formattedDate, controller.signal);
                setSummaryData(data);
            } catch(err){
                if (err.name === "AbortError") return;
                
                setError(err.message || "Summaru did not load");
            } finally{
                if(!controller.signal.aborted){
                    setLoading(false);
                }
            }
        }
        getDailySummary();
    }, [formattedDate]);

    const dayBefore = () => {
        const newDate = new Date(date);
        newDate.setDate(newDate.getDate() - 1);
        setNewDate(newDate);
    };

    const dayAfter = () => {
        const newDate = new Date(date);
        newDate.setDate(newDate.getDate() + 1);
        setNewDate(newDate);
    };

    const getNutrient = (nutrientsList, name) => {
        if (!Array.isArray(nutrientsList)) return 0;
        const found = nutrientsList.find((n) => n.name === name);
        return found ? Math.round(found.amount) : 0;
    };

    const totalKcal = getNutrient(summaryData?.totals, "Energy");
    const progressPercent = Math.min((totalKcal / targetCalories) * 100, 100);

    return (
        <div className="main">
            <header className="header">
                <div style={{ flex: 1, display: "flex", justifyContent: "flex-start" }}>
                    <button className="buttonDate" onClick={() => navigate("/chat")}>
                        ← chat
                    </button>
                </div>
                <p>Daily summary</p>
                <div style={{ flex: 1 }}></div>
            </header>

            <div className="date">
                <button className="buttonDate" onClick={dayBefore}> ‹ Yesterday</button>
                <p>{formattedDate}</p>
                <button className="buttonDate" onClick={dayAfter}>Tomorrow › </button>
            </div>

            {/* 5. Renderizado condicional según el estado */}
            {loading && <p className="statusMsg">Cargando resumen...</p>}
            
            {error && <p className="statusMsg error">Error: {error}</p>}

            {!loading && !error && summaryData && (
                <>
                    <section className="dayMacro">
                        <h3>Total day</h3>
                        <p className="calories">{totalKcal} kcal</p>
                        <div className="barra">
                            {/* El porcentaje dinámico va en la barra de progreso */}
                            <div className="barra-progreso" style={{ width: `${progressPercent}%` }}></div>
                        </div>
                        <div className="macros">
                            <div>
                                <span>Proteína</span>
                                <strong>{getNutrient(summaryData.totals, "Protein")}g</strong>
                            </div>
                            <div>
                                <span>Carbos</span>
                                <strong>{getNutrient(summaryData.totals, "Carbohydrate, by difference")}g</strong>
                            </div>
                            <div>
                                <span>Grasas</span>
                                <strong>{getNutrient(summaryData.totals, "Total lipid (fat)")}g</strong>
                            </div>
                            <div>
                                <span>Fibra</span>
                                <strong>{getNutrient(summaryData.totals, "Fiber, total dietary")}g</strong>
                            </div>
                        </div>
                    </section>

                    <div className="meals">
                        {/* Renderizamos las 3 comidas dinámicamente */}
                        {[
                            { key: "desayuno", title: "Desayuno" },
                            { key: "comida", title: "Comida" },
                            { key: "cena", title: "Cena" },
                        ].map(({ key, title }) => {
                            const meal = summaryData.meals?.[key];
                            const kcal = getNutrient(meal?.subtotal, "Energy");
                            const p = getNutrient(meal?.subtotal, "Protein");
                            const c = getNutrient(meal?.subtotal, "Carbohydrate, by difference");
                            const g = getNutrient(meal?.subtotal, "Total lipid (fat)");

                            return (
                                <section className="mealCard" key={key}>
                                    <h3>{title}</h3>
                                    <p className="mealMacros">{kcal} kcal · {p}g P · {c}g C · {g}g G</p>
                                    <ul className="mealItems">
                                        {meal?.items?.length > 0 ? (
                                            meal.items.map((item, idx) => (
                                                <li key={item.id || idx}>
                                                    {item.name} ({item.gr}g)
                                                </li>
                                            ))
                                        ) : (
                                            <li>Sin alimentos registrados</li>
                                        )}
                                    </ul>
                                </section>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}