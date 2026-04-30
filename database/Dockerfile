FROM postgres:16-alpine

# copie du schéma sql dans le répertoire d'initialisation de postgres
COPY schema.sql /docker-entrypoint-initdb.d/01-schema.sql
