# Contexto completo del proyecto Macro-tracker

Este documento describe el estado real del proyecto observado en el código. Está pensado para que otra IA pueda entender la estructura y comenzar cambios sin asumir funcionalidades que todavía no existen.

## 1. Resumen rápido

**Nombre del proyecto:** Macro-tracker

**Tipo:** aplicación web de chat para estimar calorías y macronutrientes de alimentos.

**Objetivo:** permitir que el usuario escriba uno o varios alimentos en lenguaje natural, por ejemplo:

- `150g de avena cruda`
- `2 huevos cocidos`
- `1 taza de arroz cocido`

El backend coordina dos fuentes externas:

1. **Interpretación del mensaje:** una API de IA (Google Gemini) extrae los alimentos, sus cantidades, estado y estimaciones de gramos desde el contexto reciente del chat.
2. **Información nutricional:** la API de USDA FoodData Central permite buscar cada alimento y obtener sus nutrientes.

El backend calcula programáticamente los nutrientes para la cantidad indicada y devuelve un desglose por alimento y los totales. La IA interpreta el lenguaje natural; los nutrientes se obtienen de USDA y los totales se calculan en JavaScript.

El proyecto todavía no usa una base de datos ni guarda un historial persistente. El chat actual conserva su estado solo en el navegador mientras la página está abierta. A futuro se quiere añadir una pestaña para consultar todas las macros del día y guardar las comidas diarias; esa funcionalidad todavía no está implementada, pero debe tenerse en cuenta al diseñar el frontend y la futura persistencia. No hay autenticación.

## 2. Tecnologías reales usadas

### Frontend actual y siguiente etapa

- **React 19.2.8:** construcción de la interfaz y estado de React.
- **React DOM 19.2.8:** montaje de React en el navegador.
- **Vite 8.3.0:** servidor de desarrollo, compilación y generación de archivos estáticos.
- **@vitejs/plugin-react 6.1.1:** integración de React con Vite.
- **React Markdown 10.1.0:** conversión del texto recibido por el backend en elementos HTML seguros.
- **Lucide React 1.48.0:** iconos de la interfaz.
- **Vite PWA 1.3.0:** generación de configuración de Progressive Web App.
- **Oxlint 1.81.0:** linting.
- **CSS estándar:** diseño adaptable, tema claro/oscuro y soporte para reducción de movimiento.

El frontend que existe actualmente es una pantalla básica de chat. El trabajo siguiente será desarrollar la interfaz nueva; el historial y la vista de macros del día son una fase futura y no deben darse por implementados.

### Backend

- **Node.js:** ejecución JavaScript del servidor.
- **Express 5.2.1:** servidor HTTP y definición de endpoints.
- **CORS 2.8.6:** permite solicitudes cross-origin.
- **dotenv 18.0.10:** carga variables de entorno desde `.env`.
- **@google/genai 3.8.0:** cliente de la API de Google Gemini usado para interpretar mensajes.
- **Módulos ES:** el backend usa `"type": "module"` y sintaxis `import/export`.
- **Node.js 20:** versión base utilizada en los Dockerfiles.

### Inteligencia artificial

- **Google Gemini API:** interpreta los mensajes recientes y devuelve alimentos estructurados mediante un schema JSON.
- El modelo se configura con `GEMINI_PARSER_MODEL` y la credencial con `GEMINI_API_KEY`.
- La IA no busca datos nutricionales, no genera conversación libre en el flujo actual y no calcula los macros finales.

### API de alimentos y nutrición

- **USDA FoodData Central API:** busca alimentos y entrega la información nutricional asociada a cada resultado.
- La credencial se configura con `USDA_API_KEY`.
- El backend extrae energía, proteína, grasa, carbohidratos y fibra de la respuesta de USDA.

### Infraestructura

- **Docker:** empaquetado de frontend y backend.
- **Docker Compose:** coordinación de contenedores.
- **Nginx:** entrega del frontend compilado y proxy reverso de `/api/`.
- **ngrok:** exposición pública del frontend y su puerto Nginx.
- **Alpine Linux:** imagen base de los Dockerfiles.

### Base de datos

**No existe base de datos ni persistencia de comidas.**

No hay MongoDB, PostgreSQL, SQLite, Prisma, Mongoose ni otro sistema de persistencia. La única caché implementada es `nutritionCache`, un `Map` JavaScript almacenado en la memoria del proceso backend; no almacena comidas ni historial.

## 3. Estructura del repositorio

```text
Macro-tracker/
├── .gitignore
├── CONTEXTO_PROYECTO.md
├── docker-compose.yml
├── backend/
│   ├── .env
│   ├── config/
│   │   └── nutritionApi.js
│   ├── controllers/
│   │   └── chat.controller.js
│   ├── Dockerfile
│   ├── index.js
│   ├── package.json
│   ├── package-lock.json
│   ├── routes/
│   │   └── chat.routes.js
│   ├── services/
│   │   ├── calculation.service.js
│   │   ├── foodParser.service.js
│   │   ├── foodSearch.service.js
│   │   └── nutrition.service.js
│   ├── test.js
│   └── utils/
│       └── foodNormalizer.js
└── frontend/
    ├── .gitignore
    ├── .oxlintrc.json
    ├── Dockerfile
    ├── index.html
    ├── nginx.conf
    ├── package.json
    ├── package-lock.json
    ├── README.md
    ├── vite.config.js
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    └── src/
        ├── App.css
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        └── assets/
            ├── hero.png
            ├── react.svg
            └── vite.svg
```

