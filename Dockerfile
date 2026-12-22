# Step 1: build the React app
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/ .
RUN npm install && npm run build

# Step 2: run FastAPI, which also serves the built app
FROM python:3.12-slim
WORKDIR /app/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
COPY --from=web /web/dist /app/frontend/dist
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
