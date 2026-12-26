#!/bin/bash
# Adds the /api/pay/ block to the Foodio nginx site (backs up first, restores the old file if nginx rejects the new one).
set -e
F=/etc/nginx/sites-available/foodio
cp "$F" /root/nginx-foodio.before-pay.bak
python3 - <<'PY'
p = '/etc/nginx/sites-available/foodio'
s = open(p).read()
if 'api/pay' not in s:
    zone = 'limit_req_zone $binary_remote_addr zone=foodio_pay:10m rate=30r/m;\n'
    block = '''location /api/pay/ {
        limit_req zone=foodio_pay burst=15 nodelay;
        client_max_body_size 64k;
        proxy_pass http://127.0.0.1:3101;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
    }

    '''
    s = zone + s.replace('location / {', block + 'location / {', 1)
    open(p, 'w').write(s)
PY
if nginx -t; then systemctl reload nginx && echo "nginx updated"; else cp /root/nginx-foodio.before-pay.bak "$F"; echo "nginx test failed, old file restored"; fi