El árbol refleja los archivos y carpetas presentes en el repositorio. Se omiten `node_modules/` y los metadatos internos de Git.

## 4. Archivos importantes

### Backend: `backend/index.js`

Punto de entrada de Express. Carga las variables de entorno, configura CORS y el middleware JSON, monta las rutas de chat y escucha en el puerto configurado.

Responsabilidades:

- Crear y configurar Express.
- Montar `backend/routes/chat.routes.js` bajo `/api`.
- Iniciar el servidor HTTP.

La lógica del endpoint está en `backend/controllers/chat.controller.js`; la interpretación, búsqueda de alimentos, nutrición, cálculo y normalización están separados en servicios y utilidades.

### Backend: `backend/package.json`

Define:

- El nombre y versión del paquete.
- El uso de módulos ES.
- El punto de entrada `index.js`.
- El script `npm start`.
- Las dependencias de Express, CORS, dotenv y Google GenAI.

Aunque `ollama` todavía aparece como dependencia declarada, el flujo actual no lo importa ni depende de un servidor Ollama.

### Backend: `backend/Dockerfile`

Construye una imagen basada en `node:20-alpine`.

Instala dependencias, copia el backend y ejecuta:

```text
node index.js
```

Expone el puerto `3000`.

El Dockerfile ejecuta `COPY . .` y no existe `backend/.dockerignore`. Como `backend/.env` existe localmente, ese archivo puede copiarse dentro de la imagen si se construye así. Hay que excluirlo del contexto Docker y pasar las credenciales mediante variables o secrets; no basta con que `.env` esté ignorado por Git.

### Frontend: `frontend/src/main.jsx`

Punto de entrada de React.

Obtiene el elemento `#root` de `frontend/index.html`, aplica `StrictMode` y monta `App`.

### Frontend: `frontend/src/App.jsx`

Contiene casi toda la aplicación frontend.

Estados principales:

- `messages`: conversación completa en memoria.
- `input`: texto del campo de entrada.
- `isLoading`: indica si ya existe una respuesta en curso.
- `chatEndRef`: referencia usada para desplazar el chat al final.

También contiene:

- El envío del formulario.
- La petición `POST /api/chat`.
- La lectura del cuerpo HTTP mediante `ReadableStream`; el backend no envía fragmentos de tokens.
- La actualización de la respuesta del asistente a medida que el lector recibe fragmentos HTTP; el backend no implementa streaming de tokens.
- El manejo de errores.
- El renderizado del chat.
- El renderizado de Markdown.

### Frontend: `frontend/src/App.css`

Contiene los estilos visibles principales de la aplicación:

- Contenedor máximo.
- Lista de mensajes.
- Burbuja de usuario.
- Burbuja del asistente.
- Estado vacío.
- Compositor.
- Indicadores de carga.
- Tema claro y oscuro.
- Animaciones.
- `safe-area-inset-*` para dispositivos móviles.
- Soporte para `prefers-reduced-motion`.
- Soporte para transparencia reducida.

### Frontend: `frontend/src/index.css`

Contiene estilos globales heredados de la plantilla inicial de Vite.

Incluye variables y estilos que pueden coexistir o entrar en conflicto con `App.css`. Las reglas del diseño real del chat están principalmente en `App.css`.

### Frontend: `frontend/src/main.jsx`

Importa `index.css` y `App.jsx`, y `App.jsx` importa `App.css`.

El orden práctico es:

1. `index.css`.
2. `App.css`.

Por eso las reglas específicas de `App.css` pueden sobrescribir reglas globales anteriores.

### Frontend: `frontend/vite.config.js`

Configura:

- El plugin React.
- La PWA mediante `VitePWA`.
- Nombre, descripción, colores e iconos del manifiesto.

**Advertencia:** la configuración hace referencia a:

- `favicon.ico`
- `apple-touch-icon.png`
- `masked-icon.svg`
- `pwa-192x192.png`
- `pwa-512x512.png`

En el estado observado no aparecen esos archivos dentro de `frontend/public`. Solo existen `favicon.svg` e `icons.svg`. Esto puede causar que el manifiesto o los iconos PWA estén incompletos.

### Frontend: `frontend/index.html`

Contiene el elemento `<div id="root"></div>`.

También contiene una CSP:

```html
<meta http-equiv="Content-Security-Policy"
      content="upgrade-insecure-requests">
```

El `<title>` todavía dice `frontend` y no tiene el título definitivo de la aplicación.

### Frontend: `frontend/nginx.conf`

Configura dos rutas:

#### Ruta `/`

Sirve los archivos generados por Vite desde `/usr/share/nginx/html`.

Usa `try_files` para devolver `index.html` ante rutas que no correspondan a archivos existentes.

#### Ruta `/api/`

Reenvía las peticiones al backend:

```text
http://app-backend:3000/api/
```

