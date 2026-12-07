FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY admin/package.json admin/package-lock.json ./admin/
RUN npm ci --prefix admin
COPY storefront/package.json storefront/package-lock.json ./storefront/
RUN npm ci --prefix storefront
COPY admin ./admin
COPY storefront ./storefront
RUN npm --prefix admin run build:hostinger && npm --prefix storefront run build:hostinger

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil mariadb-client \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app/hostinger
COPY hostinger/package.json hostinger/package-lock.json ./
RUN npm ci --omit=dev
COPY hostinger/server ./server
COPY hostinger/migrations ./migrations
COPY --from=build /app/hostinger/public ./public
EXPOSE 3000
CMD ["sh", "-c", "node server/migrate.mjs && exec node server/main.mjs"]
