# Facial Recognition Camera App

A simple proof-of-concept facial recognition app for school projects.

## Features

- **Face Recognition Mode**: Real-time face detection and recognition
- **Face Registration Mode**: Register new faces with names
- **Front/Back Camera**: Switch between cameras
- **Simple UI**: Clean interface for demos

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure the App

Update `config.json` with your API endpoint and auth token:

```json
{
  "apiEndpoint": "http://YOUR_PC_IP:8000",
  "authToken": "your-secret-token"
}
```

Find your PC's IP with `ipconfig` (look for IPv4 address).

### 3. Start the Python API

```bash
# Install Python dependencies
py -m pip install -r api/requirements.txt

# Start the API server
py -m uvicorn api.main:app --reload --port 8000
```

The API will run on `http://localhost:8000`.

### 4. Start the Mobile App

```bash
npx expo start
```

Scan the QR code with Expo Go on your phone.

## Usage

### Register a Face

1. Tap "Register Face" on the home screen
2. Enter the person's name
3. Position your face in the frame
4. Tap "Capture & Register"
5. The face encoding is saved to `api/known_faces/`

### Recognize Faces

1. Tap "Start Recognition" on the home screen
2. Point the camera at a registered face
3. Bounding boxes and names will appear (when face_recognition is installed)

## API Endpoints

- `GET /api/v1/health` - Health check (no auth)
- `POST /api/v1/register` - Register a new face (requires auth)
- `POST /api/v1/recognize` - Recognize faces in an image (requires auth)

## Notes

- This is a **school POC** — keep it simple
- The `face_recognition` library requires `dlib` which can be tricky to install on Windows
- Without `face_recognition`, the API will start but face detection won't work
- All registered faces are stored in `api/known_faces/` as `.npy` files

## Testing

Run the mobile app tests:

```bash
npm test
```

Run the Python API tests (once Python is set up):

```bash
pytest api/
```

## Troubleshooting

**"AUTH_TOKEN not set" warning**
- Make sure `api/.env` exists with `AUTH_TOKEN=your-secret-token`
- Install `python-dotenv`: `py -m pip install python-dotenv`

**Camera not working**
- Grant camera permissions when prompted
- Make sure no other app is using the camera

**API not reachable from phone**
- Use your PC's local IP, not `localhost`
- Make sure phone and PC are on the same Wi-Fi network
- Check Windows Firewall isn't blocking port 8000