Desactiva el buffering para permitir streaming, aunque el endpoint actual responde el texto completo y no genera streaming de tokens.

Configura un timeout de lectura de `3600` segundos.

### Frontend: `frontend/Dockerfile`

Utiliza una compilación de dos etapas:

1. Node 20 compila React con `npm run build`.
2. Nginx sirve el directorio `dist`.

Es una arquitectura adecuada para producción estática.

### `docker-compose.yml`

Define tres servicios activos:

#### `app-backend`

- Construye `./backend`.
- Usa el nombre de contenedor `ia-backend`.
- Publica el puerto `3000`.
- Configura `PORT=3000`.
- El Compose actual no inyecta `GEMINI_API_KEY`, `GEMINI_PARSER_MODEL` ni `USDA_API_KEY`; hay que configurar estas variables para que las integraciones externas funcionen en contenedor.
- Reinicia automáticamente salvo parada explícita.

#### `app-frontend`

- Construye `./frontend`.
- Usa el nombre de contenedor `ia-frontend`.
- Publica el puerto `80`.
- Depende de `app-backend`.
- Reinicia automáticamente.

#### `ngrok`

- Usa `ngrok/ngrok:latest`.
- Usa un token fijo dentro del archivo Compose.
- Publica el frontend mediante un dominio fijo.
- Depende de `app-frontend`.

**Problema real de seguridad:** el authtoken de ngrok está escrito directamente en `docker-compose.yml`. Debe retirarse del repositorio, rotarse y reemplazarse por una variable de entorno o Docker secret. No se debe copiar ni exponer el valor del token.

El Compose todavía conserva configuración de Ollama heredada, pero el código actual no usa Ollama. La ejecución con Docker debe recibir las credenciales de Gemini y USDA de manera segura. Aunque el archivo local `.env` está ignorado por Git, la imagen puede copiarlo por el `COPY . .` del Dockerfile y la ausencia de `.dockerignore`; hay que excluirlo del contexto Docker.

## 5. Variables de entorno

### Backend

#### `PORT`

- Puerto HTTP de Express.
- Predeterminado: `3000`.
- Configurado por Compose como `3000`.

#### `GEMINI_API_KEY`

- Clave necesaria para autenticar las peticiones del parser a Google Gemini.

#### `GEMINI_PARSER_MODEL`

- Identificador del modelo Gemini usado para extraer alimentos.
- No hay un modelo predeterminado en el código; debe configurarse explícitamente.

#### `USDA_API_KEY`

- Clave necesaria para las peticiones a USDA FoodData Central.

#### Compose y ngrok

- Compose declara `PORT=3000`.
- El token de ngrok está actualmente escrito directamente en el YAML; debe trasladarse a una variable de entorno/secret y rotarse.
- Compose todavía declara `OLLAMA_HOST`, que ya no es utilizado por el código.

## 6. Inicialización

### Desarrollo frontend

El frontend se ejecuta normalmente desde `frontend/` con:

```bash
npm install
npm run dev
```

Vite inicia el servidor de desarrollo y expone la aplicación local.

No hay una configuración Vite de proxy definida en `vite.config.js`. En Docker, el proxy lo proporciona Nginx. Para el desarrollo local, el backend y frontend deben configurarse de forma compatible para que las peticiones `/api` lleguen al backend.

### Desarrollo backend

El backend se ejecuta desde `backend/` con:

```bash
npm install
npm start
```

El script `start` ejecuta `node index.js`.

Hay que definir `GEMINI_API_KEY`, `GEMINI_PARSER_MODEL` y `USDA_API_KEY` en el entorno del proceso o en un archivo `.env` local ignorado por Git.

### Ejecución con Docker

Desde la raíz del proyecto:

```bash
docker compose up --build
```

Esto construye y ejecuta:

- Frontend en el puerto `80`.
- Backend en el puerto `3000`.
- ngrok como túnel público.

El frontend puede solicitar `/api/chat` sin especificar el backend explícitamente. Para que el pipeline funcione, deben inyectarse las credenciales de Gemini y USDA al contenedor backend; el Compose actual todavía no lo hace.

### Ejecución manual completa

De forma manual sería necesario:

1. Configurar `GEMINI_API_KEY`, `GEMINI_PARSER_MODEL` y `USDA_API_KEY`.
2. Iniciar el backend.
3. Iniciar el frontend.

No es necesario instalar ni ejecutar Ollama para el flujo actual.

## 7. Flujo del frontend

La interfaz es una sola pantalla tipo chat.

No existe React Router ni navegación entre páginas.

### Estado

`App.jsx` administra el estado local con hooks:

- `useState` para mensajes e entrada.
- `useRef` para ubicación del final del chat.
- `useEffect` para auto-scroll.

El estado no usa Redux, Zustand, Context API ni otra librería de estado global.

### Envío de un mensaje

En `handleSubmit`:

1. Se previene el envío automático del formulario.
2. Se rechazan entradas vacías o mensajes mientras la aplicación carga.
3. Se crea un objeto:

```js
{
  role: 'user',
  content: input
}
```

