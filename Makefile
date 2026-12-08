MAKEFLAGS += --no-print-directory
.SILENT:
#################################################################
##################### PODMAN DOCKER COMPABILITY #################
#################################################################

COMPOSE_FILE := docker-compose.yml
PROJECT      := transcendence

# podman-compose --in-pod=false : chaque service tourne dans son propre
# conteneur sur le reseau bridge partage (modele docker)
COMPOSE := podman-compose --in-pod=false
DC      := $(COMPOSE) -p $(PROJECT) -f $(COMPOSE_FILE)

#################################################################
################ PREPARATION  FOR STORAGE #######################
#################################################################
 
NEXT_DEV_PORT ?= $(or $(shell sed -n 's/^NEXT_DEV_PORT=//p' .env 2>/dev/null),3000)
NGINX_SSL_PORT ?= $(or $(shell sed -n 's/^NGINX_SSL_PORT=//p' .env 2>/dev/null),8443)
SERVER_IP ?= $(or $(shell ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<NF;i++) if($$i=="src") {print $$(i+1); exit}}'),127.0.0.1)
export SERVER_IP
SERVER_HOST ?= $(or $(shell hostname -f 2>/dev/null),localhost)
export SERVER_HOST

UID   := $(shell id -u)
LOGIN := $(shell id -un)

STORE := $(strip $(if $(wildcard /goinfre/$(LOGIN)/.),\
           /goinfre/$(LOGIN)/containers,\
           $(HOME)/.local/share/containers/storage))

STORAGE_CONF := $(CURDIR)/.podman/storage.conf
export CONTAINERS_STORAGE_CONF := $(STORAGE_CONF)

#################################################################
##################### RULES #####################################
#################################################################

NEXT_RECREATE = podman rm -f -i --depend next && podman rm -f -i next && \
                $(DC) up -d --no-deps next nginx nginx-exporter tor

all:
	@$(MAKE) up

