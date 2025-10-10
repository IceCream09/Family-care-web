# Family Care Web

A simple web application for families to manage tasks and share photos. Features a minimal, secure backend using Azure Storage.

## Features

- **Task Management**: Children can create tasks and assign them to parents
- **Photo Upload**: Parents can upload photos when completing tasks
- **Family Album**: View all completed task photos in one place
- **Cloud Storage**: Photos are automatically uploaded to Azure Blob Storage (with localStorage fallback)
- **Activity History**: All task completions are logged to Azure Table Storage

## Setup

### Frontend (Already Configured)

The app is deployed as an Azure Static Web App. No additional configuration needed for basic functionality.

### Backend Setup (Azure Storage)

To enable cloud photo storage and activity logging, you need to configure Azure Storage:

1. **Create an Azure Storage Account**:
   - Go to the [Azure Portal](https://portal.azure.com)
   - Create a new Storage Account (Standard, LRS is sufficient)
   - Note the connection string from "Access Keys"

2. **Configure Static Web App Environment Variable**:
   - In Azure Portal, go to your Static Web App
   - Navigate to "Configuration" → "Application settings"
   - Add a new setting:
     - **Name**: `STORAGE_CONNECTION`
     - **Value**: Your storage account connection string (format: `DefaultEndpointsProtocol=https;AccountName=...;AccountKey=...;EndpointSuffix=core.windows.net`)
   - Save the configuration

3. **Deploy**:
   - Push to the main branch
   - Azure Static Web Apps will automatically deploy the API functions

### How It Works

When parents complete tasks by uploading photos:

1. The app requests an upload URL from `/api/getUploadUrl`
2. The photo is uploaded directly to Azure Blob Storage (container: `photos`)
3. The task completion is logged to Azure Table Storage (table: `Logs`)
4. If the backend is unavailable, photos are stored locally in the browser

### API Endpoints

- `POST /api/getUploadUrl` - Get a SAS URL for uploading photos
  - Input: `{ userId, filename, contentType }`
  - Output: `{ sasUrl, blobUrl, blobPath, expiresAt }`

- `POST /api/logTask` - Log a completed task
  - Input: `{ userId, date, taskType, title, caption, amount, duration, photoPath }`
  - Output: `{ ok, id, createdAt }`

- `GET /api/getStatus?user=<userId>` - Get activity history for a user
  - Output: `{ user, count, logs: [...] }`

## Local Development

1. Install dependencies:
   ```bash
   cd api
   npm install
   ```

2. Set up local settings:
   ```bash
   # Edit api/local.settings.json
   {
     "Values": {
       "FUNCTIONS_WORKER_RUNTIME": "node",
       "STORAGE_CONNECTION": "your-connection-string-here"
     }
   }
   ```

3. Run the Static Web App locally (requires Azure Static Web Apps CLI):
   ```bash
   npm install -g @azure/static-web-apps-cli
   swa start . --api-location api
   ```

## Privacy & Security

- Photos are stored in Azure Blob Storage with public read access (suitable for family use)
- Upload URLs use SAS tokens with 10-minute expiration
- No authentication is implemented - suitable for trusted family environments
- For production use with sensitive data, consider adding authentication

## License

MIT