4. Se crea `updatedMessages` usando los mensajes previos.
5. Se agrega el mensaje de usuario al estado.
6. Se limpia el campo de texto.
7. Se activa `isLoading`.
8. Se agrega temporalmente un mensaje vacío del asistente.
9. Se envía `POST /api/chat`.

Ejemplo real de la petición:

```js
fetch('/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  },
  body: JSON.stringify({
    messages: updatedMessages
  })
})
```

La cabecera `ngrok-skip-browser-warning` intenta evitar la página de advertencia de ngrok.

### Lectura del streaming

El frontend usa:

```js
const reader = response.body.getReader();
const decoder = new TextDecoder();
```

Lee cada fragmento, decodifica el contenido UTF-8 y reemplaza el mensaje vacío temporal por el texto acumulado.

El reemplazo se hace siempre sobre el último elemento:

```js
newMessages[newMessages.length - 1] = {
  role: 'assistant',
  content: assistantResponse
};
```

### Manejo de errores

Si `response.ok` es falso:

- Se lanza `Error('Error en el servidor')`.

Si falla la petición o la lectura:

- Se sustituye la respuesta temporal por:

> `No pude conectar con el servidor. Intenta de nuevo.`

El error completo se imprime en la consola.

No existe reintento automático ni notificaciones persistentes.

### Validación de formularios

No existe un sistema formal de validación.

Solo se valida:

- Que el texto no tenga solamente espacios.
- Que no exista otra petición en curso.
- Que el botón no se active si está vacío o cargando.

El backend valida que `messages` sea un array no vacío.

No valida individualmente el tipo de cada mensaje ni limita su cantidad o tamaño.

## 8. Flujo del backend

### Punto de entrada

[backend/index.js](C:/Users/bombo/OneDrive/Documentos/Macro-tracker/backend/index.js) configura Express y monta el router de chat.

La aplicación:

1. Crea `app`.
2. Define `PORT`.
3. Habilita CORS.
4. Habilita lectura de JSON.
5. Monta las rutas de chat bajo `/api`.
6. Ejecuta `app.listen`.

### Middleware

```js
app.use(cors());
app.use(express.json());
```

`cors()` permite solicitudes desde otros orígenes.

`express.json()` convierte el cuerpo JSON en `req.body`.

No hay un endpoint `GET /health` implementado actualmente.

### Endpoint principal

`POST /api/chat`

Entrada esperada:

```json
{
  "messages": [
    {
      "role": "user",
      "content": "150g de avena cruda"
    }
  ]
}
```

Validación:

```js
if (!Array.isArray(req.body.messages) || req.body.messages.length === 0) {
  return res.status(400).json({
    error: 'wrong request'
  });
}
```

No valida estrictamente el esquema, rol, longitud o contenido de cada mensaje.

## 9. Extracción de alimentos

La función `mealsParse(messages)` en `backend/services/foodParser.service.js` hace una llamada a Google Gemini mediante `@google/genai`.

### Contexto enviado

Se envían:

- Un prompt de sistema especializado en extracción de alimentos.
- Hasta los últimos dos mensajes válidos, con contenido limitado a 400 caracteres por mensaje.

```js
contents: recentMessage
```

Los mensajes se envían como texto con el rol añadido (`user:` o `assistant:`). No se envía el historial completo.

### Schema solicitado

Cada alimento debe contener:

- `nombre`: nombre genérico del alimento en español.
- `nombre_ingles`: nombre corto en inglés para buscarlo en USDA.
- `gramos`: cantidad en gramos.
- `gramos_estimados`: indica si los gramos fueron inferidos.
- `estado`: `crudo`, `cocido` o `sin_especificar`.
- `se_cocina`: indica si normalmente se cocina.

Ejemplo conceptual:

```json
{
  "alimentos": [
    {
      "nombre": "avena en hojuelas",
      "nombre_ingles": "rolled oats",
      "gramos": 150,
      "gramos_estimados": false,
      "estado": "crudo",
      "se_cocina": true
    }
  ]
}
```

La respuesta se solicita como JSON con un schema. Si no puede analizarse o no contiene datos válidos, devuelve un array vacío. Cuando no se detectan alimentos, el controlador responde con una indicación para que el usuario escriba alimento y cantidad; no genera una respuesta conversacional mediante IA.

También filtra alimentos que:

- No tengan nombre.
- No tengan gramos numéricos finitos.
- Tengan gramos menores o iguales a cero.

### Estimación de gramos

El prompt incluye reglas aproximadas:

- 1 huevo grande: 50 g.
- 1 tortilla de maíz: 26 g.
- 1 plátano mediano: 118 g.
- 1 rebanada de pan: 28 g.
- 1 taza de arroz cocido: 160 g.
- 1 taza de leche: 245 g.
- 1 cucharada de aceite: 14 g.

Estas conversiones aproximadas dependen de la interpretación del modelo y pueden variar. El backend marca cuándo los gramos fueron estimados.

El prompt indica que, si el usuario no especifica el estado del alimento, Gemini lo considere cocido. El schema también permite `sin_especificar`; el controlador solo marca el estado como asumido cuando recibe ese valor.

## 10. Búsqueda y lectura nutricional de USDA

