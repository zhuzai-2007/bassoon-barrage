FROM node:24-alpine AS build
WORKDIR /game
COPY package*.json ./
RUN --mount=type=secret,id=ca,target=/ca.pem if [ -f /ca.pem ]; then export NODE_EXTRA_CA_CERTS=/ca.pem; fi && npm ci --no-audit
COPY public public
RUN npm run build && npm prune --omit=dev --offline
FROM node:24-alpine
WORKDIR /game
COPY --from=build --chown=node:node /game /game
COPY --chown=node:node server.js ./
USER node
ENV PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1))"
CMD ["node","server.js"]
