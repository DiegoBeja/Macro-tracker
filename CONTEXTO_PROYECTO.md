# Contexto completo del proyecto Macro-tracker

Este documento describe el estado real del proyecto observado en el código. Está pensado para que otra IA pueda entender la estructura y comenzar cambios sin asumir funcionalidades que todavía no existen.

## 1. Resumen rápido

**Nombre del proyecto:** Macro-tracker

**Tipo:** aplicación web de chat para estimar calorías y macronutrientes de alimentos.

**Objetivo:** permitir que el usuario escriba uno o varios alimentos en lenguaje natural, por ejemplo:

- `150g de avena cruda`
- `2 huevos cocidos`
- `1 taza de arroz cocido`

El sistema combina dos usos de un modelo de lenguaje local mediante Ollama:

1. **Extracción estructurada:** identifica los alimentos, cantidades, estado y estimaciones de gramos.
2. **Estimación nutricional:** intenta obtener los valores por 100 gramos de cada alimento.

Después, el backend realiza los cálculos de manera programática y devuelve calorías, proteína, carbohidratos y grasa.

El proyecto no usa una base de datos, no guarda un historial persistente y no tiene autenticación.

## 2. Tecnologías reales usadas

### Frontend

- **React 19.2.8:** construcción de la interfaz y estado de React.
- **React DOM 19.2.8:** montaje de React en el navegador.
- **Vite 8.3.0:** servidor de desarrollo, compilación y generación de archivos estáticos.
- **@vitejs/plugin-react 6.1.1:** integración de React con Vite.
- **React Markdown 10.1.0:** conversión del texto recibido por el backend en elementos HTML seguros.
- **Lucide React 1.48.0:** iconos de la interfaz.
- **Vite PWA 1.3.0:** generación de configuración de Progressive Web App.
- **Oxlint 1.81.0:** linting.
- **CSS estándar:** diseño adaptable, tema claro/oscuro y soporte para reducción de movimiento.

### Backend

- **Node.js:** ejecución JavaScript del servidor.
- **Express 5.2.1:** servidor HTTP y definición de endpoints.
- **CORS 2.8.6:** permite solicitudes cross-origin.
- **Ollama SDK 0.6.3:** comunicación con el servicio Ollama.
- **Módulos ES:** el backend usa `"type": "module"` y sintaxis `import/export`.
- **Node.js 20:** versión base utilizada en los Dockerfiles.

### Inteligencia artificial

- **Ollama:** servidor local que ejecuta modelos de lenguaje.
- **gemma3:12b:** modelo predeterminado de Ollama.
- **Structured output:** los prompts de extracción y estimación solicitan respuestas JSON ajustadas a schemas.

El modelo también se usa para conversación normal, pero no se usa para calcular los macros finales.

### Infraestructura

- **Docker:** empaquetado de frontend y backend.
- **Docker Compose:** coordinación de contenedores.
- **Nginx:** entrega del frontend compilado y proxy reverso de `/api/`.
- **ngrok:** exposición pública del frontend y su puerto Nginx.
- **Alpine Linux:** imagen base de los Dockerfiles.

### Base de datos

**No existe base de datos.**

No hay MongoDB, PostgreSQL, SQLite, Prisma, Mongoose ni otro sistema de persistencia. La única caché implementada es `per100Cache`, un `Map` JavaScript almacenado en la memoria del proceso backend.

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

Es el único archivo fuente del backend y contiene prácticamente toda la lógica.

Responsabilidades:

- Crear y configurar Express.
- Leer variables de entorno.
- Crear el cliente Ollama.
- Registrar las rutas HTTP.
- Extraer alimentos mediante IA.
- Estimar composición nutricional.
- Validar resultados.
- Calcular totales.
- Formatear respuestas.
- Mantener una caché en memoria.
- Manejar el streaming de texto.

No existen controladores, servicios, rutas o modelos separados.

### Backend: `backend/package.json`

Define:

- El nombre y versión del paquete.
- El uso de módulos ES.
- El punto de entrada `index.js`.
- El script `npm start`.
- Las dependencias reales de Express, CORS y Ollama.

### Backend: `backend/Dockerfile`

