FROM alpine:3.24

RUN n=1; until apk add --no-cache tor libqrencode-tools; do \
	[ "$n" -ge 3 ] && exit 1; \
        echo "apk : tentative $n/3 echouee, nouvelle tentative dans 5 s"; \
        n=$((n+1)); sleep 5; \
	done && \
	mkdir -p /var/lib/tor/hidden_service && \
	chown -R tor:tor /var/lib/tor && \
	chmod 700 /var/lib/tor/hidden_service


COPY torrc /etc/tor/torrc

USER tor

CMD ["tor", "-f", "/etc/tor/torrc"]
