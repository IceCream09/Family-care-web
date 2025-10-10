# Family Care Web Application

A family task management and photo album application built with Azure Static Web Apps.

## Features

- **Task Management**: Parents can assign tasks, children can add tasks
- **Cloud-Synced Tasks**: Tasks are shared across devices via Azure Table Storage
- **Photo Album**: Complete tasks by uploading photos to a family album
- **Persistent Storage**: Backend APIs for storing photos, tasks, and task logs in Azure
- **Cross-Device Access**: Data stored in Azure is accessible from any device
- **Offline Fallback**: Uses localStorage when backend is unavailable

## Architecture

### Frontend
- Static HTML/CSS/JavaScript application
- Uses localStorage for offline support
- Fluent UI Web Components for modern UI

### Backend (NEW!)
- Azure Functions (Node.js 18) for serverless API
- Azure Blob Storage for photos
- Azure Table Storage for tasks and task logs

## API Endpoints

### GET /api/tasks?family=<familyId>
Retrieves all tasks for a family.

**Response:**
```json
{
  "tasks": [
    {
      "taskId": "uuid",
      "familyId": "qu-family",
      "title": "Water plants",
      "forWho": "Mom",
      "done": false,
      "createdAt": "2025-10-10T12:00:00.000Z",
      "completedAt": null,
      "note": "",
      "photoPath": "",
      "lastUpdatedAt": "2025-10-10T12:00:00.000Z"
    }
  ]
}
```

### POST /api/tasks
Creates a new task for a family.

**Request:**
```json
{
  "familyId": "qu-family",
  "title": "Water plants",
  "forWho": "Mom",
  "note": "Optional note"
}
```

**Response:**
```json
{
  "success": true,
  "task": { /* task object */ }
}
```

### PUT /api/tasks
Updates an existing task (e.g., mark as done).

**Request:**
```json
{
  "familyId": "qu-family",
  "taskId": "uuid",
  "done": true,
  "completedAt": "2025-10-10T12:30:00.000Z"
}
```

### DELETE /api/tasks?taskId=<id>&family=<familyId>
Deletes a task.

### POST /api/getUploadUrl
Generates a secure, time-limited URL for uploading photos.

**Request:**
```json
{
  "userId": "string",
  "filename": "string",
  "contentType": "string"
}
```

**Response:**
```json
{
  "uploadUrl": "https://...",
  "blobPath": "userId/2025-10-10/2025-10-10T12:00:00.000Z-photo.jpg"
}
```

### POST /api/logTask
Logs task completions to persistent storage.

**Request:**
```json
{
  "userId": "string",
  "taskType": "photo" | "water" | "workout",
  "date": "2025-10-10",
  "amount": 8,
  "duration": 30,
  "note": "Daily activity",
  "photoPath": "userId/2025-10-10/..."
}
```

**Response:**
```json
{
  "success": true,
  "entityId": "2025-10-10T12:00:00.000Z_abc-123",
  "message": "Task logged successfully"
}
```

## Setup

### Prerequisites
- Azure Storage account
- Azure Static Web App configured

### Environment Variables
Set in Azure Static Web App Configuration:
- `STORAGE_CONNECTION`: Azure Storage connection string

### Deployment
The application automatically deploys via GitHub Actions when pushing to the main branch.

## Local Development

### Frontend
Simply open `index.html` in a browser or use a local web server:
```bash
npx http-server -p 8080
```

### Backend (API)
1. Install Azure Functions Core Tools
2. Install dependencies:
   ```bash
   cd api
   npm install
   ```
3. Create local.settings.json:
   ```json
   {
     "IsEncrypted": false,
     "Values": {
       "AzureWebJobsStorage": "",
       "FUNCTIONS_WORKER_RUNTIME": "node",
       "STORAGE_CONNECTION": "your-connection-string"
     }
   }
   ```
4. Run locally:
   ```bash
   func start
   ```

## Documentation

- [API Documentation](api/README.md) - Detailed API endpoint specifications
- [Integration Guide](INTEGRATION.md) - How to integrate backend APIs with frontend
- [API Examples](api-example.html) - Interactive examples of API usage

## Project Structure

```
.
├── index.html          # Home page
├── parent.html         # Parent view
├── child.html          # Child view
├── album.html          # Photo album view
├── app.js              # Frontend JavaScript
├── style.css           # Main styles
├── ui.css              # UI framework styles
├── api/                # Backend API
│   ├── tasks/          # Task management endpoints
│   ├── getUploadUrl/   # Photo upload URL generator
│   ├── logTask/        # Task logging endpoint
│   ├── host.json       # Azure Functions config
│   └── package.json    # API dependencies
├── INTEGRATION.md      # Integration guide
└── api-example.html    # API usage examples
```

## Storage Structure

### Blob Storage
- Container: `photos` (private)
- Path format: `{userId}/{YYYY-MM-DD}/{ISO-timestamp}-{filename}`

### Table Storage
- Table: `Tasks`
- PartitionKey: `familyId`
- RowKey: `taskId` (UUID v4)
- Properties: title, forWho, done, createdAt, completedAt, note, photoPath, lastUpdatedAt

- Table: `Logs`
- PartitionKey: `userId`
- RowKey: `{ISO-timestamp}_{UUID}`

## Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Fluent UI Web Components
- **Backend**: Azure Functions (Node.js 18)
- **Storage**: Azure Blob Storage, Azure Table Storage
- **Hosting**: Azure Static Web Apps
- **CI/CD**: GitHub Actions

## License

This project is open source and available for educational purposes.
