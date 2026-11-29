set shell := ["bash", "-uc"]

[no-cd]
dev:
    docker compose -f docker-compose.dev.yml up --build

[no-cd]
tests:
    docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from unit unit
