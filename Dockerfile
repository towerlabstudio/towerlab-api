FROM node:24-alpine

WORKDIR /app

COPY package*.json ./

COPY src/server.js ./server.js

ENV NODE_ENV=production
ENV PORT=3000
ENV VERSION_PATH=/app/data/version.json

EXPOSE 3000

CMD ["node", "server.js"]