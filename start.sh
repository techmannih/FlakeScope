#!/bin/sh
set -eu
cd "$(dirname "$0")"

if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
fi
.venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
(cd web && { [ -d node_modules ] || npm ci; } && npm run build)
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo
echo 'Open http://127.0.0.1:8173'
exec .venv/bin/python manage.py runserver 127.0.0.1:8173 --noreload
