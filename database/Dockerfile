FROM mysql:8.0

# Copy initialization scripts
COPY 01-init-root.sh /docker-entrypoint-initdb.d/01-init-root.sh
COPY schema.sql /docker-entrypoint-initdb.d/02-schema.sql

# Make sure the script is executable
RUN chmod +x /docker-entrypoint-initdb.d/01-init-root.sh
