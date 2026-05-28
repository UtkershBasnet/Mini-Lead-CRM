import express, { Express } from 'express';
import leadRoutes from './routes/lead.routes';
import { setupSwagger } from './swagger';

const app: Express = express();

app.use(express.json());

setupSwagger(app);

app.use('/leads', leadRoutes);

export default app;