La información nutricional no la genera la IA. Para cada alimento, el controlador normaliza el nombre en inglés y llama a `foodSearch()` de `backend/services/foodSearch.service.js`, que usa el endpoint de búsqueda de USDA FoodData Central (`/foods/search`). Se toma el primer resultado y se usa su `fdcId` para obtener el detalle desde `/food/{fdcId}` mediante `getFoodNutrition()` de `backend/services/nutrition.service.js`.

El servicio extrae estos nutrientes de la respuesta de USDA:

- Energía (kcal).
- Proteína (g).
- Grasa total (g).
- Carbohidratos (g).
- Fibra dietética (g).

Si USDA no devuelve un resultado con `fdcId`, ese alimento queda marcado como no encontrado. El estado crudo/cocido se añade como pista a la búsqueda cuando corresponde; la selección final depende del resultado que devuelva la API.

### Caché en memoria

El controlador mantiene un `Map` llamado `nutritionCache`, cuya clave combina el nombre normalizado y el estado. Evita repetir búsquedas para la misma combinación dentro del proceso actual. La caché se pierde al reiniciar el backend y no tiene TTL ni límite de tamaño.

## 11. Cálculo de cantidades

`foodCalculation()` en `backend/services/calculation.service.js` escala los valores nutricionales devueltos por USDA, expresados por 100 g, según los gramos que Gemini extrajo del mensaje:

```js
factor = gramos / 100;
```

Luego:

```text
kcal        = kcalPor100g       * factor
proteína    = proteínaPor100g   * factor
carbohidratos = carbohidratosPor100g * factor
grasa       = grasaPor100g      * factor
```

## 12. Formateo de la respuesta

`formatNutritionMarkdown(processedFoods, totalMacros)` construye una respuesta Markdown en español a partir de los nutrientes de USDA. Presenta cada alimento encontrado, el estado y la cantidad en gramos, además de los totales.

Para cada alimento válido devuelve:

```text
**150 g · Avena en hojuelas** (crudo)

- Energy: valor en kcal
- Protein: valor en g
- Total lipid (fat): valor en g
- Carbohydrate, by difference: valor en g
- Fiber, total dietary: valor en g
```

Usa Markdown simple:

- Negritas.
- Viñetas.
- Cursivas.
- Saltos de línea.

No usa tablas HTML o GFM.

Si hay varios alimentos encontrados:

```text
### Total

- Energy: ...
- Protein: ...
- Total lipid (fat): ...
- Carbohydrate, by difference: ...
- Fiber, total dietary: ...
```

Los nombres de nutrientes se muestran como los entrega el servicio de USDA (actualmente en inglés). También agrega notas cuando los gramos fueron estimados o el estado no se especificó. Un alimento no encontrado se muestra como tal y se excluye de los totales.

`sumFoods()` acumula los nutrientes y redondea los totales a dos decimales; el formateador los presenta como enteros o con una décima.

Los valores se presentan redondeados a enteros o a una décima, según corresponda.

## 13. Mensajes que no contienen alimentos

Si Gemini devuelve `alimentos: []` o no hay alimentos válidos, el backend no mantiene una conversación general ni solicita otra respuesta a la IA. Devuelve texto plano indicando que se escriba el alimento y una cantidad aproximada, con un ejemplo.

## 14. Flujo completo de una petición

### Caso con alimentos

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as React
    participant N as Nginx
    participant E as Express
    participant G as Gemini API
    participant F as USDA FoodData Central

    U->>R: Escribe 150g de avena cruda
    R->>R: Agrega mensaje de usuario
    R->>R: Agrega burbuja temporal vacía
    R->>N: POST /api/chat con JSON
    N->>E: Reenvía petición
    E->>E: Valida que messages sea un array no vacío
    E->>G: mealsParse (últimos dos mensajes)
    G-->>E: JSON con alimentos
    E->>E: Filtra alimentos inválidos

    loop Por cada alimento
        E->>E: Busca en nutritionCache
        alt Valor no almacenado
            E->>F: Busca alimento por nombre
            F-->>E: Resultados de búsqueda con fdcId
            E->>F: Solicita detalle nutricional
            F-->>E: Nutrientes del alimento
            E->>E: Guarda nutrientes en caché
        end
        E->>E: Convierte por 100 g a gramos reales
    end

    E->>E: Suma totales y genera Markdown
    E-->>N: Respuesta text/plain
    N-->>R: Texto de respuesta
    R->>R: Actualiza la burbuja de respuesta
    R-->>U: Muestra resultado
```

### Caso sin alimentos

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as React
    participant N as Nginx
    participant E as Express
    participant G as Gemini API

    U->>R: Escribe un saludo o pregunta
    R->>N: POST /api/chat
    N->>E: Reenvía petición
    E->>G: mealsParse
    G-->>E: {"alimentos":[]}
    E-->>N: Indicación para escribir alimento y cantidad
    N-->>R: Texto de respuesta
    R-->>U: Muestra indicación
```

## 15. Arquitectura de comunicación

```mermaid
flowchart LR
    U[Usuario]
    R[React en navegador]
    N[Nginx]
    E[Express]
    G[Google Gemini API]
    D[USDA FoodData Central API]

    U -->|Escribe| R
    R -->|JSON POST| N
    N -->|Proxy| E
    E -->|@google/genai: extracción JSON| G
    G -->|Alimentos y cantidades| E
    E -->|Búsqueda y detalle nutricional| D
    D -->|Nutrientes| E
    E -->|text/plain| N
    N -->|Respuesta| R
    R -->|Actualiza estado| U
```

