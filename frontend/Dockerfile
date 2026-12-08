FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN apk add --no-cache python3 py3-pillow && python3 scripts/optimize-wallet-images.py
ENV VITE_PREVIEW_MODE=true
ENV VITE_API_URL=/api/v1
RUN npm run build
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx","-g","daemon off;"]
