FROM public.ecr.aws/c0w8j6b7/bsgg-alpine-node:20.16.0-alpine AS builder
WORKDIR /app
COPY ./package.json ./
COPY ./yarn.lock ./
RUN apk update && apk add --no-cache python3 make g++
RUN yarn install && yarn fix:vulnerabilities
COPY . .

RUN yarn build

FROM public.ecr.aws/c0w8j6b7/bsgg-alpine-node:20.16.0-alpine
WORKDIR /app

USER node

COPY --from=builder /app/ ./

EXPOSE 5000
CMD ["yarn", "start"]