### Formato de petición

Frontend → backend:

```json
{
  "messages": [
    {
      "role": "user",
      "content": "Texto"
    }
  ]
}
```

### Formato de respuesta

Backend → frontend:

- `text/plain; charset=utf-8`
- Una respuesta de texto completa; el backend no implementa streaming.
- Contenido Markdown.

No se usa un DTO tipado ni JSON final para el resultado visible.

### Procesos asincrónicos

El proyecto utiliza:

- Promesas de JavaScript.
- `async/await`.
- Llamadas asíncronas a Gemini y USDA.
- El frontend lee el cuerpo HTTP con `ReadableStream`, pero el backend responde el texto generado al terminar el procesamiento, no mediante streaming de tokens.

No existen:

- Colas de tareas.
- Workers.
- WebSockets.
- Server-Sent Events.
- Cronjobs.
- Eventos externos.
- Procesos persistentes aparte de los contenedores y servicios externos de Google/USDA.

## 16. Seguridad actual

### Lo que sí existe

- Validación mínima de `messages`.
- Filtrado básico de los datos estructurados devueltos por Gemini.
- Separación HTTP frontend/backend.
- Uso de claves de API en el backend, no en el navegador.
- CORS habilitado, pero sin reglas específicas.
- Docker para aislar procesos.

### Lo que no existe

- Usuarios.
- Inicio de sesión.
- Contraseñas.
- Cookies.
- JWT.
- Sesiones.
- Roles.
- Autorización.
- Rate limiting.
- Protección CSRF.
- Sanitización avanzada.
- Validación estricta del esquema de mensajes.
- Límites de tamaño de petición.
- Logs estructurados.
- Detección de abuso.
- Cifrado propio de datos.
- Persistencia cifrada.

### Problemas reales

1. **Authtoken expuesto**

   El token de ngrok está dentro de `docker-compose.yml`. Debe rotarse.

2. **Sin autenticación**

   Cualquier persona que acceda al backend puede llamar `/api/chat`.

3. **Sin límite de uso**

   Un usuario puede lanzar muchas consultas simultáneas o costosas a Gemini y USDA.

4. **Sin límites de entrada**

   Se puede enviar una lista muy grande de mensajes o texto muy extenso.

5. **Sin validación estricta**

   Solo se comprueba que `messages` sea un array.

6. **CORS abierto**

   `cors()` permite solicitudes sin una lista cerrada de orígenes.

7. **Caché sin límite**

   La caché nutricional en memoria puede crecer indefinidamente si cambian muchas claves.

8. **Sin manejo profesional de errores**

   Hay `try/catch`, pero no hay middleware centralizado ni respuestas estandarizadas.

9. **La información nutricional depende del resultado de búsqueda**

   Se utiliza el primer resultado devuelto por USDA; no hay una confirmación interactiva para que el usuario elija entre coincidencias.

10. **No hay suite automatizada**

    Existe `backend/test.js` como script manual para probar el parser, pero no hay un runner ni una suite automatizada configurada.

## 17. Puntos de mejora recomendados

Estas son recomendaciones, no funcionalidades existentes.

### Backend

- Mantener la separación actual entre router, controlador, servicios y utilidades.
- Añadir esquema de validación con Zod o otra librería.
- Configurar CORS con una lista de orígenes permitidos.
- Añadir rate limiting.
- Limitar cantidad y longitud de mensajes.
- Añadir middleware global de errores.
- Estandarizar respuestas JSON.
- Implementar caché con límite y TTL.
- Añadir timeout y manejo de reintentos para las APIs externas de Gemini y USDA.
- Separar prompts en archivos o configuraciones.
- Manejar de forma explícita los errores y límites de cuota de las APIs externas.

### Frontend

- Separar componentes del chat.
- Extraer el cliente HTTP a un servicio.
- Añadir estados específicos de error.
- Permitir reintento manual.
- Cancelar o abortar peticiones con `AbortController`.
- Añadir tests de componentes.
- Alinear el estado de carga de la interfaz con la respuesta no transmitida en streaming por el backend.
- Revisar los estilos redundantes en `index.css`.
- Cambiar el título HTML.
- Completar los iconos PWA.

### Infraestructura

- Eliminar el token ngrok del repositorio.
- Usar `.env.example`.
- Añadir `backend/.dockerignore` para excluir `.env` y `node_modules` del contexto de construcción.
- Definir `NGROK_AUTHTOKEN` fuera del YAML.
- Pasar las variables `GEMINI_API_KEY`, `GEMINI_PARSER_MODEL` y `USDA_API_KEY` al backend en Docker de forma segura.
- Añadir healthchecks.
- Añadir un proxy alternativo sin depender de ngrok en producción.
- Añadir HTTPS propio.

### Datos y nutrición

