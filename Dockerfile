FROM node:22-alpine

WORKDIR /app

COPY package.json server.js ./
COPY scripts ./scripts
COPY site ./site
COPY база_знаний ./база_знаний

RUN npm run build && rm -rf site база_знаний && mkdir -p /app/data && chown -R node:node /app

USER node

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV DB_PATH=/app/data/app.sqlite

EXPOSE 3000

CMD ["node", "server.js"]
