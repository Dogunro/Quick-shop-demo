FROM node:24-slim
WORKDIR /app
COPY . .
ENV PORT=3000
ENV QUICKSHOP_DATA_DIR=/app/data
EXPOSE 3000
CMD ["node","server.js"]
