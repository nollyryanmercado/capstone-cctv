#!/bin/bash
# GuardianEye Docker Deployment Script
# Quick deployment automation

set -e

echo "=========================================="
echo "GuardianEye CCTV - Docker Deployment"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    echo "Please install Docker: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed${NC}"
    echo "Please install Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi

echo -e "${GREEN}✅ Docker and Docker Compose are installed${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  .env file not found${NC}"
    echo "Creating .env from .env.example..."
    cp .env.example .env
    
    # Generate random token
    RANDOM_TOKEN=$(openssl rand -hex 32)
    sed -i "s/your-secret-token-change-this-in-production/$RANDOM_TOKEN/" .env
    
    echo -e "${GREEN}✅ .env file created with random token${NC}"
    echo -e "${YELLOW}⚠️  Please review and update .env file with your settings${NC}"
fi

# Create necessary directories
echo "Creating directories..."
mkdir -p recordings api/known_faces api/registered_photos logs

# Make entrypoint executable
if [ -f docker-entrypoint.sh ]; then
    chmod +x docker-entrypoint.sh
fi

# Ask for deployment type
echo ""
echo "Select deployment type:"
echo "1) Development (docker-compose.yml)"
echo "2) Production (docker-compose.production.yml)"
echo "3) Production with monitoring (includes Prometheus & Grafana)"
read -p "Enter choice [1-3]: " choice

case $choice in
    1)
        COMPOSE_FILE="docker-compose.yml"
        PROFILE=""
        ;;
    2)
        COMPOSE_FILE="docker-compose.production.yml"
        PROFILE=""
        ;;
    3)
        COMPOSE_FILE="docker-compose.production.yml"
        PROFILE="--profile monitoring"
        ;;
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

# Build the image
echo ""
echo "Building Docker image..."
docker-compose -f $COMPOSE_FILE build

# Start the services
echo ""
echo "Starting services..."
docker-compose -f $COMPOSE_FILE up -d $PROFILE

# Wait for services to be healthy
echo ""
echo "Waiting for services to be healthy..."
sleep 10

# Check health
if docker-compose -f $COMPOSE_FILE ps | grep -q "healthy"; then
    echo -e "${GREEN}✅ Services are healthy${NC}"
else
    echo -e "${YELLOW}⚠️  Services are starting... Check logs with: docker-compose logs -f${NC}"
fi

# Get server IP
if command -v ip &> /dev/null; then
    SERVER_IP=$(ip addr show | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | cut -d/ -f1 | head -n1)
elif command -v ipconfig &> /dev/null; then
    SERVER_IP=$(ipconfig | grep "IPv4" | awk '{print $NF}' | head -n1)
else
    SERVER_IP="localhost"
fi

# Display access information
echo ""
echo "=========================================="
echo -e "${GREEN}✅ Deployment Complete!${NC}"
echo "=========================================="
echo ""
echo "Access URLs:"
echo "  📹 Camera:     https://$SERVER_IP:8000/web/"
echo "  📺 Monitor:    http://$SERVER_IP:8001/web/monitor.html"
echo "  📁 Recordings: http://$SERVER_IP:8001/web/recordings-manager.html"
echo "  🔧 API Health: http://$SERVER_IP:8080/api/v1/health"

if [ "$choice" == "3" ]; then
    echo ""
    echo "Monitoring:"
    echo "  📊 Prometheus: http://$SERVER_IP:9090"
    echo "  📈 Grafana:    http://$SERVER_IP:3000"
fi

echo ""
echo "Useful commands:"
echo "  View logs:    docker-compose -f $COMPOSE_FILE logs -f"
echo "  Stop:         docker-compose -f $COMPOSE_FILE down"
echo "  Restart:      docker-compose -f $COMPOSE_FILE restart"
echo "  Status:       docker-compose -f $COMPOSE_FILE ps"
echo ""
echo "=========================================="