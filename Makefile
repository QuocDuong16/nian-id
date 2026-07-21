.PHONY: check docker-up docker-down

check:
	@echo "Running checks..."
	bun run lint
	bun run test
	bun run typecheck
	bun run format:check
	bun audit
	bun run build

docker-up:
	cd infra && make docker-up

docker-down:
	cd infra && make docker-down