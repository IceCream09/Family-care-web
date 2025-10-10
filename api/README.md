# Family Care API

This directory contains Azure Functions for the Family Care application, providing backend services for photo uploads and task logging.

## Prerequisites

- Azure Storage account with connection string
- Connection string must be added to Azure Static Web App environment variables as `STORAGE_CONNECTION`

## API Endpoints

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
