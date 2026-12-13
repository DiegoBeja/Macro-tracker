import "./summaryMacros.css"
import { use, useState } from "react";

export default function symmary(){
    const today = new Date().toISOString().split('T')[0];
    const [date, setDate] = useState(today);

    return (
        <div className="main">
            <header className="header">
                <button>
                    chat
                </button>
                <p>Daily summary</p>
                <div></div>
            </header>

            <div className="date">
                <button>Yesterday</button>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)}></input>
                <button>Tomorrow</button>
            </div>
            
            <section className="dayMacro">
            <h3>Total day</h3>
            <p>kcal</p>
            <div>Barra</div>
            <div className="macros">
                <div>Proteina</div>
                <div>Carbos</div>
                <div>Grasas</div>
                <div>Fibra</div>
            </div>
            </section>

        </div>
    );
}