.PHONY: docker-up docker-down docker-logs smoke help

docker-up:
	docker compose -f compose.prod.yml --env-file .env.production up -d --build --force-recreate

docker-down:
	docker compose -f compose.prod.yml --env-file .env.production down

docker-logs:
	docker compose -f compose.prod.yml --env-file .env.production logs -f

smoke:
	./smoke-observability.sh

help:
	@echo "Usage: make [target]"
	@echo "Targets:"
	@echo "  docker-up     Start the Docker containers"
	@echo "  docker-down   Stop the Docker containers"
	@echo "  smoke         Verify /metrics is private (public 404, internal 200)"