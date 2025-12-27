# stage 1: build
FROM node:22-alpine as builder

WORKDIR /app

# dépendances avec cache
COPY package*.json ./
RUN npm install

# sources et build
COPY . .
RUN npm run build

# stage 2: serve
FROM nginx:alpine

# config nginx pour SPA
RUN rm /etc/nginx/conf.d/default.conf && \
    echo 'server { \
    listen 3040; \
    server_name localhost; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $uri $uri/ /index.html; \
    } \
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ { \
        expires max; \
        log_not_found off; \
    } \
}' > /etc/nginx/conf.d/default.conf

# copie du build avec les bonnes permissions
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

# s'assurer que l'utilisateur nginx peut lire les fichiers
RUN chmod -R 755 /usr/share/nginx/html

EXPOSE 3040

CMD ["nginx", "-g", "daemon off;"]
