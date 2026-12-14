import "./summaryMacros.css"
import { use, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Summary(){
    const [date, setNewDate] = useState(new Date());
    const navigate = useNavigate();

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

    return (
        <div className="main">
            <header className="header">
                <div style={{flex: 1, display: "flex", justifyContent: "flex-start"}}>
                    <button className="buttonDate" onClick={() => navigate("/chat")}>
                        ← chat
                    </button>
                </div>
                <p>Daily summary</p>
                <div style={{flex: 1}}></div>
            </header>

            <div className="date">
                <button className="buttonDate" onClick={dayBefore}> ‹ Yesterday</button>
                <p>{date.toLocaleDateString("es-MX")}</p>
                <button className="buttonDate" onClick={dayAfter}>Tomorrow › </button>
            </div>
            
            <section className="dayMacro">
            <h3>Total day</h3>
            <p className="calories">1560 kcal</p>
            <div className="barra" style={{ width: "65%" }}>
                <div className="barra-progreso"></div>
            </div>
            <div className="macros">
                <div>
                    <span>Proteína</span>
                    <strong>120g</strong>
                </div>
                <div>
                    <span>Carbos</span>
                    <strong>180g</strong>
                </div>
                <div>
                    <span>Grasas</span>
                    <strong>45g</strong>
                </div>
                <div>
                    <span>Fibra</span>
                    <strong>28g</strong>
                </div>
            </div>
            </section>

            <div className="meals">
                <section className="mealCard">
                    <h3>Desayuno</h3>
                    <p className="mealMacros">420 kcal · 28g P · 45g C · 12g G</p>
                    <ul className="mealItems">
                        <li>Avena con plátano (150g)</li>
                        <li>2 Huevos revueltos</li>
                    </ul>
                </section>

                <section className="mealCard">
                    <h3>Comida</h3>
                    <p className="mealMacros">840 kcal · 52g P · 90g C · 24g G</p>
                    <ul className="mealItems">
                        <li>Pechuga de pollo (180g)</li>
                        <li>Arroz blanco cocido (150g)</li>
                        <li>Frijoles (100g)</li>
                    </ul>
                </section>

                <section className="mealCard">
                    <h3>Cena</h3>
                    <p className="mealMacros">680 kcal · 55g P · 75g C · 18g G</p>
                    <ul className="mealItems">
                        <li>Pechuga de pollo (160g)</li>
                        <li>Ensalada mixta (100g)</li>
                    </ul>
                </section>
            </div>

        </div>
    );
}