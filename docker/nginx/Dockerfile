FROM docker.io/library/nginx:alpine

RUN n=1; until apk add --no-cache openssl; do \
        [ "$n" -ge 3 ] && exit 1; \
        echo "apk : tentative $n/3 echouee, nouvelle tentative dans 5 s"; \
        n=$((n+1)); sleep 5; \
    done && \
    mkdir -p /etc/nginx/certs/selfsigned /etc/nginx/certs/active /var/www/certbot && \
    openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
        -keyout /etc/nginx/certs/selfsigned/key.pem \
        -out    /etc/nginx/certs/selfsigned/cert.pem \
        -subj   "/C=FR/ST=IDF/L=Paris/O=SynClues/OU=SynClues/CN=localhost" \
        -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
        -addext "basicConstraints=critical,CA:FALSE" \
        -addext "keyUsage=critical,digitalSignature,keyEncipherment" \
        -addext "extendedKeyUsage=serverAuth" && \
    chmod 600 /etc/nginx/certs/selfsigned/key.pem && \
    apk del openssl

# Execute par /docker-entrypoint.sh avant l'envsubst des templates
COPY --chmod=755 15-certs.sh /docker-entrypoint.d/15-certs.sh

EXPOSE 80 443 8444
