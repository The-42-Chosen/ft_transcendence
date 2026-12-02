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

# TEMPORARY BUILD_SERVICES FOR ERROR MESSAGES
BUILD_SERVICES := postgres prisma-migrate nginx tor next realtime ia

# TEMPORARY PRINT MY MESSAGES FOR DISCOVERING ISSUES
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
        crisis crisis-restore kibana_encryption_key tor-url rate
