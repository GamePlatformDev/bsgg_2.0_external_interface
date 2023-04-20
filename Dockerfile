FROM node:18-alpine AS builder
WORKDIR /app
COPY ./package.json ./
COPY ./yarn.lock ./
RUN yarn install
COPY . .

RUN yarn build

FROM node:18-alpine
WORKDIR /app

USER node

COPY --from=builder /app/ ./

EXPOSE 5000
CMD ["yarn", "start"]
