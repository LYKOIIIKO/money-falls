# Money Falls

## Local run

Use Node.js 24 or newer. Install dependencies with `npm install`.

Run `npm start` to build the browser game and start Fastify at `http://127.0.0.1:3000`.

The guest record is stored in `.data/money-falls.sqlite` and survives page reloads.

## Development

Run `npm run server` in one terminal. Run `npm run dev` in another terminal.

Open `http://127.0.0.1:4173`. Vite proxies `/api` requests to the Fastify server.
