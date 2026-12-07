#!/bin/sh
# Choisit le certificat TLS servi par nginx (lu par default.conf.template) :
#   - Let's Encrypt si certbot en a obtenu un pour $DOMAIN (make deploy-light)
#   - sinon le certificat auto-signe genere au build de l'image
set -eu

active=/etc/nginx/certs/active
live="/etc/letsencrypt/live/${DOMAIN:-}"
mkdir -p "$active"

if [ -n "${DOMAIN:-}" ] && [ -s "$live/fullchain.pem" ] && [ -s "$live/privkey.pem" ]; then
    ln -sfn "$live/fullchain.pem" "$active/cert.pem"
    ln -sfn "$live/privkey.pem"   "$active/key.pem"
    echo "15-certs.sh: certificat Let's Encrypt pour $DOMAIN"
    # certbot renouvelle le certificat dans le volume : nginx le relit a
    # chaque reload, on en fait un toutes les 12 h
    (while :; do sleep 12h; nginx -s reload; done) &
else
    ln -sfn /etc/nginx/certs/selfsigned/cert.pem "$active/cert.pem"
    ln -sfn /etc/nginx/certs/selfsigned/key.pem  "$active/key.pem"
    echo "15-certs.sh: certificat auto-signe"
fi
