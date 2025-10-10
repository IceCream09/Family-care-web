# Frontend Integration Guide

This guide explains how to integrate the new backend APIs with the existing Family Care frontend.

## Overview

The backend provides two main APIs:
- `POST /api/getUploadUrl` - Get a secure upload URL for photos
- `POST /api/logTask` - Log task completions to persistent storage

## Integration Steps

### 1. Update the `finishTask` function in app.js

Replace the current localStorage-based photo upload with the new backend flow:

```javascript
window.finishTask = async function(idx) {
  const tasks = getTasks();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async function() {
    if(input.files && input.files[0]) {
      const file = input.files[0];
      const userId = getCurrentUserId(); // You'll need to implement user identification
      
      try {
        // Step 1: Get upload URL from backend
        const urlResponse = await fetch('/api/getUploadUrl', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            filename: file.name,
            contentType: file.type
          })
        });
        
        if (!urlResponse.ok) {
          throw new Error('Failed to get upload URL');
        }
        
        const { uploadUrl, blobPath } = await urlResponse.json();
        
        // Step 2: Upload to Azure Blob Storage
        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'x-ms-blob-type': 'BlockBlob',
            'Content-Type': file.type
          },
          body: file
        });
        
        if (!uploadResponse.ok) {
          throw new Error('Failed to upload photo');
        }
        
        // Step 3: Log the task completion
        await fetch('/api/logTask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            taskType: 'photo',
            photoPath: blobPath,
            note: `${tasks[idx].title} / ${tasks[idx].forWho}`
          })
        });
        
        // Step 4: Update local state (keep for offline support)
        const reader = new FileReader();
        reader.onload = function(e) {
          const album = getAlbum();
          album.unshift({
            img: e.target.result,
            desc: tasks[idx].title + ' / ' + tasks[idx].forWho,
            time: new Date().toLocaleString(),
            blobPath: blobPath  // Store blob path for future reference
          });
          setAlbum(album);
          tasks[idx].done = true;
          setTasks(tasks);
          renderParentTasks();
          alert('Task completed and photo uploaded!');
        };
        reader.readAsDataURL(file);
        
      } catch (error) {
        console.error('Error uploading photo:', error);
        alert('Failed to upload photo. Please try again.');
      }
    }
  };
  input.click();
}
```

### 2. Add User Identification

You need to implement a way to identify users. Options include:

**Option A: Simple localStorage-based ID**
```javascript
function getCurrentUserId() {
  let userId = localStorage.getItem('userId');
  if (!userId) {
    userId = 'user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('userId', userId);
  }
  return userId;
}
```

**Option B: Family-based ID**
```javascript
function getCurrentUserId() {
  let familyId = localStorage.getItem('familyId');
  if (!familyId) {
    familyId = prompt('Enter your family name:') || 'family-default';
    localStorage.setItem('familyId', familyId);
  }
  return familyId;
}
```

### 3. Optional: Log Other Tasks

You can also log water intake and workout tasks:

```javascript
// Example: Log water intake
async function logWaterIntake(userId, amount) {
  await fetch('/api/logTask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: userId,
      taskType: 'water',
      amount: amount,
      note: 'Daily water intake'
    })
  });
}

// Example: Log workout
async function logWorkout(userId, duration, type) {
  await fetch('/api/logTask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: userId,
      taskType: 'workout',
      duration: duration,
      note: type
    })
  });
}
```

### 4. Retrieve Photos from Backend (Future Enhancement)

To retrieve photos from Azure Blob Storage, you'll need to add a new API endpoint:

```javascript
// GET /api/getPhotos?userId=xxx
// This would list blobs and generate read-only SAS URLs
```

## Testing Locally

1. Set up Azure Storage emulator or use a real storage account
2. Set the STORAGE_CONNECTION environment variable
3. Run the Azure Functions locally:
   ```bash
   cd api
   npm install
   func start
   ```
4. Test the APIs using the api-example.html page

## Deployment

The APIs will be automatically deployed when you push to the main branch, thanks to the updated Azure Static Web Apps workflow configuration.

## Benefits of the New Backend

1. **Persistence**: Photos and tasks are stored in Azure, not just localStorage
2. **Cross-device**: Access your family album from any device
3. **Scalability**: Azure Storage handles large files and many requests
4. **Security**: SAS tokens provide time-limited, secure access to uploads
5. **Backup**: Your data is stored in Azure's reliable infrastructure

## Environment Variables Required

- `STORAGE_CONNECTION`: Azure Storage connection string (set in Azure Static Web Apps configuration)
