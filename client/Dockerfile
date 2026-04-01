FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_AUTH_SERVER_HOST
ENV VITE_AUTH_SERVER_HOST=${VITE_AUTH_SERVER_HOST}

RUN npm run build

EXPOSE 3040

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "3040"]
