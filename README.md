# TRENDORA

Trendora storefront and operations UI built with React, TypeScript and Redux Toolkit. The frontend uses the Marketplace API v1 service at `https://trendora-api-7l0p.onrender.com` by default.

## Run locally

```sh
npm install
npm run dev
```

Set `VITE_API_URL` to the API origin when using another environment. The value is the origin only; the frontend adds `/api/v1`.

```sh
VITE_API_URL=https://trendora-api-7l0p.onrender.com npm run dev
```

`npm run build` type-checks and builds the static frontend. API account credentials and bearer tokens are never bundled. Sign in through the website, vendor or admin panel with the matching account role.

## API integration

The client in `src/api.ts` handles the base URL, bearer token, JSON and multipart requests, validation errors, and session expiry. `src/services/marketplace.ts` exposes the documented public, customer, vendor and admin endpoints. Product listings and detail pages, customer and vendor authentication, product reviews, saved addresses, order placement, returns and vendor workspace data use the hosted API.

For cross-origin deployments, the API must allow the frontend origin and the `Authorization` header. The API documentation supplied with this project describes endpoint payloads, role requirements and response shapes.
