# ShopKart Lite (MERN)

Register/login (JWT, user + admin), product CRUD (admin), cart, orders.

## Structure
- `server/`  Express API + MongoDB models (`app.js` has every route)
- `api/index.js`  Vercel serverless entry (wraps the same Express app)
- `client/`  React (Vite) frontend: `src/App.jsx`, `src/api.js`
- `vercel.json`  build + routing config

## Run locally
1. MongoDB Atlas: create a free cluster, add a DB user, Network Access -> allow 0.0.0.0/0, copy the connection string.
2. `copy .env.example .env` (Windows) and fill MONGO_URI, JWT_SECRET, ADMIN_EMAIL.
3. `npm run install-all`
4. `npm run dev`  -> frontend http://localhost:5173, API http://localhost:5000
5. Register with the email you set as ADMIN_EMAIL to become admin, then add products from the Admin tab.

## Deploy on Vercel (frontend + API together)
1. Push this folder to a GitHub repo (`.env` is git-ignored).
2. vercel.com -> Add New Project -> import the repo. Leave Root Directory as the repo root.
3. Add Environment Variables: MONGO_URI, JWT_SECRET, ADMIN_EMAIL. Click Deploy.
4. Open the link, test `/api/health`, register, login, add a product, place an order.

## If something breaks
- API 500 "Database connection failed": wrong MONGO_URI or Atlas IP not allowed.
- 401 on login: JWT_SECRET missing in Vercel env vars. Redeploy after changing env vars.
