# TeleMedia

Password-protected dashboard to browse media in selected Telegram chats and download it to the server, where Jellyfin streams it.

```
browser → web (nginx + React) → api (FastAPI + Telethon + download worker) → postgres
                                      ↓ writes
                       MEDIA_HOST_DIR (host folder) ← jellyfin (read-only)
```

| Path | What |
|---|---|
| `backend/app/<feature>/` | `auth`, `settings`, `telegram`, `chats`, `downloads` – each with its models / router / service |
| `backend/app/downloads/worker.py` | Background download service (queue in Postgres, N parallel downloads, restart-safe) |
| `frontend/src/components/shared/` | Reused UI pieces (media grid/card/thumb, field, pager, alerts) |
| `frontend/src/features/<feature>/` | Screens + data hooks per feature |

## One-time VM setup

```bash
ssh ubuntu@<vm>
git clone <this repo> ~/telemedia      # private repo: add a deploy key on the VM first
cd ~/telemedia
mkdir -p media/videos                  # owned by ubuntu (uid 1001), not root
cp .env.example .env && nano .env      # set ADMIN_PASSWORD, POSTGRES_PASSWORD, PUID/PGID (`id -u`/`id -g`)
docker compose up -d --build
```

- App: `http://<vm>:8080`, Jellyfin: `http://<vm>:8096`. Open those ports in the Oracle security list, or point cloudflared at them instead.
- Behind HTTPS, set `COOKIE_SECURE=true`.
- First run: in Jellyfin add a library on `/media`; in TeleMedia go to Settings → Telegram, enter API id/hash, then log in with phone + code.
- Optional: create a Jellyfin API key and set `JELLYFIN_API_KEY` so new downloads show up immediately.

## CI/CD

Every push to `main` runs the backend tests, then SSHes to the VM and runs `git pull && docker compose up -d --build`.
Repository secrets: `SSH_HOST`, `SSH_USER`, `SSH_KEY` (private key), `SSH_KNOWN_HOSTS` (`ssh-keyscan <vm-ip>`).

## Local development

```bash
# backend (needs a Postgres; DATABASE_URL=postgresql+asyncpg://...)
cd backend && python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/alembic upgrade head && .venv/bin/uvicorn app.main:app --reload
.venv/bin/python -m pytest -q          # critical tests: auth + download worker

# frontend (proxies /api to :8000)
cd frontend && npm install && npm run dev
```
