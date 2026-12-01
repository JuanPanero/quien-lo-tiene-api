import express from 'express';
import sequelize from './db.js';

const app = express();

app.use(express.json())

app.get('/health', async(req, res) => {
    try{
        await sequelize.authenticate();
        res.status(200).json({ ok: true, db:'connected'});
    }catch(error) {
        console.error(error);
        res.status(500).json({ ok: false, db: 'disconnected'});
    }
});

export default app;