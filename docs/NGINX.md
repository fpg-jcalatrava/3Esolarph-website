# Nginx integration (example only)

Do not overwrite existing host configuration or run Certbot automatically. A host HTTPS server block may proxy to `http://127.0.0.1:3000` with `proxy_set_header Host $host`, `proxy_set_header X-Forwarded-Proto $scheme`, and appropriately configured trusted client IP handling. Review request limits, timeouts and certificate configuration with the existing host setup. Validate any manual change with `nginx -t`, then `systemctl reload nginx`, and check `curl -I https://3esolarph.com`. Keep a copy of the previous configuration for rollback.
