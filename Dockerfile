# MarkDrawDown: the notes app and its MCP server. Notes live in /notes (mount a folder there).
#   docker run -p 4655:4655 -v "$PWD/notes:/notes" ghcr.io/msorkhpar/mark-draw-down
#   docker run -i --rm -v "$PWD/notes:/notes" ghcr.io/msorkhpar/mark-draw-down mcp
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
LABEL org.opencontainers.image.title="MarkDrawDown" \
      org.opencontainers.image.description="Markdown notes with code, math, diagrams, charts, slideshows and sketches" \
      org.opencontainers.image.source="https://github.com/msorkhpar/mark-draw-down" \
      org.opencontainers.image.licenses="MIT"
ENV NODE_ENV=production MDD_NOTES=/notes HOST=0.0.0.0 PORT=4655
WORKDIR /app
COPY --from=build --chown=root:root /app ./
RUN mkdir -p /notes && chown node:node /notes
USER node
VOLUME /notes
EXPOSE 4655
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" >/dev/null || exit 1
ENTRYPOINT ["node", "bin/markdrawdown.js"]
CMD ["serve"]
