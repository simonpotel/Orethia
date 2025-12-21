# stage 1: build
FROM node:18-alpine as builder

WORKDIR /app

# dépendances avec cache
COPY package*.json ./
RUN npm install

# sources et build
COPY . .
RUN npm run build

# stage 2: serve
FROM nginx:alpine

# copie du build
COPY --from=builder /app/dist /usr/share/nginx/html

# config nginx pour SPA (optionnel mais recommandé)
RUN echo 'server { \
    listen 3040; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 3040

CMD ["nginx", "-g", "daemon off;"]