Construye una imagen basada en `node:20-alpine`.

Instala dependencias, copia el backend y ejecuta:

```text
node index.js
```

Expone el puerto `3000`.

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
- La lectura de la respuesta HTTP por streaming.
- La actualización progresiva de la respuesta del asistente.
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

Desactiva el buffering para permitir streaming.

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
- Configura `OLLAMA_HOST=http://host.docker.internal:11434`.
- Mapea `host.docker.internal` al host del sistema.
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

**Problema real de seguridad:** el authtoken de ngrok está escrito directamente en `docker-compose.yml`. Debe retirarse del repositorio, rotarse y reemplazarse por una variable de entorno o Docker secret.

Ollama no está declarado como servicio de Compose. Se espera que Ollama esté instalado y ejecutándose directamente en el host.

## 5. Variables de entorno

### Backend

#### `PORT`

- Puerto HTTP de Express.
- Predeterminado: `3000`.
- Configurado por Compose como `3000`.

#### `OLLAMA_HOST`

- Dirección del servicio Ollama.
- Predeterminado: `http://127.0.0.1:11434`.
- Dentro de Docker Compose: `http://host.docker.internal:11434`.

#### `MODEL_NAME`

- Modelo usado por todas las llamadas a Ollama.
- Predeterminado: `gemma3:12b`.
- No está definido actualmente en `docker-compose.yml`.

### Compose

#### `NGROK_AUTHTOKEN`

- Autentica el túnel ngrok.
- Actualmente está comprometido como texto dentro del YAML.

No se encontró un archivo `.env` ni una configuración centralizada de variables.

## 6. Inicialización

### Desarrollo frontend

El frontend se ejecuta normalmente desde `frontend/` con:

```bash
npm install
npm run dev
```

Vite inicia el servidor de desarrollo y expone la aplicación local.

No hay una configuración Vite de proxy definida en `vite.config.js`. En Docker, el proxy lo proporciona Nginx.

### Desarrollo backend

El backend se ejecuta desde `backend/` con:

```bash
npm install
npm start
```

El script `start` ejecuta `node index.js`.

Ollama debe estar disponible en el host.

### Ejecución con Docker

Desde la raíz del proyecto:

```bash
docker compose up --build
```

Esto construye y ejecuta:

- Frontend en el puerto `80`.
- Backend en el puerto `3000`.
- ngrok como túnel público.

El frontend puede solicitar `/api/chat` sin especificar el backend explícitamente.

### Ejecución manual completa

De forma manual sería necesario:

1. Instalar Ollama.
2. Descargar o disponer del modelo `gemma3:12b`.
3. Iniciar Ollama.
4. Iniciar el backend.
5. Iniciar el frontend.

El backend intenta comunicarse con Ollama en `127.0.0.1:11434` por defecto.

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

El backend valida solamente que `messages` exista y sea un array.

No valida individualmente el tipo de cada mensaje ni limita su cantidad o tamaño.

## 8. Flujo del backend

### Punto de entrada

[backend/index.js](C:/Users/bombo/OneDrive/Documentos/Macro-tracker/backend/index.js) es el punto de entrada completo.

La aplicación:

1. Crea `app`.
2. Define `PORT`.
3. Define `OLLAMA_HOST`.
4. Define `model_name`.
5. Define `SAMPLES = 3`.
6. Define `KEEP_ALIVE = '30m'`.
7. Habilita CORS.
8. Habilita lectura de JSON.
9. Define rutas.
10. Ejecuta `app.listen`.

### Middleware

```js
app.use(cors());
app.use(express.json());
```

`cors()` permite solicitudes desde otros orígenes.

`express.json()` convierte el cuerpo JSON en `req.body`.

### Endpoint de salud

`GET /health`

Devuelve:

```json
{
  "status": "ok",
  "message": "server running"
}
```

