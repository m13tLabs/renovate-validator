FROM node:26-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src
USER 1000:1000
WORKDIR /work
ENTRYPOINT ["node", "/app/bin/renovate-validator.mjs"]
CMD ["--help"]
