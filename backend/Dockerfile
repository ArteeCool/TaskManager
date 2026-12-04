FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm install -g tsx@4 && npm cache clean --force

COPY . .

EXPOSE 5678

CMD ["tsx", "src/server.ts"]
