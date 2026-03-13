FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Ensure public/models exists so Vite creates dist/models during build
RUN mkdir -p public/models

ARG VITE_ACCESS_HASH
ENV VITE_ACCESS_HASH=${VITE_ACCESS_HASH}

RUN npm run build

EXPOSE 3040

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "3040"]
