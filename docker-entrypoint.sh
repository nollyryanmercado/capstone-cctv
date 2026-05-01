#!/bin/bash
# GuardianEye Docker Entrypoint Script
# Handles initialization and startup

set -e

echo "=========================================="
echo "GuardianEye CCTV System - Starting"
echo "=========================================="

# Create necessary directories
echo "Creating directories..."
mkdir -p /app/recordings
mkdir -p /app/api/known_faces
mkdir -p /app/api/registered_photos
mkdir -p /app/logs

# Initialize recordings metadata if not exists
if [ ! -f /app/recordings/metadata.json ]; then
    echo "Initializing recordings metadata..."
    echo '{"recordings": []}' > /app/recordings/metadata.json
fi

# Check if YOLO weights exist
if [ ! -f /app/api/yolov3-tiny.weights ]; then
    echo "Downloading YOLO weights..."
    wget -q https://pjreddie.com/media/files/yolov3-tiny.weights -O /app/api/yolov3-tiny.weights
    echo "YOLO weights downloaded successfully"
fi

# Generate SSL certificates if not present
if [ ! -f /app/cert.pem ] || [ ! -f /app/key.pem ]; then
    echo "Generating self-signed SSL certificates..."
    python -c "
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
import datetime
import ipaddress

key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
subject = issuer = x509.Name([
    x509.NameAttribute(NameOID.COMMON_NAME, 'localhost'),
])
cert = (
    x509.CertificateBuilder()
    .subject_name(subject)
    .issuer_name(issuer)
    .public_key(key.public_key())
    .serial_number(x509.random_serial_number())
    .not_valid_before(datetime.datetime.utcnow())
    .not_valid_after(datetime.datetime.utcnow() + datetime.timedelta(days=365))
    .add_extension(
        x509.SubjectAlternativeName([
            x509.DNSName('localhost'),
            x509.IPAddress(ipaddress.IPv4Address('127.0.0.1')),
        ]),
        critical=False,
    )
    .sign(key, hashes.SHA256())
)
with open('/app/key.pem', 'wb') as f:
    f.write(key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.TraditionalOpenSSL,
        serialization.NoEncryption(),
    ))
with open('/app/cert.pem', 'wb') as f:
    f.write(cert.public_bytes(serialization.Encoding.PEM))
print('SSL certificates generated')
"
fi

# Set permissions
chmod 644 /app/cert.pem
chmod 600 /app/key.pem

echo "=========================================="
echo "Configuration:"
echo "  API Port: 8080"
echo "  HTTPS Port: 8000"
echo "  HTTP Port: 8001"
echo "  Auth Token: ${AUTH_TOKEN:0:10}..."
echo "  Log Level: ${LOG_LEVEL}"
echo "=========================================="

# Start the application
echo "Starting GuardianEye services..."
exec python /app/start_dual_server.py