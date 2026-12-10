FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci --workspace @nexora/backend
COPY backend/ backend/
RUN npm run build --workspace @nexora/backend

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package*.json ./
COPY --from=build /app/frontend/package.json frontend/package.json
COPY --from=build /app/backend/package.json backend/package.json
RUN npm ci --workspace @nexora/backend --omit=dev
COPY --from=build /app/backend/dist/ backend/dist/
USER node
WORKDIR /app/backend
EXPOSE 4000
CMD ["node", "dist/server.js"]
