FROM node:22-bookworm-slim AS ui
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npx tsc && npx vite build
FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -u 10001 -M punar && mkdir /data && chown punar /data
COPY backend/ backend/
COPY --from=ui /web/dist frontend/dist
ENV DB_PATH=/data/punar.sqlite PYTHONDONTWRITEBYTECODE=1
USER punar
EXPOSE 8080
CMD ["sh","-c","exec uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8080} --no-access-log"]
