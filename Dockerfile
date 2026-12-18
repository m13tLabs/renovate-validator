FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src
USER node
WORKDIR /work
ENTRYPOINT ["node", "/app/bin/renovate-validator.mjs"]
CMD ["--help"]