check_env:
	@test -f .env || { echo -e "\033[1;101mErreur : File .env missing\033[0m"; exit 1; } 
	@missing=$$(sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p' .env.example | while read k; do grep -q "^$$k=" .env || echo $$k; done); \
        [ -z "$$missing" ] || { echo -e "\033[1;101mErreur : variables manquantes dans .env : $$missing\033[0m"; exit 1; }

auth_secret: check_env
	@current=$$(sed -n 's/^AUTH_SECRET=//p' .env | sed 's/^"\(.*\)"$$/\1/'); \
	if [ -z "$$current" ] || [ "$$current" = "replace-with-a-random-secret" ]; then \
		secret=$$(head -c 32 /dev/urandom | base64 | tr -d '\n'); \
		sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=\"$$secret\"|" .env; \
		printf '\033[1;102mAUTH_SECRET genere dans .env\033[0m\n'; \
	fi

kibana_encryption_key: check_env
	@current=$$(sed -n 's/^KIBANA_ENCRYPTION_KEY=//p' .env | sed 's/[[:space:]]*#.*$$//; s/^"\(.*\)"$$/\1/'); \
	if [ -z "$$current" ] || [ "$$current" = "changeme_changeme_changeme_change" ]; then \
		secret=$$(head -c 32 /dev/urandom | base64 | tr -d '\n'); \
		sed -i "s|^KIBANA_ENCRYPTION_KEY=.*|KIBANA_ENCRYPTION_KEY=\"$$secret\"|" .env; \
		printf '\033[1;102mKIBANA_ENCRYPTION_KEY genere dans .env\033[0m\n'; \
	fi

storage:
	@mkdir -p $(dir $(STORAGE_CONF)) $(STORE)
	@printf '[storage]\ndriver = "overlay"\nrunroot = "/run/user/%s"\ngraphroot = "%s"\n' \
		'$(UID)' '$(STORE)' > $(STORAGE_CONF)
	@systemctl --user enable --now podman.socket 2>/dev/null || true # necessary for cadvisor


# pull (reseau) et build (CPU) en parallele via make -j2 : les images
# distantes (ELK, Prometheus...) se telechargent pendant que next se compile.
up: check_env auth_secret kibana_encryption_key storage
	@$(MAKE) --no-print-directory -j2 pull build
	@if [ -n "$$(podman ps -aq -f name='^next$$')" ] && \
	   [ "$$(podman inspect -f '{{.Image}}' next)" != "$$(podman image inspect -f '{{.Id}}' $(PROJECT)_next)" ]; then \
		echo "Next image has changed : container recreated"; \
		$(NEXT_RECREATE); \
	fi
	$(DC) up -d --remove-orphans
	@printf '\e[1;42mPublic IP: https://%b:%s\e[m\n' '$(SERVER_IP)' '$(NGINX_SSL_PORT)'
	@$(MAKE) tor-url

tor-url: storage
	@i=0; \
	while [ $$i -lt 20 ]; do \
		if podman exec tor test -s /var/lib/tor/hidden_service/hostname 2>/dev/null; then \
			break; \
		fi; \
		sleep 1; \
		i=$$((i + 1)); \
	done; \
	onion=$$(podman exec tor cat /var/lib/tor/hidden_service/hostname 2>/dev/null); \
	if [ -n "$$onion" ]; then \
		printf '\e[1;42mTor Onion: https://%s\e[m\n' "$$onion"; \
		podman exec tor qrencode -t ANSIUTF8 -m 2 "https://$$onion" 2>/dev/null || true; \
	else \
		printf '\033[1;101mErreur : adresse .onion introuvable\033[0m\n'; \
	fi

down: storage
	$(DC) down --remove-orphans

re: fclean up

BUILD_SERVICES := postgres prisma-migrate nginx tor next realtime ia

build: storage
	$(DC) build || { \
		missing=$$(for s in $(BUILD_SERVICES); do \
			podman image exists $(PROJECT)_$$s || printf '%s ' $$s; done); \
		printf '\033[1;43mBuild echoue (reseau ?)%s : seconde passe dans 5 s, image par image\033[0m\n' \
			"$${missing:+ - image(s) non construite(s) : $${missing% }}"; \
		sleep 5; \
		for s in $(BUILD_SERVICES); do \
			$(DC) build $$s || { \
				printf '\033[1;101mErreur : build de l image "%s" en echec, voir les lignes juste au-dessus\033[0m\n' "$$s"; \
				exit 1; \
			}; \
		done; \
	}

pull: storage
	$(DC) pull

logs: storage
	$(DC) logs -f --tail=200

ps: storage
	$(DC) ps

#################################################################
##################### APPLICATION NEXT ##########################
#################################################################

# Use `make dev` to lauch the front end without passing throught Nginx and with auto-update on
# (change the static website, it will be update without compiling again)
dev: check_env auth_secret storage
	$(DC) --profile dev build realtime next-dev
	podman rm -f -i next-dev
	@# volumes recreated
	podman volume rm -f $(PROJECT)_next_dev_node_modules
	$(DC) -f docker-compose.dev.yml --profile dev up -d postgres realtime next-dev

	@echo "Waiting for PostgreSQL..."
	@until $(DC) exec -T postgres pg_isready -U transcendence -d transcendence >/dev/null 2>&1; do \
		sleep 1; \
	done

	podman exec next-dev pnpm prisma db migrate

	@echo -e "\033[1;102mMode developpement : http://localhost:$(NEXT_DEV_PORT)\033[0m"


dev-logs: storage
	$(DC) --profile dev logs -f --tail=200 next-dev

dev-down: storage
	podman rm -f -i next-dev

next-reload: storage
	$(DC) build next
	$(NEXT_RECREATE)

next-shell: storage
	$(DC) exec next sh

next-logs: storage
	$(DC) logs -f --tail=200 next

clean: down

fclean: storage
	-$(DC) --profile dev down -v --rmi all --remove-orphans
	-podman rm -f next-dev 2>/dev/null
	-podman image prune -a -f
	rm -rf docker/next/public/uploads/avatars/*
	-sed -i 's|^AUTH_SECRET=.*|AUTH_SECRET="replace-with-a-random-secret"|' .env 2>/dev/null

info: storage
	@echo "store   : $(STORE)"
	@podman info --format 'graphroot: {{.Store.GraphRoot}}{{"\n"}}volumes  : {{.Store.VolumePath}}'

#################################################################
##################### DEPLOY (VPS OVH, synclues.com) ############
#################################################################
#
#   make deploy-setup   une seule fois sur le serveur (sudo) : ports 80/443
#                       en rootless, demarrage au boot, pare-feu, swap
#   make deploy-light   build + lancement du site SANS ELK / Kibana /
#                       Prometheus / Grafana / mailpit / exporters (4 Go de RAM),
#                       sur les ports 80/443, avec certificat Let's Encrypt.
#                       Relancer apres chaque git pull pour mettre a jour.
#   make cert           (re)demande le certificat Let's Encrypt
#                       CERT_STAGING=1 : serveur de test de Let's Encrypt
#
# Variables lues dans .env (facultatives) : DOMAIN, LETSENCRYPT_EMAIL

env_value = $(shell sed -n 's/^$(1)=//p' .env 2>/dev/null | sed 's/[[:space:]]*#.*$$//; s/^"\(.*\)"$$/\1/' | tail -n 1)

DOMAIN            ?= $(or $(call env_value,DOMAIN),synclues.com)
export DOMAIN
LETSENCRYPT_EMAIL ?= $(call env_value,LETSENCRYPT_EMAIL)
CERT_STAGING      ?=

DEPLOY_HTTP_PORT  ?= 80
DEPLOY_HTTPS_PORT ?= 443

# Ce qui tourne en mode leger (dependances comprises)
LIGHT_SERVICES := postgres prisma-migrate next realtime ia nginx tor certbot
LIGHT_BUILD    := postgres prisma-migrate nginx tor next realtime ia

DC_LIGHT := NGINX_PORT=$(DEPLOY_HTTP_PORT) NGINX_SSL_PORT=$(DEPLOY_HTTPS_PORT) \
            $(DC) --profile deploy

deploy-light: check_env auth_secret storage secrets deploy-check
	@printf '\033[1;44mDeploiement leger de %s (sans ELK / Grafana / Prometheus)\033[0m\n' '$(DOMAIN)'
	@# un `make up` complet a pu tourner avant : on libere sa RAM
	@for s in $$($(DC_LIGHT) config --services 2>/dev/null); do \
		case " $(LIGHT_SERVICES) " in *" $$s "*) ;; *) podman rm -f -i --depend "$$s" >/dev/null ;; esac; \
	done
	$(DC_LIGHT) build $(LIGHT_BUILD) || { \
		printf '\033[1;43mBuild echoue (reseau ?) : seconde passe dans 5 s, image par image\033[0m\n'; \
		sleep 5; \
		for s in $(LIGHT_BUILD); do $(DC_LIGHT) build $$s || exit 1; done; \
	}
	$(DC_LIGHT) pull certbot
	@# recree les conteneurs : nouvelles images et ports 80/443 pris en compte
	$(DC_LIGHT) up -d --force-recreate $(LIGHT_SERVICES)
	@# next ne doit pas tourner sur une base non migree
	@i=0; until [ "$$(podman inspect -f '{{.State.Status}}' prisma-migrate 2>/dev/null)" = exited ] || [ $$i -ge 90 ]; do \
		sleep 2; i=$$((i + 1)); \
	done; \
	if [ "$$(podman inspect -f '{{.State.Status}}/{{.State.ExitCode}}' prisma-migrate 2>/dev/null)" != exited/0 ]; then \
		podman logs --tail 3 prisma-migrate; \
		printf '\033[1;101mErreur : migration de la base en echec. Si le message parle de "password authentication failed", POSTGRES_PASSWORD a change depuis la creation du volume postgres_data\033[0m\n'; \
		exit 1; \
	fi
	@podman image prune -f >/dev/null
	@if podman exec certbot test -s "/etc/letsencrypt/live/$(DOMAIN)/fullchain.pem" 2>/dev/null; then \
		printf '\033[1;42mCertificat Let'\''s Encrypt deja present pour %s\033[0m\n' '$(DOMAIN)'; \
	else \
		$(MAKE) cert || printf '\033[1;43mSite servi avec un certificat auto-signe : corrige le probleme ci-dessus puis lance make cert\033[0m\n'; \
	fi
	@printf '\033[1;42mSite en ligne : https://%s\033[0m\n' '$(DOMAIN)'
	@$(MAKE) tor-url

# Remplace dans .env chaque mot de passe encore a sa valeur par defaut par une
# valeur aleatoire. Les mots de passe postgres ne sont pas touches si la base
# existe deja : elle a ete creee avec l'ancien, deploy-check bloquera alors.
SECRET_KEYS := POSTGRES_PASSWORD POSTGRES_MONITORING_PASSWORD GRAFANA_ADMIN_PASSWORD \
               ELASTIC_PASSWORD KIBANA_SYSTEM_PASSWORD KIBANA_USER_PASSWORD \
               LOGSTASH_INTERNAL_PASSWORD ES_MONITORING_PASSWORD \
               KIBANA_ENCRYPTION_KEY MAILPIT_UI_PASSWORD

secrets: check_env storage
	@db=$$(podman volume exists $(PROJECT)_postgres_data 2>/dev/null && echo 1); \
	for k in $(SECRET_KEYS); do \
		v=$$(sed -n "s/^$$k=//p" .env | sed 's/[[:space:]]*#.*$$//; s/^"\(.*\)"$$/\1/'); \
		case "$$v" in ""|changeme|change_me|changeme_changeme_changeme_change) ;; *) continue ;; esac; \
		case "$$k" in POSTGRES_*) [ -n "$$db" ] && continue ;; esac; \
		new=$$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n'); \
		sed -i "s|^$$k=.*|$$k=$$new|" .env; \
		printf '\033[1;102m%s genere dans .env\033[0m\n' "$$k"; \
	done

# Verifications avant de mettre le site en ligne
deploy-check:
	@for k in POSTGRES_PASSWORD POSTGRES_MONITORING_PASSWORD; do \
		v=$$(sed -n "s/^$$k=//p" .env | sed 's/^"\(.*\)"$$/\1/'); \
		case "$$v" in ""|changeme|change_me) \
			printf '\033[1;101mErreur : %s a encore sa valeur par defaut dans .env\033[0m\n' "$$k"; exit 1;; \
		esac; \
	done
	@if [ $(DEPLOY_HTTP_PORT) -lt 1024 ]; then \
		start=$$(sysctl -n net.ipv4.ip_unprivileged_port_start 2>/dev/null || echo 1024); \
		if [ "$$start" -gt $(DEPLOY_HTTP_PORT) ]; then \
			printf '\033[1;101mErreur : podman rootless ne peut pas ecouter sur le port %s : lance make deploy-setup\033[0m\n' '$(DEPLOY_HTTP_PORT)'; \
			exit 1; \
		fi; \
	fi
	@total=$$(awk '/^(MemTotal|SwapTotal):/ {s += $$2} END {print int(s / 1024)}' /proc/meminfo 2>/dev/null || echo 0); \
	if [ "$$total" -lt 5500 ]; then \
		printf '\033[1;43mAttention : RAM + swap = %s Mo, le build de Next peut manquer de memoire (make deploy-setup ajoute 2 Go de swap)\033[0m\n' "$$total"; \
	fi

# Certificat Let's Encrypt (defi HTTP-01 servi par nginx sur le port 80).
# www.$(DOMAIN) n'est ajoute que s'il a un enregistrement DNS.
cert: storage
	@podman container exists certbot && podman container exists nginx || { \
		printf '\033[1;101mErreur : certbot ou nginx ne tourne pas, lance make deploy-light\033[0m\n'; exit 1; }
	@ip=$$(getent ahostsv4 '$(DOMAIN)' | awk 'NR == 1 {print $$1}'); \
	if [ -z "$$ip" ]; then \
		printf '\033[1;101mErreur : %s ne resout pas (enregistrement A manquant dans la zone DNS ?)\033[0m\n' '$(DOMAIN)'; exit 1; \
	fi; \
	if ! ip -4 -o addr show 2>/dev/null | grep -q " $$ip/"; then \
		printf '\033[1;43mAttention : %s pointe vers %s, qui n est pas une adresse de ce serveur\033[0m\n' '$(DOMAIN)' "$$ip"; \
	fi; \
	doms="-d $(DOMAIN)"; \
	getent hosts 'www.$(DOMAIN)' >/dev/null && doms="$$doms -d www.$(DOMAIN)"; \
	if [ -n '$(LETSENCRYPT_EMAIL)' ]; then \
		case '$(LETSENCRYPT_EMAIL)' in ?*@?*.?*) ;; *) \
			printf '\033[1;101mErreur : LETSENCRYPT_EMAIL="%s" n est pas une adresse email complete (ex. contact@$(DOMAIN))\033[0m\n' '$(LETSENCRYPT_EMAIL)'; exit 1;; \
		esac; \
		mail="--email $(LETSENCRYPT_EMAIL)"; \
	else mail="--register-unsafely-without-email"; fi; \
	echo "certbot certonly $$doms"; \
	podman exec certbot certbot certonly --webroot -w /var/www/certbot \
		$$doms $$mail --agree-tos --non-interactive --keep-until-expiring \
		--cert-name '$(DOMAIN)' $(if $(CERT_STAGING),--staging) || exit 1
	@# 15-certs.sh rebranche nginx sur le nouveau certificat au demarrage.
	@# Pas de `podman restart` : il refuse car nginx depend (via next) de
	@# prisma-migrate, arrete par conception ; `start` relance les dependances.
	podman stop nginx >/dev/null && podman start nginx >/dev/null
	@printf '\033[1;42mCertificat Let'\''s Encrypt installe pour %s\033[0m\n' '$(DOMAIN)'

# Preparation unique du serveur (demande sudo)
deploy-setup:
	@command -v podman >/dev/null && command -v podman-compose >/dev/null || { \
		echo "Installation de podman et podman-compose"; \
		if command -v apt-get >/dev/null; then sudo apt-get update && sudo apt-get install -y podman podman-compose make git; \
		elif command -v dnf >/dev/null; then sudo dnf install -y podman podman-compose make git; \
		else printf '\033[1;101mErreur : installe podman et podman-compose a la main\033[0m\n'; exit 1; fi; \
	}
	@echo "Ports 80/443 autorises pour podman rootless"
	echo 'net.ipv4.ip_unprivileged_port_start=$(DEPLOY_HTTP_PORT)' | sudo tee /etc/sysctl.d/99-synclues-ports.conf >/dev/null
	sudo sysctl -q -w net.ipv4.ip_unprivileged_port_start=$(DEPLOY_HTTP_PORT)
	@echo "Conteneurs relances au demarrage du serveur"
	sudo loginctl enable-linger $(LOGIN)
	-systemctl --user enable --now podman-restart.service
	@if command -v firewall-cmd >/dev/null && sudo firewall-cmd --state >/dev/null 2>&1; then \
		echo "Pare-feu (firewalld) : ouverture de http et https"; \
		sudo firewall-cmd -q --permanent --add-service=http --add-service=https && sudo firewall-cmd -q --reload; \
	elif command -v ufw >/dev/null && sudo ufw status | grep -q '^Status: active'; then \
		echo "Pare-feu (ufw) : ouverture de 80 et 443"; \
		sudo ufw allow 80/tcp && sudo ufw allow 443/tcp; \
	fi
	@if [ "$$(awk '/^SwapTotal:/ {print $$2}' /proc/meminfo)" = 0 ]; then \
		echo "Ajout de 2 Go de swap (/swapfile)"; \
		sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && \
		sudo mkswap /swapfile >/dev/null && sudo swapon /swapfile && \
		{ grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null; }; \
	fi
	@printf '\033[1;42mServeur pret : make deploy-light\033[0m\n'

#################################################################
##################### CRISIS ####################################
#################################################################

# Coupe un service, montre que Prometheus le voit down, puis le relance.
#
#   make crisis                 chaque service, un par un
#   make crisis S=next          next seulement (next kibana grafana ia postgres)
#   make crisis S="ia kibana"   plusieurs
#   make crisis S=postgres ALERT=1   garde coupe jusqu'a l'alerte "firing" (1-2 min)
#   make crisis-restore         relance tout service reste coupe

S ?=
ALERT ?= 0

crisis: check_env storage
	@ALERT=$(ALERT) bash crisis/outage.sh $(S)

# nginx memorise l'IP de ses upstreams : reload apres toute relance
crisis-restore: storage
	podman start next kibana grafana ia postgres
	podman exec nginx nginx -s reload

##################### PRISMA ##########################

prisma-emit:
	podman exec next-dev pnpm prisma contract emit

prisma-migrate:
	podman exec next-dev pnpm prisma migration plan
	podman exec next-dev pnpm prisma db migrate

prisma-status:
	podman exec next-dev pnpm prisma migration status

prisma: prisma-emit prisma-migrate


# TEMPORARY TO CHECK THE DOCKER HUB LIMITS
rate:
	@T=$$(curl -s --max-time 15 "https://auth.docker.io/token?service=registry.docker.io&scope=repository:ratelimitpreview/test:pull" \
		| sed -n 's/.*"token":"\([^"]*\)".*/\1/p'); \
	[ -n "$$T" ] || { printf '\033[1;101mErreur : jeton Docker Hub non obtenu (reseau ?)\033[0m\n'; exit 1; }; \
	H=$$(curl -s --max-time 15 --head -H "Authorization: Bearer $$T" \
		https://registry-1.docker.io/v2/ratelimitpreview/test/manifests/latest); \
	limit=$$(printf '%s' "$$H" | tr -d '\r' | sed -n 's/^ratelimit-limit: \([0-9]*\).*/\1/p'); \
	left=$$(printf '%s' "$$H" | tr -d '\r' | sed -n 's/^ratelimit-remaining: \([0-9]*\).*/\1/p'); \
	ip=$$(printf '%s' "$$H" | tr -d '\r' | sed -n 's/^docker-ratelimit-source: //p'); \
	[ -n "$$left" ] || { printf '\033[1;101mErreur : pas d en-tete ratelimit dans la reponse de Docker Hub\033[0m\n'; exit 1; }; \
	printf '\033[1;42mDocker Hub : %s telechargements restants sur %s par heure (IP %s)\033[0m\n' "$$left" "$$limit" "$$ip"

.PHONY: storage check_env auth_secret up down re build pull logs ps clean fclean info \
        next-shell next-logs dev dev-logs dev-down next-reload \
        crisis crisis-restore kibana_encryption_key tor-url rate \
        deploy-light deploy-check deploy-setup cert secrets
