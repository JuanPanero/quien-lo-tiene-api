# Quién lo tiene — API

API REST para llevar el control de objetos personales prestados a contactos. Permite registrarse, gestionar contactos y objetos, registrar préstamos con fecha de devolución y marcarlos como devueltos.

## Stack tecnológico

- **Runtime y framework:** Node.js (ESM) + Express 5
- **Base de datos y ORM:** PostgreSQL 16, Sequelize y Umzug (migraciones)
- **Validación:** Zod
- **Autenticación y seguridad:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`
- **Testing:** Vitest + Supertest
- **Contenedores:** Docker Compose (PostgreSQL)

## Requisitos previos

- Node.js (v20 o superior recomendado)
- Docker y Docker Compose (o una instancia local de PostgreSQL 16)

## Instalación y puesta en marcha

1. **Clonar el repositorio e instalar dependencias:**

```bash
git clone https://github.com/JuanPanero/quien-lo-tiene-api.git
cd quien-lo-tiene-api
npm install
```

2. **Configurar variables de entorno:**

Copiá `.env.example` a `.env` y completá los valores:

```bash
cp .env.example .env
```

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto donde escucha el servidor | `3000` |
| `CORS_ORIGIN` | Origen permitido para CORS | `*` |
| `POSTGRES_USER` | Usuario de PostgreSQL | — |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL | — |
| `POSTGRES_DB` | Nombre de la base de datos | — |
| `POSTGRES_HOST` | Host de PostgreSQL (opcional) | `localhost` |
| `POSTGRES_PORT` | Puerto de PostgreSQL (opcional) | `5432` |
| `JWT_SECRET` | Clave secreta para firmar los tokens JWT | — |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token (ej. `7d`) | — |

3. **Levantar PostgreSQL con Docker:**

```bash
docker compose up -d
```

4. **Ejecutar las migraciones:**

```bash
npm run migrate -- up
```

5. **Iniciar el servidor:**

```bash
# Desarrollo (con recarga automática)
npm run dev

# Producción
npm start
```

El servidor quedará disponible en `http://localhost:3000` (o el puerto configurado en `PORT`).

## Scripts disponibles

| Script | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor en modo desarrollo con `node --watch` |
| `npm start` | Inicia el servidor en modo producción |
| `npm run migrate -- up` | Ejecuta las migraciones pendientes |
| `npm run migrate -- down` | Revierte la última migración |
| `npm test` | Ejecuta la suite de tests una sola vez (`vitest run`) |
| `npm run test:watch` | Ejecuta los tests en modo watch |

## Endpoints

Todas las rutas bajo `/contacts`, `/items`, `/loans` y `GET /auth/me` requieren el header:

```http
Authorization: Bearer <token>
```

### Salud

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/health` | Verifica el estado de la API y la conexión a la base de datos |

### Autenticación (`/auth`)

> Las rutas `POST /auth/register` y `POST /auth/login` cuentan con rate limiting.

| Método | Ruta | Body / Query | Descripción |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | `{ name, email, password }` | Registra un nuevo usuario (`password` mínimo 8 caracteres) |
| `POST` | `/auth/login` | `{ email, password }` | Inicia sesión y devuelve un token JWT |
| `GET` | `/auth/me` | — | Devuelve los datos del usuario autenticado |

### Contactos (`/contacts`)

| Método | Ruta | Body / Query | Descripción |
| --- | --- | --- | --- |
| `GET` | `/contacts` | `?search=` | Lista los contactos del usuario (búsqueda opcional) |
| `GET` | `/contacts/:id` | — | Obtiene un contacto por ID |
| `POST` | `/contacts` | `{ name, email?, phone? }` | Crea un nuevo contacto |
| `PATCH` | `/contacts/:id` | `{ name?, email?, phone? }` | Actualiza un contacto existente |
| `DELETE` | `/contacts/:id` | — | Elimina un contacto |

### Objetos (`/items`)

| Método | Ruta | Body / Query | Descripción |
| --- | --- | --- | --- |
| `GET` | `/items` | `?search=&category=` | Lista los objetos del usuario con filtros opcionales |
| `GET` | `/items/:id` | — | Obtiene un objeto por ID |
| `POST` | `/items` | `{ name, category, notes? }` | Crea un nuevo objeto |
| `PATCH` | `/items/:id` | `{ name?, category?, notes? }` | Actualiza un objeto existente |
| `DELETE` | `/items/:id` | — | Elimina un objeto |

### Préstamos (`/loans`)

| Método | Ruta | Body / Query | Descripción |
| --- | --- | --- | --- |
| `GET` | `/loans` | `?status=active\|returned\|overdue` | Lista los préstamos del usuario filtrados por estado |
| `GET` | `/loans/:id` | — | Obtiene un préstamo por ID |
| `POST` | `/loans` | `{ item_id, contact_id, due_date, loan_date? }` | Registra un nuevo préstamo |
| `PATCH` | `/loans/:id/return` | — | Marca un préstamo como devuelto |

## Testing

Los tests utilizan **Vitest** y **Supertest**, y cargan su configuración desde `.env.test` (ver `tests/setup.js`).

```bash
npm test
```

## Colección de requests

La carpeta `collection/` incluye una colección compatible con **Bruno** para probar los endpoints manualmente.

## Estructura del proyecto

```text
├── collection/          # Colección de Bruno para pruebas manuales
├── src/
│   ├── controllers/     # Controladores HTTP
│   ├── middlewares/     # Auth, validación, rate limit y manejo de errores
│   ├── migrations/      # Migraciones de base de datos (Umzug)
│   ├── models/          # Modelos Sequelize (User, Contact, Item, Loan)
│   ├── routes/          # Definición de rutas de Express
│   ├── schemas/         # Esquemas de validación (Zod)
│   ├── services/        # Lógica de negocio
│   ├── utils/           # Utilidades (AppError)
│   ├── app.js           # Configuración de la app Express
│   ├── db.js            # Conexión Sequelize
│   ├── index.js         # Punto de entrada del servidor
│   └── migrate.js       # CLI de migraciones
├── tests/               # Tests de integración con Vitest y Supertest
├── docker-compose.yml   # Servicio PostgreSQL 16
└── .env.example         # Plantilla de variables de entorno
```

## Licencia

ISC