Sirve como comprobación de que Express está ejecutándose, pero no verifica si Ollama está disponible.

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
if (!messages || !Array.isArray(messages)) {
  return res.status(400).json({
    error: 'it needs to be an array of message'
  });
}
```

No valida si el elemento es objeto, si tiene `role`, si tiene `content` o si contiene inyección de prompt.

## 9. Extracción de alimentos

La función `extractFoods(messages)` hace una llamada a Ollama.

### Contexto enviado

Se envían:

- Un prompt de sistema.
- Los últimos cuatro mensajes.

```js
messages: [extractionPrompt, ...messages.slice(-4)]
```

Por tanto, el modelo recibe como máximo los últimos cuatro mensajes anteriores además del prompt de extracción.

### Schema solicitado

Cada alimento debe contener:

- `nombre`: nombre genérico del alimento en español.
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
      "gramos": 150,
      "gramos_estimados": false,
      "estado": "crudo",
      "se_cocina": true
    }
  ]
}
```

El JSON recibido se analiza manualmente. Si no puede convertirse o no contiene datos válidos, devuelve un array vacío.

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

Estas estimaciones dependen del modelo, por lo que pueden variar.

## 10. Estimación nutricional por 100 g

La función `estimateOnce(nombre, estado)` pide al modelo un objeto con:

- `referencia`.
- `kcal_100g`.
- `proteina_100g`.
- `carbohidratos_100g`.
- `grasa_100g`.

El prompt indica que los valores deben:

- Referirse a 100 g del alimento en el estado indicado.
- Ser consistentes con tablas tipo USDA.
- Ignorar grasa o sal añadida.
- Mantener crudo y cocido como entradas diferentes.
- Respetar la regla aproximada de Atwater: `4×P + 4×C + 9×G`.

### Tres muestras

`SAMPLES = 3`.

`getPer100g()` ejecuta tres estimaciones en paralelo:

```js
Promise.all(
  Array.from({ length: SAMPLES }, () =>
    estimateOnce(nombre, estado)
  )
)
```

Esto reduce parte de la variabilidad pero no garantiza exactitud.

Solo se aceptan muestras cuyo JSON puede procesarse y cuyos números sean válidos.

### Validaciones físicas básicas

Cada muestra se rechaza si:

- Algún número no es finito.
- Algún valor es negativo.
- La suma de proteína, carbohidratos y grasa supera 101 g por 100 g.
- Las calorías superan 910 kcal por 100 g.

No constituye una validación nutricional completa, pero filtra valores físicamente poco plausibles.

### Mediana

Los valores válidos se ordenan y se obtiene la mediana.

Si hay tres resultados válidos, se selecciona el valor central.

Si existen dos resultados válidos, se usa el promedio de los dos centrales.

Esto hace que un resultado extremo tenga menos impacto que el promedio simple.

### Incertidumbre

Se compara el máximo y el mínimo de las calorías:

```js
spread = (máximo - mínimo) / kcalPromedio
```

Si supera `15%`, se marca `variable: true`.

El usuario recibe una nota de que los estimados varían.

### Corrección de calorías

Se calcula el valor teórico de Atwater:

```js
atwater =
  proteína * 4 +
  carbohidratos * 4 +
  grasa * 9
```

Si las calorías difieren demasiado:

- Por más de `15`.
- O por más del `20%` del valor de Atwater.

Entonces se reemplazan las calorías por `atwater`.

También se activa:

```js
kcalCorregida: true
```

Esto no se muestra directamente en la interfaz, pero sí puede aparecer en los logs.

### Caché

La clave utilizada es:

```text
nombre_normalizado|minúscula estado
```

Ejemplo:

```text
avena en hojuelas|crudo
```

La caché vive dentro del proceso backend y nunca usa almacenamiento externo.

Se reinicia al reiniciar el servidor.

No tiene TTL, límite de tamaño ni limpieza automática.

## 11. Conversión a valores reales

La función `lookupFood(item)` decide el estado.

### Estado proporcionado

Si el usuario especificó:

- `crudo`
- `cocido`

Se respeta ese estado.

### Estado no especificado

Si el alimento normalmente se cocina y no se indicó estado:

- Se usa `crudo`.
- Se activa `asumido: true`.

Si el alimento no necesita cocción:

- Se usa `tal cual`.
- No se marca como asumido.

Ejemplos:

- Avena sin estado: cruda, asumido.
- Arroz sin estado: crudo, asumido.
- Aguacate sin estado: tal cual.
- Leche sin estado: tal cual.

### Cálculo

