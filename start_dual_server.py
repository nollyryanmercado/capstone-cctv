"""
Start the API with BOTH HTTP and HTTPS servers.
- HTTPS on port 8000 (for browser - camera access requires HTTPS)
- HTTP on port 8001 (for recordings manager - avoid mixed content)

Usage:
    python start_dual_server.py

Then:
    Browser:    https://192.168.1.9:8000/web/
    Recordings: http://192.168.1.9:8001/web/recordings-manager.html
"""

import os
import sys
import multiprocessing
import socket

CERT_FILE = "cert.pem"
KEY_FILE  = "key.pem"


def generate_cert():
    """Generate a self-signed cert using the 'cryptography' package."""
    try:
        from cryptography import x509
        from cryptography.x509.oid import NameOID
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import rsa
        import datetime
        import ipaddress

        print("Generating self-signed certificate...")

        # Detect local IP
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            local_ip = s.getsockname()[0]
            s.close()
        except Exception:
            local_ip = "127.0.0.1"

        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

        subject = issuer = x509.Name([
            x509.NameAttribute(NameOID.COMMON_NAME, "localhost"),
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
                    x509.DNSName("localhost"),
                    x509.IPAddress(ipaddress.IPv4Address("127.0.0.1")),
                    x509.IPAddress(ipaddress.IPv4Address(local_ip)),
                ]),
                critical=False,
            )
            .sign(key, hashes.SHA256())
        )

        with open(KEY_FILE, "wb") as f:
            f.write(key.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.TraditionalOpenSSL,
                serialization.NoEncryption(),
            ))
        with open(CERT_FILE, "wb") as f:
            f.write(cert.public_bytes(serialization.Encoding.PEM))

        print(f"Certificate created for localhost + {local_ip}")

    except ImportError:
        print("'cryptography' package not found — installing...")
        import subprocess
        subprocess.run([sys.executable, "-m", "pip", "install", "cryptography"], check=True)
        generate_cert()


def start_https_server():
    """Start HTTPS server on port 8000."""
    import uvicorn
    print("\n[HTTPS Server] Starting on port 8000...")
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8000,
        ssl_certfile=CERT_FILE,
        ssl_keyfile=KEY_FILE,
        reload=False,
        log_level="info"
    )


def start_http_server():
    """Start HTTP server on port 8001."""
    import uvicorn
    print("\n[HTTP Server] Starting on port 8001...")
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8001,
        reload=False,
        log_level="info"
    )


if __name__ == "__main__":
    # Generate cert if missing
    if not os.path.exists(CERT_FILE) or not os.path.exists(KEY_FILE):
        generate_cert()

    # Get local IP
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
    except Exception:
        ip = "YOUR_IP"

    print("\n" + "=" * 70)
    print("  DUAL SERVER STARTING")
    print("=" * 70)
    print(f"  HTTPS (Browser): https://{ip}:8000/web/")
    print(f"  HTTP  (Recordings): http://{ip}:8001/web/recordings-manager.html")
    print(f"  API (Backend): http://{ip}:8080")
    print("=" * 70)
    print("\n  Press Ctrl+C to stop both servers\n")

    # Start both servers in separate processes
    https_process = multiprocessing.Process(target=start_https_server)
    http_process = multiprocessing.Process(target=start_http_server)

    try:
        https_process.start()
        http_process.start()

        # Wait for both processes
        https_process.join()
        http_process.join()

    except KeyboardInterrupt:
        print("\n\nStopping servers...")
        https_process.terminate()
        http_process.terminate()
        https_process.join()
        http_process.join()
        print("Servers stopped.")
