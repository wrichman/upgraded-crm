# Deploying the CRM

The chat app and the CRM deploy on different paths.

Pushing the chat repo (`upgraded-chat-new`) to `main` deploys Labs, the inbox, and the enrich queue through Vercel. That push does not change the CRM.

The CRM runs in two places:

- Local: Docker on this Mac, project `upgraded-crm/upgraded-crm`, site at `http://localhost:3020`.
- Production: a DigitalOcean droplet. Compose lives in `/opt/twenty`. The server and worker use the image `upgraded-crm:brand`. The site serves `/opt/twenty/front`, not the copy baked into the image. The hostname is `CRM_HOST` (GitHub Actions secret `DROPLET_HOST`).

GitHub's existing `cd-deploy-main` workflow dispatches Twenty's own infra. It does not update this droplet. The droplet is too small to compile Twenty, so the frontend is built elsewhere and copied on.

## What a frontend deploy changes

`scripts/deploy-crm-front.sh` builds `packages/twenty-front` and copies that build into the running server. It restarts only the server container. Postgres, Redis, and the worker stay up. The database volume is not removed.

The server reads `index.html` once at startup, so a file copy without a restart still serves the old page. The script restarts the server and waits until `/healthz` returns 200.

Production keeps the previous frontend at `/opt/twenty/front.bak-<timestamp>`. If `/healthz` does not return 200, `scripts/install-crm-front.sh` copies that backup back into `/opt/twenty/front` and restarts the server before exiting.

Local compose must already bind-mount `./front` at `/app/packages/twenty-server/dist/front`. The deploy script does not edit `docker-compose.yml`; it fails if that mount is missing.

## Deploy from the CRM repo

```bash
./scripts/deploy-crm-front.sh local
CRM_HOST=your.droplet.host ./scripts/deploy-crm-front.sh production
CRM_HOST=your.droplet.host ./scripts/deploy-crm-front.sh both
```

`SKIP_BUILD=1` reuses `packages/twenty-front/build` when that directory is already the build you want. The script refuses a build that does not contain the fork marker `open-in-revenue-agent` (the Labs postMessage type, not UI copy).

Production requires `CRM_HOST` (no default). In GitHub Actions the host comes from `DROPLET_HOST` and the key from `CRM_SSH_KEY` (`DROPLET_SSH_KEY`).

## Continuous deploy

`.github/workflows/deploy-droplet.yaml` runs on every push to `main` that changes the frontend, these scripts, or the workflow. It also runs from the Actions tab via `workflow_dispatch`.

The repo needs two Actions secrets:

- `DROPLET_HOST` — the droplet hostname or IP
- `DROPLET_SSH_KEY` — the private key that logs in as `root` on that droplet

The workflow builds the frontend on GitHub and runs `./scripts/deploy-crm-front.sh production`. It does not deploy the laptop. Run the `local` target on the Mac when the local CRM should match.

## What this pipeline does not do

Server and database changes are not copied by this script. Shipping a new `upgraded-crm:brand` image is a separate step: build `linux/amd64` on a machine large enough to compile Twenty, `docker load` it on the droplet, then recreate only the server and worker:

```bash
docker build --platform linux/amd64 \
  -f packages/twenty-docker/twenty/Dockerfile \
  --target twenty -t upgraded-crm:brand .
docker save upgraded-crm:brand | gzip -1 | ssh root@"$CRM_HOST" 'gunzip | docker load'
ssh root@"$CRM_HOST" 'cd /opt/twenty && docker compose up -d --force-recreate --no-deps server worker'
```

`--no-deps` is required. A plain `docker compose up` can recreate the database. Do not run the official Twenty installer on the droplet. It replaces `upgraded-crm:brand`.

A new server image can run database migrations on startup. A frontend deploy does not.
