.DEFAULT_GOAL := help

.PHONY: help clean outdated format check quality-check audit docker-up docker-down

##@ Getting started
help: ## Show the documented Make targets
	@awk 'BEGIN { FS = ":.*##"; printf "Usage: make <target> [VAR=value...]\n" } /^##@/ { if (shown++) printf "\n"; printf "%s\n", substr($$0, 5); next } /^[a-zA-Z0-9_.-]+:.*##/ { printf "  \033[36m%-32s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

##@ Dependencies
outdated: ## List outdated Bun dependencies
	@echo "Checking for outdated dependencies..."
	bun outdated

##@ Quality checks
format: ## Format project sources
	@echo "Running format..."
	bun run format

check: ## Run lint, tests, typecheck, format, audit, and build
	@echo "Running checks..."
	bun run lint
	bun run test
	bun run typecheck
	bun run format:check
	bun audit --prod
	bun run build

quality-check: ## Run the CI quality checks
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

##@ Docker
docker-up: ## Build and start local Docker services
	cd infra && make docker-up

docker-down: ## Stop local Docker services
	cd infra && make docker-down

##@ Security audit
audit: ## Scan dependencies for known vulnerabilities
	bun audit --prod

##@ Cleanup
clean: ## Remove local build and test outputs
	rm -rf .next coverage playwright-report test-results
	rm -f -- *.tsbuildinfo
