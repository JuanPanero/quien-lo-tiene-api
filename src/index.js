import 'dotenv/config';
import express from 'express';
import sequelize from './db.js';

const app = express();

const PORT = process.env.PORT || 3000;

app.get('/health', async(req, res) => {
    try{
        await sequelize.authenticate();
        res.status(200).json({ ok: true, db:'connected'});
    }catch(error) {
        console.error(error);
        res.status(500).json({ ok: false, db: 'disconnected'});
    }
});

app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`)
});

export default app;