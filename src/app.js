import express from 'express';
import sequelize from './db.js';
import authRouter from './routes/auth.routes.js';
import contactRouter from './routes/contact.routes.js'
import itemRouter from './routes/item.routes.js'
import loanRouter from './routes/loan.routes.js'
import helmet from 'helmet';
import cors from 'cors';
import { AppError } from './utils/AppError.js';
import { errorHandler } from './middlewares/errorHandler.middleware.js';

const app = express();

app.use(helmet());
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
}));
app.use(express.json());

app.use('/auth', authRouter);
app.use('/contacts', contactRouter);
app.use('/items', itemRouter);
app.use('/loans', loanRouter)

app.get('/health', async(req, res) => {
    try{
        await sequelize.authenticate();
        res.status(200).json({ ok: true, db:'connected'});
    }catch(error) {
        console.error(error);
        res.status(500).json({ ok: false, db: 'disconnected'});
    }
});

app.use((req, res, next) => {
    next(AppError.notFound('Ruta no encontrada'));
});

app.use(errorHandler);

export default app;