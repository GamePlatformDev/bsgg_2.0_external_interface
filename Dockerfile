FROM public.ecr.aws/c0w8j6b7/bsgg-alpine-node:bsgg-alpine-node-18-alpine AS builder
WORKDIR /app
COPY ./package.json ./
COPY ./yarn.lock ./
RUN apk update && apk add --no-cache python3 make g++
RUN yarn install
COPY . .

RUN yarn build

FROM public.ecr.aws/c0w8j6b7/bsgg-alpine-node:bsgg-alpine-node-18-alpine
WORKDIR /app

RUN apk update && apk add --no-cache openssl

USER node

COPY --from=builder /app/ ./

EXPOSE 5000
CMD ["yarn", "start"]