- Conservar la procedencia de la información nutricional de USDA y manejar resultados no encontrados.
- Añadir fuente y fecha de cada dato nutricional.
- Mostrar claramente que los resultados son estimaciones.
- Permitir corrección manual por parte del usuario.
- Diseñar persistencia para comidas y totales diarios cuando se implemente el historial.

### Testing

No existe una suite automatizada configurada; `backend/test.js` es una prueba manual del parser. Una estrategia recomendable sería:

- Unit tests para normalización y extracción de nutrientes.
- Unit tests para cálculo por gramos y suma de alimentos.
- Unit tests para la caché.
- Tests de `/api/chat` con Gemini y USDA simulados.
- Tests frontend de envío y errores.

## 18. Decisiones de arquitectura visibles

### Backend organizado en capas

El backend separa rutas, controlador, servicios y utilidades. El controlador coordina el parser de Gemini, la búsqueda nutricional en USDA y los cálculos.

Ventajas:

- Cada servicio tiene responsabilidades más acotadas.

Desventajas:

- La coordinación del flujo sigue concentrada en el controlador de chat.

### Monocomponente frontend

`App.jsx` contiene estado, formulario y presentación.

Ventajas:

- Simple.
- No introduce gestión global de estado.

Desventajas:

- Difícil separar responsabilidades.
- Difícil reutilizar componentes.

### IA externa para interpretar

Gemini interpreta el mensaje mediante una API externa y devuelve una estructura JSON de alimentos y cantidades.

Ventajas:

- Evita administrar un modelo local y sus requisitos de hardware.
- Devuelve una extracción estructurada que el backend puede procesar.

Desventajas:

- Requiere conexión, una clave y disponibilidad/cuota de Gemini.
- El mensaje relevante se envía al proveedor externo; no debe asumirse procesamiento local.

### Gemini para extracción y USDA para nutrientes

El sistema separa la interpretación del lenguaje natural de la fuente nutricional:

- Gemini devuelve alimentos estructurados con nombres y gramos.
- USDA aporta los nutrientes asociados al alimento encontrado.
- JavaScript escala los valores por cantidad y suma los totales.

### Caché local

La caché mejora las consultas repetidas.

Pero su contenido no se comparte entre:

- Varias instancias backend.
- Reinicios.
- Contenedores distintos.

### Frontend futuro e historial diario (planificado, no implementado)

El frontend que se construya debe contemplar una pestaña o vista separada para consultar todas las comidas registradas en el día y sus macros acumuladas. Todavía no hay decisiones cerradas sobre base de datos, autenticación ni esquema de persistencia, y esta funcionalidad queda fuera de la implementación actual.

Al diseñar esa arquitectura, conviene preservar cada comida como un registro individual con su fecha y los nutrientes calculados, y obtener los totales diarios a partir de esos registros. El contrato backend actual devuelve Markdown como texto; una futura persistencia e interfaz de historial probablemente requerirá una respuesta estructurada que no dependa de analizar ese texto.

## 19. Posibles preguntas técnicas y respuestas basadas en el código

### ¿Qué hace el proyecto?

Permite escribir alimentos y cantidades en lenguaje natural y devuelve una estimación de calorías y macronutrientes.

### ¿Qué papel cumple Gemini?

Gemini interpreta los mensajes recientes y devuelve alimentos, nombres de búsqueda, cantidades en gramos, estado y si la cantidad fue estimada. No suministra los datos nutricionales ni calcula el total final.

### ¿Qué papel cumple USDA FoodData Central?

USDA se consulta para buscar cada alimento y obtener los nutrientes del resultado. El backend usa esos valores para calcular la cantidad real.

### ¿Cómo se hace el cálculo final?

Se obtiene una composición por 100 g y se multiplica por:

```text
gramos / 100
```

Después se suman los resultados de todos los alimentos.

### ¿Es una base de datos nutricional?

No es una base de datos propia. El backend consulta USDA FoodData Central y conserva temporalmente en memoria los nutrientes consultados durante la vida del proceso.

### ¿Guarda el historial?

Todavía no hay historial persistente. El frontend conserva el chat actual solo mientras la página está abierta y el backend no guarda mensajes ni comidas. A futuro se planea una pestaña para ver las macros de todas las comidas del día, con persistencia; todavía no está implementada.

### ¿Tiene autenticación?

No.

### ¿Tiene rutas protegidas?

No.

### ¿Tiene tests?

Existe `backend/test.js`, un script de pruebas manuales para el parser; no hay suite automatizada ni script de test en `package.json`.

### ¿Cómo se despliega?

Docker Compose construye frontend y backend. Nginx sirve React y reenvía `/api/` al backend. ngrok expone el frontend públicamente.

### ¿Cómo se maneja la escalabilidad?

Actualmente no está preparado para escalado horizontal.

Los problemas principales son:

- Caché local por proceso.
- Sin persistencia de comidas.
- Sin cola.
- Sin balanceo.
- Sin límites de carga.

### ¿Qué retos podrían aparecer al modificarlo?

- Añadir persistencia sin romper el API.
- Manejar errores, latencia y cuotas de Gemini/USDA.
- Definir límites de usuarios y costes.
- Completar PWA e iconos.
- Rotar el token ngrok.

## 20. Explicación para una entrevista

### Versión de 1 minuto

