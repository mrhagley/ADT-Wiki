# ADT+ Training Wiki

Static wiki built from the ADT+ Smart Home Dealer Technical Training deck.

- `public/` — the site (`index.html`, `img/` slide screenshots, `dev/` device photos)
- `server.js` — tiny Node server, no dependencies

## Run locally
    npm start        # http://localhost:3000

## Deploy on Railway
1. Push this folder to a GitHub repo.
2. Railway → New Project → Deploy from GitHub repo. It detects Node and runs `npm start`.
3. Service → Settings → Networking → Generate Domain.

## Optional password
Add these variables in Railway to require a login (browser basic auth):
- `BASIC_AUTH_USER`
- `BASIC_AUTH_PASS`

`/healthz` stays open for health checks only if you set it under Settings → Healthcheck Path; it is checked before auth.
