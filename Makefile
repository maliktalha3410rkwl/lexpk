.PHONY: up down logs migrate seed test-backend test-frontend lint-backend lint-frontend

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f

migrate:
	docker compose exec api alembic upgrade head

seed:
	docker compose exec api python -m app.seed

test-backend:
	cd backend && pytest -v

test-frontend:
	cd frontend && npm test

lint-backend:
	cd backend && ruff check app tests && mypy app

lint-frontend:
	cd frontend && npm run lint && npm run typecheck