> Macro-tracker es una aplicación web de chat para analizar alimentos y consultar sus macros. El frontend usa React y Vite, y envía los mensajes a `POST /api/chat`. El backend está desarrollado con Node.js y Express. Gemini interpreta los mensajes recientes y devuelve alimentos y cantidades estructurados; después, el backend busca cada alimento en USDA FoodData Central, escala los nutrientes según los gramos y suma los totales con JavaScript. Nginx sirve el frontend y actúa como proxy hacia el backend. Docker Compose coordina los contenedores y ngrok expone la aplicación.

### Versión técnica de 3 a 5 minutos

> El sistema tiene un frontend React de una sola pantalla donde los mensajes están almacenados en estado local. Cuando el usuario envía un mensaje, React lo agrega al arreglo de conversación y realiza una solicitud HTTP POST a `/api/chat`. Nginx reenvía esa ruta al backend Express.

> El backend utiliza el SDK de Google GenAI para llamar a Gemini. El parser envía como contexto hasta los últimos dos mensajes válidos, con un máximo de 400 caracteres de contenido por mensaje, y solicita JSON estructurado con nombre en español e inglés, gramos, estado y si la cantidad fue estimada.

> Si se detectan alimentos, el backend busca cada nombre en USDA FoodData Central, toma el primer resultado y solicita su ficha nutricional. Extrae energía, proteína, grasa, carbohidratos y fibra. La selección de la coincidencia depende de los resultados de búsqueda de USDA.

> Los valores por 100 g se escalan usando la cantidad reconocida por Gemini y se suman para crear el desglose y los totales. La caché `nutritionCache` mantiene resultados temporalmente en memoria durante la vida del backend.

> El backend devuelve texto Markdown como `text/plain` al completar el procesamiento; no implementa streaming de tokens. Si no se detectan alimentos, muestra una indicación para que el usuario introduzca un alimento y una cantidad.

> React lee el cuerpo de la respuesta con `ReadableStream`, aunque actualmente el backend no genera una respuesta por fragmentos. Las claves de Gemini y USDA deben permanecer en el backend.

> Docker separa frontend y backend. Nginx sirve React y reenvía `/api/` al backend; ngrok publica el frontend. El Compose actual aún necesita pasar las credenciales de Gemini y USDA al contenedor backend.

> Actualmente no existe base de datos, autenticación ni persistencia de comidas. Se planea añadir una pestaña para consultar el total de macros del día y guardar las comidas diarias, pero esa función todavía no forma parte del alcance implementado.

### Justificación de tecnologías

- **React:** permite representar el estado conversacional y actualizar la interfaz con las respuestas del backend.
- **Vite:** ofrece un flujo rápido de desarrollo y construcción.
- **Express:** proporciona un servidor HTTP pequeño y directo.
- **Google Gemini API:** interpreta el texto del usuario y devuelve una extracción estructurada.
- **USDA FoodData Central API:** proporciona datos nutricionales de los alimentos encontrados.
- **Nginx:** sirve archivos estáticos y separa frontend de backend mediante proxy.
- **Docker:** hace reproducibles las imágenes y coordinaciones.
- **ngrok:** publica temporalmente el sistema sin desplegar infraestructura adicional.

### Retos técnicos principales

- Confiar en lenguaje natural sin perder estructura.
- Separar la IA de los cálculos finales.
- Manejar productos cocidos y crudos.
- Interpretar cantidades y unidades distintas a gramos.
- Manejar resultados no encontrados o coincidencias incorrectas de USDA.
- Manejar latencia, disponibilidad y cuotas de las APIs externas.
- Publicar frontend y backend mediante un único dominio.

## 21. Reglas recomendadas para cambios futuros

Al pedir cambios a otra IA, conviene indicar las siguientes reglas:

1. No inventar tecnologías inexistentes.
2. No declarar una base de datos que no existe.
3. No asumir autenticación.
4. No asumir persistencia ya implementada; el historial diario es una fase futura.
5. No mover responsabilidades sin entender el pipeline nutricional.
6. Mantener `gramos / 100` como cálculo central.
7. Mantener la separación entre extracción y cálculo.
8. Mantener las claves de Gemini y USDA solo en el backend.
9. Revisar el efecto de Docker y Nginx al cambiar rutas.
10. Mantener consistentes el contrato `/api/chat` y el frontend.
11. No subir credenciales al repositorio.
12. Añadir variables al entorno en lugar de escribirlas directamente en Compose.

## 22. Orden sugerido para futuros cambios

Si se agregan cambios grandes, conviene seguir este orden:

1. Asegurar variables de entorno y quitar el token ngrok.
2. Continuar manteniendo las responsabilidades separadas entre rutas, controlador y servicios.
3. Añadir validación estricta de `/api/chat`.
4. Agregar manejo centralizado de errores.
5. Extraer componentes frontend.
6. Agregar tests.
7. Implementar autenticación si el sistema pasará a tener usuarios.
8. Diseñar e implementar el historial persistente de comidas y macros diarios cuando se priorice esa función.
9. Crear una pestaña frontend para consultar las comidas y macros del día consumiendo ese historial.
10. Ajustar Docker Compose para pasar credenciales de Gemini y USDA de forma segura.