Una vez obtenidos los valores por 100 g:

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

Si Ollama no pudo producir una estimación válida, devuelve:

```js
{
  item,
  noEncontrado: true
}
```

## 12. Formateo de la respuesta

`formatResponse(results)` construye texto en español.

Para cada alimento válido devuelve:

```text
**150 g · Avena en hojuelas** (crudo)

- Calorías: 555 kcal
- Proteína: 18 g
- Carbohidratos: 96 g
- Grasa: 9 g
```

Usa Markdown simple:

- Negritas.
- Viñetas.
- Cursivas.
- Saltos de línea.

No usa tablas HTML o GFM.

Si hay varios alimentos encontrados:

```text
**Total**

- Calorías: ...
- Proteína: ...
- Carbohidratos: ...
- Grasa: ...
```

También agrega notas cuando:

- El usuario no especificó crudo/cocido.
- Los gramos fueron estimados.
- Las estimaciones por 100 g fueron variables.

Ejemplos:

- `No indicaste si "avena" es crudo o cocido; calculé como crudo.`
- `Los gramos de "huevo" son una estimación; pésalo para mayor precisión.`
- `Las estimaciones de "aguacate" variaron entre sí; tómalo como aproximado.`

Los totales suman los valores originales antes de redondeo.

La presentación final redondea a una décima.

## 13. Conversación normal

Si no se detectan alimentos válidos, el backend usa `chat_system_prompt`.

Ese prompt le pide al modelo:

- Responder en español.
- Ser breve y directo.
- No calcular ni recordar nutrientes.
- Pedir alimento y cantidad si el usuario quiere macros.

La llamada usa `stream: true`.

El backend escribe cada fragmento recibido:

```js
for await (const chunk of response) {
  res.write(chunk.message.content);
}
```

Después termina con:

```js
res.end();
```

Los cálculos nutricionales nunca salen de esta conversación normal. Cuando hay alimentos válidos se utiliza el pipeline anterior.

## 14. Flujo completo de una petición

### Caso con alimentos

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as React
    participant N as Nginx
    participant E as Express
    participant O as Ollama

    U->>R: Escribe 150g de avena cruda
    R->>R: Agrega mensaje de usuario
    R->>R: Agrega burbuja temporal vacía
    R->>N: POST /api/chat con JSON
    N->>E: Reenvía petición
    E->>E: Valida que messages sea array
    E->>O: extractFoods
    O-->>E: JSON con alimentos
    E->>E: Filtra alimentos inválidos

    loop Por cada alimento
        E->>E: Busca en per100Cache
        alt Valor no almacenado
            E->>O: Solicita 3 estimaciones en paralelo
            O-->>E: Tres JSON posibles
            E->>E: Valida, obtiene mediana y corrige calorías
            E->>E: Guarda el resultado en caché
        end
        E->>E: Convierte por 100 g a gramos reales
    end

    E->>E: Suma totales y genera Markdown
    E-->>N: Texto HTTP fragmentado
    N-->>R: Stream de texto
    R->>R: Actualiza burbuja progresivamente
    R-->>U: Muestra resultado
```

### Caso sin alimentos

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as React
    participant N as Nginx
    participant E as Express
    participant O as Ollama

    U->>R: Escribe un saludo o pregunta
    R->>N: POST /api/chat
    N->>E: Reenvía petición
    E->>O: extractFoods
    O-->>E: {"alimentos":[]}
    E->>O: chat normal con streaming
    loop Por cada fragmento
        O-->>E: Fragmento de texto
        E-->>N: res.write
        N-->>R: Fragmento HTTP
        R-->>U: Actualiza respuesta
    end
```

## 15. Arquitectura de comunicación

