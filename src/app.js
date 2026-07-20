import express from 'express';
import apiRoutes from './routes/api.routes.js';
import authRoutes from './routes/auth.routes.js';
import labsRoutes from './routes/labs.routes.js';
import reservationsRoutes from './routes/reservations.routes.js';

const app = express();

app.use(express.json());
app.use(express.static('public'));

app.use('/api', apiRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/labs', labsRoutes);
app.use('/api/reservations', reservationsRoutes);

export default app;
