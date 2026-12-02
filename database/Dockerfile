# Thin wrapper around the official MongoDB image so the database
# is built and versioned alongside the rest of the stack.
FROM mongo:7.0

# Optional init scripts (*.js / *.sh) placed in /docker-entrypoint-initdb.d
# run once when the data volume is first created.
COPY init/ /docker-entrypoint-initdb.d/

EXPOSE 27017
