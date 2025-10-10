# Family Care API

This directory contains Azure Functions for the Family Care application, providing backend services for photo uploads and task logging.

## Prerequisites

- Azure Storage account with connection string
- Connection string must be added to Azure Static Web App environment variables as `STORAGE_CONNECTION`

## API Endpoints

### GET /api/tasks

Retrieves all tasks for a family.

**Query Parameters:**
- `family` (required): Family ID (e.g., "qu-family")

**Response:**
```json
{
  "tasks": [
    {
      "taskId": "uuid",
      "familyId": "qu-family",
      "title": "string",
      "forWho": "string",
      "done": boolean,
      "createdAt": "ISO-timestamp",
      "completedAt": "ISO-timestamp" | null,
      "note": "string",
      "photoPath": "string",
      "lastUpdatedAt": "ISO-timestamp"
    }
  ]
}
```

**Details:**
- Creates a table named "Tasks" if it doesn't exist
- Uses PartitionKey = familyId for efficient family-based queries
- Uses RowKey = taskId (UUID v4)

### POST /api/tasks

Creates a new task for a family.

**Request Body:**
```json
{
  "familyId": "qu-family",
  "title": "string",
  "forWho": "string",
  "note": "string" (optional)
}
```

**Response:**
```json
{
  "success": true,
  "task": {
    "taskId": "uuid",
    "familyId": "qu-family",
    "title": "string",
    "forWho": "string",
    "done": false,
    "createdAt": "ISO-timestamp",
    "completedAt": null,
    "note": "string",
    "photoPath": "",
    "lastUpdatedAt": "ISO-timestamp"
  }
}
```

### PUT /api/tasks

Updates an existing task.

**Request Body:**
```json
{
  "familyId": "qu-family",
  "taskId": "uuid",
  "title": "string" (optional),
  "forWho": "string" (optional),
  "done": boolean (optional),
  "completedAt": "ISO-timestamp" (optional),
  "note": "string" (optional),
  "photoPath": "string" (optional)
}
```

**Response:**
```json
{
  "success": true,
  "task": {
    "taskId": "uuid",
    "familyId": "qu-family",
    "title": "string",
    "forWho": "string",
    "done": boolean,
    "createdAt": "ISO-timestamp",
    "completedAt": "ISO-timestamp" | null,
    "note": "string",
    "photoPath": "string",
    "lastUpdatedAt": "ISO-timestamp"
  }
}
```

### DELETE /api/tasks

Deletes a task.

**Query Parameters:**
- `family` (required): Family ID
- `taskId` (required): Task ID

**Response:**
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

### POST /api/getUploadUrl

Generates a short-lived SAS URL for uploading photos to Azure Blob Storage.

**Request Body:**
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
  "blobPath": "userId/YYYY-MM-DD/ISO-timestamp-filename"
}
```

**Details:**
- Creates a private container named "photos" if it doesn't exist
- Generates a blob path: `photos/{userId}/{YYYY-MM-DD}/{ISO-timestamp}-{sanitized-filename}`
- Returns a SAS URL valid for 15 minutes with create and write permissions
- Filename is sanitized to remove special characters

### POST /api/logTask

Logs task completion to Azure Table Storage.

**Request Body:**
```json
{
  "userId": "string",
  "taskType": "photo" | "water" | "workout" | "string",
  "date": "YYYY-MM-DD" (optional),
  "amount": number (optional),
  "duration": number (optional),
  "note": "string" (optional),
  "photoPath": "string" (optional)
}
```

**Response:**
```json
{
  "success": true,
  "entityId": "ISO-timestamp_UUID",
  "message": "Task logged successfully"
}
```

**Details:**
- Creates a table named "Logs" if it doesn't exist
- Uses PartitionKey = userId
- Uses RowKey = ISO timestamp + UUID for uniqueness
- Upserts entity (insert or update)

## Development

To install dependencies:
```bash
cd api
npm install
```

To run locally (requires Azure Functions Core Tools):
```bash
npm start
```

## Environment Variables

- `STORAGE_CONNECTION`: Azure Storage connection string (format: `DefaultEndpointsProtocol=https;AccountName=...;AccountKey=...;EndpointSuffix=core.windows.net`)
