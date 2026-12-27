FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PUBLIC_DEMO=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt "gunicorn>=23,<27"
COPY api ./api
COPY scope ./scope
COPY manage.py .
COPY --from=ui /ui/dist ./web/dist
RUN python manage.py migrate --noinput && python manage.py seed_demo
EXPOSE 80
CMD ["sh","-c","exec gunicorn scope.wsgi:application --bind 0.0.0.0:${PORT:-80} --threads 4"]
