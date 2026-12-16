import "dotenv/config";
import express from 'express';
import cors from 'cors';
import chatRoutes from './routes/chat.routes.js';
import mealsRoutes from './routes/meals.routes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', chatRoutes)
app.use('/api', mealsRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running in port http://localhost:${PORT}`);
});