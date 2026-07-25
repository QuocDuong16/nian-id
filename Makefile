.PHONY: check docker-up docker-down

format:
	@echo "Running format..."
	bun run format

check:
	@echo "Running checks..."
	bun run lint
	bun run test
	bun run typecheck
	bun run format:check
	bun audit --prod
	bun run build

docker-up:
	cd infra && make docker-up

docker-down:
	cd infra && make docker-down