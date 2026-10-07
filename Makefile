.PHONY: check quality-check docker-up docker-down

outdated:
	@echo "Checking for outdated dependencies..."
	bun outdated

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

quality-check:
	@echo "Checking forbidden eslint-disable comments..."
	@if grep -RIn \
		--exclude-dir=node_modules \
		--exclude-dir=.next \
		--exclude-dir=coverage \
		--exclude-dir=playwright-report \
		--exclude-dir=test-results \
		--exclude-dir=.forgejo \
		--exclude-dir=.zcode \
		--exclude=Makefile \
		--exclude="*.yml" \
		--exclude="*.yaml" \
		--exclude="*.md" \
		"eslint-disable" .; then \
		echo "Forbidden eslint-disable comment found. Remove it or fix the code properly."; \
		exit 1; \
	fi
	@echo "Running quality checks..."
	bun run lint
	bun run format:check
	bun run typecheck
	bun run test
	bun run build
	bun audit --prod

docker-up:
	cd infra && make docker-up

docker-down:
	cd infra && make docker-down