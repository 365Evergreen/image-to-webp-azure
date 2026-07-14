# Cloudflare Worker image-to-WebP project

Cloudflare Worker that converts JPEG and PNG request bodies to WebP using `@jsquash` WebAssembly codecs, fully inside the Worker runtime.

## What was fixed

- Dependency install issue resolved by replacing invalid `@jsquash/jpeg@^2.0.0` with published versions.
- Worker source scaffolded and wired to `POST /convert`.
- Manual WASM initialization added so codecs run correctly in Cloudflare Workers.

## Requirements

- Node.js 18+
- npm
- Cloudflare account (only for deploy; local `wrangler dev` works without extra image service subscriptions)

## Install

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Health/info endpoint:

```bash
curl http://127.0.0.1:8787/
```

## Convert image

`POST /convert?quality=80` with raw image bytes and correct `Content-Type`.

### JPEG example

```bash
curl -X POST "http://127.0.0.1:8787/convert?quality=80" \
  -H "Content-Type: image/jpeg" \
  --data-binary "@input.jpg" \
  --output output.webp
```

### PNG example

```bash
curl -X POST "http://127.0.0.1:8787/convert" \
  -H "Content-Type: image/png" \
  --data-binary "@input.png" \
  --output output.webp
```

## API behavior

- Route: `POST /convert`
- Input content types: `image/jpeg`, `image/jpg`, `image/png`
- Output: `image/webp`
- Default quality: `80`
- Optional query param: `quality` (`1` to `100`)
