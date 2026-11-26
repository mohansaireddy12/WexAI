# StockFlow MVP

A compact browser MVP for the inventory assessment. It includes signup and login, a single-owner organization workspace, product CRUD, stock adjustments, a dashboard with low-stock indicators, search, and a global low-stock default.

## Run it in Antigravity

Open the integrated terminal in this folder and run:

```powershell
npm run dev
```

The terminal prints the clickable local link `http://127.0.0.1:5502/`. Open that link in a browser. Press **Ctrl+C** in the terminal to stop the server. You can select a different port with `$env:PORT=5503` before running the command.

The project has its own `package.json` and built-in Node.js server, so its run command stays with this folder and does not use a parent project's Vite script.

## Demo

Use **Explore demo workspace** to enter the preloaded Northstar Supply workspace. All changes are stored in this browser's local storage.

## Scope and limitations

This is a frontend assessment prototype. Authentication, credentials, and data are stored locally in the browser and are not protected by a server. It is suitable for a local demo, not for real users, sensitive information, or deployment as a production multi-tenant service. Production use needs a server API, password hashing, secure sessions, database constraints, and server-enforced organization scoping.

The app is intentionally limited to one owner per organization and one inventory location. It does not include billing, suppliers, order management, imports, integrations, or a full stock movement ledger.
