FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_ACCESS_HASH
ENV VITE_ACCESS_HASH=${VITE_ACCESS_HASH}

ARG VITE_AUTH_SERVER_URL
ENV VITE_AUTH_SERVER_URL=${VITE_AUTH_SERVER_URL}

RUN npm run build

EXPOSE 3040

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "3040"]
