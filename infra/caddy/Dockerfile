FROM caddy:2.11.9-alpine

# The Caddyfile is baked into the image so deployments never depend on
# bind-mounting a host file. File bind mounts break with remote Docker
# daemons (the mount source is resolved on the daemon host, where the
# workspace file does not exist), which is how the observability smoke
# test runs in CI.
COPY Caddyfile /etc/caddy/Caddyfile
