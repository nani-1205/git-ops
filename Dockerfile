# ── Stage 1: Build Angular Frontend ──────────────────────────────────────────
FROM node:22-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ── Stage 2: Build Go Backend ────────────────────────────────────────────────
FROM golang:1.27-alpine AS builder

WORKDIR /app

# Install git (required by some Go modules during download)
RUN apk add --no-cache git

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o gitlab-scan ./cmd/server

# ── Stage 3: Runtime ─────────────────────────────────────────────────────────
FROM alpine:3.21

RUN apk add --no-cache ca-certificates tzdata

WORKDIR /app

# Copy the pre-built Go binary
COPY --from=builder /app/gitlab-scan .

# Copy legacy static assets and templates
COPY --from=builder /app/web ./web

# Copy compiled Angular production build
COPY --from=frontend-builder /app/frontend/dist/frontend/browser ./frontend/dist/frontend/browser

EXPOSE 5050

CMD ["./gitlab-scan"]
