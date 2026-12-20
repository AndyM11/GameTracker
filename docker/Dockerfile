# Debian Bookworm (glibc) base image required for Prisma ORM (SQLite),
# Jest, and Playwright Chromium.
FROM node:22-bookworm-slim

ENV NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    WATCHPACK_POLLING=true \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# System dependencies for Prisma (openssl), SQLite CLI, and dev tooling
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    sqlite3 \
    git \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# OS dependencies for Playwright Chromium (works without package.json)
RUN npx --yes playwright@latest install-deps chromium \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace/app

# Directories for local SQLite database and Playwright browsers
RUN mkdir -p /workspace/app/data /ms-playwright

EXPOSE 3000 5555

# Start Next.js dev server if package.json exists; otherwise keep container alive
# so the project can be initialized inside it.
CMD ["sh", "-c", "if [ -f package.json ]; then npm run dev; else echo 'Contenedor listo. Sin package.json aun; esperando comandos...' && tail -f /dev/null; fi"]
