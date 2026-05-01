#!/bin/bash
# GuardianEye URL Configuration Helper
# Automatically updates config.json with your server's IP address

set -e

echo "=========================================="
echo "GuardianEye - URL Configuration Helper"
echo "=========================================="
echo ""

# Detect server IP
if command -v ip &> /dev/null; then
    SERVER_IP=$(ip addr show | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | cut -d/ -f1 | head -n1)
elif command -v ipconfig &> /dev/null; then
    SERVER_IP=$(ipconfig | grep "IPv4" | awk '{print $NF}' | head -n1)
else
    SERVER_IP="localhost"
fi

echo "Detected server IP: $SERVER_IP"
echo ""

# Ask user for confirmation or custom IP
read -p "Use this IP? (y/n) or enter custom IP: " choice

if [ "$choice" != "y" ] && [ "$choice" != "Y" ]; then
    if [ "$choice" != "n" ] && [ "$choice" != "N" ]; then
        SERVER_IP="$choice"
        echo "Using custom IP: $SERVER_IP"
    else
        read -p "Enter server IP address: " SERVER_IP
    fi
fi

echo ""
echo "Configuring URLs with IP: $SERVER_IP"
echo ""

# Backup existing config
if [ -f config.json ]; then
    cp config.json config.json.backup
    echo "✅ Backed up existing config to config.json.backup"
fi

# Create new config
cat > config.json << EOF
{
  "apiEndpoint": "http://${SERVER_IP}:8080",
  "cameraUrl": "https://${SERVER_IP}:8000/web/",
  "monitorUrl": "http://${SERVER_IP}:8001/web/monitor.html",
  "recordingsUrl": "http://${SERVER_IP}:8001/web/recordings-manager.html",
  "authToken": "your-secret-token",
  "frameRate": 5,
  "compressionQuality": 0.7,
  "recognitionEnabled": true,
  "requestTimeout": 5000,
  "maxRetries": 2,
  "muteCameraSound": true
}
EOF

echo "✅ Updated config.json"
echo ""

# Ask about auth token
read -p "Do you want to generate a secure auth token? (y/n): " gen_token

if [ "$gen_token" = "y" ] || [ "$gen_token" = "Y" ]; then
    if command -v openssl &> /dev/null; then
        NEW_TOKEN=$(openssl rand -hex 32)
        sed -i "s/your-secret-token/$NEW_TOKEN/" config.json
        echo "✅ Generated secure auth token"
        echo "   Token: $NEW_TOKEN"
        echo "   (Saved to config.json)"
    else
        echo "⚠️  openssl not found, please manually update authToken in config.json"
    fi
fi

echo ""
echo "=========================================="
echo "Configuration Complete!"
echo "=========================================="
echo ""
echo "Your URLs:"
echo "  📹 Camera:     https://${SERVER_IP}:8000/web/"
echo "  📺 Monitor:    http://${SERVER_IP}:8001/web/monitor.html"
echo "  📁 Recordings: http://${SERVER_IP}:8001/web/recordings-manager.html"
echo "  🔧 API:        http://${SERVER_IP}:8080/api/v1/health"
echo ""
echo "Next steps:"
echo "  1. Update mobile app config.json with same URLs"
echo "  2. Restart services: docker-compose restart"
echo "  3. Test URLs in browser"
echo ""
echo "=========================================="