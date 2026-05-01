"""
Simple HTTP server to serve static web files on port 8000.
This is separate from the API server (port 8080).

Usage:
    python start_http_server.py

Then mobile app can access:
    http://192.168.1.9:8000/monitor.html
"""

import http.server
import socketserver
import os
import socket

PORT = 8888
DIRECTORY = "web"

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)
    
    def end_headers(self):
        # Add CORS headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        super().end_headers()

if __name__ == "__main__":
    # Get local IP
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
    except Exception:
        ip = "YOUR_IP"

    # Change to web directory
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    print("\n" + "=" * 70)
    print("  HTTP SERVER FOR STATIC FILES")
    print("=" * 70)
    print(f"  Serving: {os.path.abspath(DIRECTORY)}/")
    print(f"  Port: {PORT}")
    print("=" * 70)
    print(f"\n  Mobile App: http://{ip}:{PORT}/monitor.html")
    print(f"  Camera Page: http://{ip}:{PORT}/index.html")
    print(f"\n  API Server: http://{ip}:8080 (separate)")
    print("=" * 70)
    print("\n  Press Ctrl+C to stop\n")

    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\nStopping server...")
            httpd.shutdown()
            print("Server stopped.")