```mermaid
flowchart LR
    U[Usuario]
    R[React en navegador]
    N[Nginx]
    E[Express]
    O[Ollama en host]
    G[gemma3:12b]

    U -->|Escribe| R
    R -->|JSON POST| N
    N -->|Proxy| E
    E -->|SDK Ollama| O
    O --> G
    G -->|JSON o texto| O
    O -->|Respuesta| E
    E -->|Text/streaming| N
    N -->|Text/streaming| R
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
- Respuesta fragmentada.
- Contenido Markdown.

No se usa un DTO tipado ni JSON final para el resultado visible.

### Procesos asincrónicos

El proyecto utiliza:

- Promesas de JavaScript.
- `async/await`.
- `Promise.all` para estimaciones simultáneas.
- Lectura streaming de Ollama.
- Lectura streaming desde el navegador.

No existen:

- Colas de tareas.
- Workers.
- WebSockets.
- Server-Sent Events.
- Cronjobs.
- Eventos externos.
- Procesos persistentes aparte de Ollama y los contenedores.

## 16. Seguridad actual

### Lo que sí existe

- Validación mínima de `messages`.
- Validación física básica de números nutricionales.
- Separación HTTP frontend/backend.
- Ejecución local de Ollama.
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

   Un usuario puede lanzar muchas consultas simultáneas o costosas a Ollama.

4. **Sin límites de entrada**

   Se puede enviar una lista muy grande de mensajes o texto muy extenso.

5. **Sin validación estricta**

   Solo se comprueba que `messages` sea un array.

6. **CORS abierto**

   `cors()` permite solicitudes sin una lista cerrada de orígenes.

7. **Caché sin límite**

   Puede crecer indefinidamente si cambian muchas claves.

8. **Sin manejo profesional de errores**

   Hay `try/catch`, pero no hay middleware centralizado ni respuestas estandarizadas.

9. **La información nutricional no es verificada**

   El modelo puede alucinar o presentar valores incorrectos.

10. **No hay tests**

    No se encontraron archivos de test ni scripts de testing.

## 17. Puntos de mejora recomendados

Estas son recomendaciones, no funcionalidades existentes.

### Backend

- Dividir `index.js` en:
  - `routes/chat.routes.js`
  - `controllers/chat.controller.js`
  - `services/foodExtraction.service.js`
  - `services/nutrition.service.js`
  - `services/ollama.service.js`
- Añadir esquema de validación con Zod o otra librería.
- Configurar CORS con una lista de orígenes permitidos.
- Añadir rate limiting.
- Limitar cantidad y longitud de mensajes.
- Añadir middleware global de errores.
- Estandarizar respuestas JSON.
- Implementar caché con límite y TTL.
- Añadir timeout y manejo de reintentos para Ollama.
- Separar prompts en archivos o configuraciones.
- Evitar calcular respuestas nutricionales únicamente con memoria generativa.

### Frontend

- Separar componentes del chat.
- Extraer el cliente HTTP a un servicio.
- Añadir estados específicos de error.
- Permitir reintento manual.
- Cancelar o abortar peticiones con `AbortController`.
- Añadir tests de componentes.
- Cerrar de manera consistente los streams.
- Revisar los estilos redundantes en `index.css`.
- Cambiar el título HTML.
- Completar los iconos PWA.

### Infraestructura

- Declarar Ollama dentro de Compose o proporcionar un perfil Docker completo.
- Eliminar el token ngrok del repositorio.
- Usar `.env.example`.
- Definir `NGROK_AUTHTOKEN` fuera del YAML.
- Definir `MODEL_NAME`.
- Añadir healthchecks.
- Añadir un proxy alternativo sin depender de ngrok en producción.
- Añadir HTTPS propio.

### Datos y nutrición

- Incorporar una base nutricional verificable.
- Conservar los datos como fallback cuando Ollama falla.
- Añadir fuente y fecha de cada dato nutricional.
- Mostrar claramente que los resultados son estimaciones.
- Permitir corrección manual por parte del usuario.
- Añadir persistencia opcional de perfiles e historial.

### Testing

No existe una configuración actual de testing. Una estrategia recomendable sería:

- Unit tests para extracción de macros.
- Unit tests para medianas.
- Unit tests para corrección Atwater.
- Unit tests para la caché.
- Tests del endpoint `/health`.
- Tests de `/api/chat` con Ollama simulada.
- Tests de streaming.
- Tests frontend de envío y errores.

## 18. Decisiones de arquitectura visibles

### Monolito backend

Todos los controladores y servicios están en un único archivo.

Ventajas:

- Fácil de entender al inicio.
- Poco despliegue.
- Menos archivos.

Desventajas:

- Difícil de testear por partes.
- Difícil de mantener a medida que crece.
- Acopla extracción, nutrición y HTTP.

### Monocomponente frontend

`App.jsx` contiene estado, formulario y presentación.

Ventajas:

- Simple.
- No introduce gestión global de estado.

Desventajas:

- Difícil separar responsabilidades.
- Difícil reutilizar componentes.

### IA local

Ollama permite ejecutar el modelo sin enviar datos a una API externa.

Ventajas:

- Privacidad más alta.
- Sin cargo por token externo.
- Modelo controlado localmente.

Desventajas:

- Requiere hardware suficiente.
- Depende de Ollama.
- El modelo puede tardar varias llamadas.

### Modelo para extracción y estimación

El proyecto evita confiar completamente en una respuesta de texto libre.

Usa:

- JSON estructurado.
- Schemas.
- Validaciones físicas.
- Mediana.
- Corrección de calorías.

La IA interpreta el lenguaje natural, pero el cálculo final se realiza en JavaScript.

### Caché local

La caché mejora las consultas repetidas.

Pero su contenido no se comparte entre:

- Varias instancias backend.
- Reinicios.
- Contenedores distintos.

## 19. Posibles preguntas técnicas y respuestas basadas en el código

### ¿Qué hace el proyecto?

Permite escribir alimentos y cantidades en lenguaje natural y devuelve una estimación de calorías y macronutrientes.

### ¿Qué papel cumple Ollama?

Ollama ejecuta localmente el modelo que:

- Extrae alimentos del mensaje.
- Convierte cantidades aproximadas.
- Estima valores nutricionales por 100 g.
- Produce conversación normal.

No realiza los cálculos totales.

### ¿Cómo se hace el cálculo final?

Se obtiene una composición por 100 g y se multiplica por:

```text
gramos / 100
```

Después se suman los resultados de todos los alimentos.

### ¿Por qué se usan tres estimaciones?

En `SAMPLES = 3`, el sistema solicita tres resultados independientes para reducir la variabilidad y obtener una mediana.

### ¿Es una base de datos nutricional?

No.

Los valores se generan por el modelo y se almacenan temporalmente en una caché en memoria.

### ¿Guarda el historial?

No.

El frontend conserva los mensajes mientras la página está abierta. El backend recibe el arreglo completo y no lo guarda.

### ¿Tiene autenticación?

No.

### ¿Tiene rutas protegidas?

No.

### ¿Tiene tests?

No se observan tests automatizados ni scripts de test.

### ¿Cómo se despliega?

Docker Compose construye frontend y backend. Nginx sirve React y reenvía `/api/` al backend. ngrok expone el frontend públicamente.

### ¿Cómo se maneja la escalabilidad?

Actualmente no está preparado para escalado horizontal.

Los problemas principales son:

- Caché local por proceso.
- Backend monolítico.
- Sin persistencia.
- Sin cola.
- Sin balanceo.
- Sin límites de carga.

### ¿Qué retos podrían aparecer al modificarlo?

- Separar lógica acoplada en `index.js`.
- Añadir persistencia sin romper el API.
- Controlar la variabilidad del modelo.
- Evitar bloquear el servidor con múltiples solicitudes a Ollama.
- Definir límites de usuarios y costes.
- Completar PWA e iconos.
- Rotar el token ngrok.

## 20. Explicación para una entrevista

### Versión de 1 minuto

> Macro-tracker es una aplicación web de chat que permite estimar macros con lenguaje natural. El frontend está desarrollado con React y Vite. El usuario escribe alimentos y cantidades, y el frontend envía el historial al backend mediante `POST /api/chat`. El backend, hecho en Node.js y Express, usa Ollama con el modelo Gemma 3 12B para extraer los alimentos y estimar su composición por 100 gramos. Como el modelo puede variar, el sistema solicita tres estimaciones y toma la mediana. Finalmente, JavaScript multiplica los valores por los gramos y calcula los totales. Nginx sirve el frontend y actúa como proxy hacia el backend, mientras Docker Compose coordina los contenedores y ngrok expone la aplicación.

### Versión técnica de 3 a 5 minutos

> El sistema tiene un frontend React de una sola pantalla donde los mensajes están almacenados en estado local. Cuando el usuario envía un mensaje, React lo agrega al arreglo de conversación y realiza una solicitud HTTP POST a `/api/chat`. Nginx reenvía esa ruta al backend Express.

> El backend utiliza Ollama mediante su SDK. Primero ejecuta una llamada de extracción estructurada que devuelve JSON con nombre del alimento, gramos, estado y si los gramos fueron estimados. Esa llamada recibe los últimos cuatro mensajes como contexto.

> Si se detectan alimentos, el backend ejecuta una segunda etapa: solicita a Ollama varias estimaciones nutricionales por 100 g. Cada estimación debe incluir calorías, proteína, carbohidratos y grasa. Las respuestas se validan, se descartan valores negativos o físicamente imposibles y se obtiene una mediana.

> También se verifica si las calorías son coherentes con los macronutrientes mediante la fórmula de Atwater. Si no lo son, se corrige la energía. Los resultados se almacenan temporalmente en un `Map` en memoria.

> Después se calcula un factor gramos/100 y se multiplican todos los nutrientes. Si hay varios alimentos, se suman sus totales. El backend devuelve texto Markdown por streaming.

> Si no se detectan alimentos, el backend activa una conversación normal de Ollama, también mediante streaming. React usa `ReadableStream` para leer fragmentos y reemplazar progresivamente la última burbuja.

> Docker separa frontend y backend. Ollama se ejecuta fuera de Compose en el host y el contenedor backend se conecta mediante `host.docker.internal`. ngrok publica el frontend.

> Actualmente no existe base de datos ni autenticación. Toda la persistencia real está limitada a la caché en memoria y al estado del navegador.

### Justificación de tecnologías

- **React:** permite representar el estado conversacional y actualizaciones progresivas.
- **Vite:** ofrece un flujo rápido de desarrollo y construcción.
- **Express:** proporciona un servidor HTTP pequeño y directo.
- **Ollama:** permite ejecutar modelos localmente y acceder a ellos mediante una API conocida.
- **Gemma 3 12B:** modelo configurable usado como motor de extracción y estimación.
- **Nginx:** sirve archivos estáticos y separa frontend de backend mediante proxy.
- **Docker:** hace reproducibles las imágenes y coordinaciones.
- **ngrok:** publica temporalmente el sistema sin desplegar infraestructura adicional.

### Retos técnicos principales

- Confiar en lenguaje natural sin perder estructura.
- Separar la IA de los cálculos finales.
- Manejar productos cocidos y crudos.
- Estimar unidades distintas a gramos.
- Reducir variación del modelo.
- Detectar y corregir valores incoherentes.
- Implementar streaming del backend al navegador.
- Publicar frontend y backend mediante un único dominio.

## 21. Reglas recomendadas para cambios futuros

Al pedir cambios a otra IA, conviene indicar las siguientes reglas:

1. No inventar tecnologías inexistentes.
2. No declarar una base de datos que no existe.
3. No asumir autenticación.
4. No asumir persistencia.
5. No mover responsabilidades sin entender el pipeline nutricional.
6. Mantener `grames/100` como cálculo central.
7. Mantener la separación entre extracción y cálculo.
8. Validar Ollama antes de modificar el contrato HTTP.
9. Revisar el efecto de Docker y Nginx al cambiar rutas.
10. Completar tests antes de refactorizar `backend/index.js`.
11. No subir credenciales al repositorio.
12. Añadir variables al entorno en lugar de escribirlas directamente en Compose.

## 22. Orden sugerido para futuros cambios

Si se agregan cambios grandes, conviene seguir este orden:

1. Asegurar variables de entorno y quitar el token ngrok.
2. Dividir el backend en rutas y servicios.
3. Añadir validación estricta de `/api/chat`.
4. Agregar manejo centralizado de errores.
5. Extraer componentes frontend.
6. Añadir base nutricional persistente o caché Redis.
7. Agregar tests.
8. Implementar autenticación si el sistema pasará a tener usuarios.
9. Agregar historial persistente si se solicita.
10. Ajustar Docker Compose para incluir Ollama o documentar su ejecución externa.
