import 'dotenv/config';
import { Umzug, SequelizeStorage} from 'umzug';
import sequelize from './db.js';

const umzug = new Umzug({
    migrations: { glob: 'src/migrations/*.js'},
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
});

umzug.runAsCLI();