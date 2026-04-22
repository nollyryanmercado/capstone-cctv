# User Management Feature Implementation

## Summary

Added complete user management functionality to the facial recognition app, including photo storage and user deletion.

## Changes Made

### API (Python)

1. **Modified `api/routes/register.py`**
   - Now saves original photos to `api/registered_photos/{safe_name}.jpg`
   - Creates the directory automatically if it doesn't exist
   - Photos saved as JPEG with 90% quality

2. **Created `api/routes/users.py`**
   - `GET /api/v1/users` - List all registered users with metadata
   - `GET /api/v1/users/{safe_name}/photo` - Get user photo
   - `DELETE /api/v1/users/{safe_name}` - Delete user (removes encoding, photo, and metadata)

3. **Updated `api/main.py`**
   - Added users router to the FastAPI app

### Mobile App (React Native)

1. **Created `services/UserManagementService.ts`**
   - Service for listing users and deleting users
   - Handles API communication with proper auth headers
   - Provides photo URL generation

2. **Created `screens/UserManagementScreen.tsx`**
   - Full-screen user management interface
   - Displays list of registered users with photos
   - Pull-to-refresh functionality
   - Delete confirmation dialog
   - Empty state when no users registered

3. **Updated `App.tsx`**
   - Added "Manage Users" button to home screen
   - Integrated UserManagementScreen
   - Added 'users' screen type

## File Structure

```
api/
├── known_faces/           # Face encodings (.npy files)
│   └── metadata.json      # User metadata
├── registered_photos/     # Original photos (created automatically)
│   └── {safe_name}.jpg
└── routes/
    ├── register.py        # Modified to save photos
    └── users.py           # New user management endpoints

screens/
└── UserManagementScreen.tsx  # New user management UI

services/
└── UserManagementService.ts  # New user management service
```

## How to Use

1. **Register a face** - Photos are now automatically saved to `api/registered_photos/`
2. **View users** - Tap "Manage Users" on home screen
3. **Delete users** - Tap trash icon on any user, confirm deletion

## Testing

To test the new functionality:

1. Start the API: `py -m uvicorn api.main:app --reload --host 0.0.0.0 --port 8000`
2. Register a few faces using the mobile app
3. Navigate to "Manage Users" to see the list
4. Try deleting a user and verify it's removed from the list
5. Check that the photo and encoding files are deleted from the API folders

## Notes

- Photos are stored as JPEG with 90% quality to balance size and quality
- All user management operations require authentication
- Deleting a user removes all associated data (encoding, photo, metadata)
- The registered_photos directory is created automatically on first registration
