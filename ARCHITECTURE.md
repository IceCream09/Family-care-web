# Family Care Backend Architecture

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Family Care Web App                           │
│                     (Azure Static Web App)                           │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ HTTPS Requests
                                  │
        ┌─────────────────────────┴─────────────────────────┐
        │                                                     │
        ▼                                                     ▼
┌──────────────────┐                              ┌──────────────────┐
│  POST /api/      │                              │  POST /api/      │
│  getUploadUrl    │                              │  logTask         │
│                  │                              │                  │
│  Azure Function  │                              │  Azure Function  │
└────────┬─────────┘                              └────────┬─────────┘
         │                                                  │
         │ 1. Creates container                            │ 1. Creates table
         │ 2. Generates SAS token                          │ 2. Upserts entity
         │ 3. Returns upload URL                           │ 3. Returns success
         │                                                  │
         ▼                                                  ▼
┌─────────────────────────────────────┐    ┌──────────────────────────────┐
│   Azure Blob Storage                │    │   Azure Table Storage         │
│                                     │    │                               │
│   Container: photos (private)       │    │   Table: Logs                 │
│                                     │    │                               │
│   Structure:                        │    │   PartitionKey: userId        │
│   photos/                           │    │   RowKey: timestamp_UUID      │
│   └─ {userId}/                      │    │                               │
│      └─ {YYYY-MM-DD}/               │    │   Columns:                    │
│         └─ {timestamp}-{filename}   │    │   - taskType                  │
│                                     │    │   - date                      │
└─────────────────────────────────────┘    │   - amount, duration          │
         ▲                                  │   - note, photoPath           │
         │                                  └──────────────────────────────┘
         │ Direct upload via SAS URL
         │ (15-minute expiry)
         │
    ┌────────────┐
    │   Browser  │
    │   (User)   │
    └────────────┘
```

## API Call Flow

### Photo Upload Flow

1. **User selects photo** in browser
2. **Frontend calls** `POST /api/getUploadUrl` with:
   - userId
   - filename
   - contentType
3. **getUploadUrl function**:
   - Validates input
   - Ensures "photos" container exists
   - Generates unique blob path with timestamp
   - Creates SAS token (15-min expiry, create+write permissions)
   - Returns: { uploadUrl, blobPath }
4. **Frontend uploads** directly to Azure Blob using SAS URL:
   - PUT request to uploadUrl
   - Sets x-ms-blob-type: BlockBlob
   - Includes file content
5. **Frontend logs task** via `POST /api/logTask` with:
   - userId
   - taskType: 'photo'
   - photoPath (from step 3)
6. **logTask function**:
   - Ensures "Logs" table exists
   - Creates entity with userId as PartitionKey
   - Upserts to table
   - Returns success confirmation

### Task Logging Flow (Water/Workout)

1. **User completes task**
2. **Frontend calls** `POST /api/logTask` with:
   - userId
   - taskType (water, workout, etc.)
   - Optional: amount, duration, note
3. **logTask function**:
   - Ensures "Logs" table exists
   - Creates entity with timestamp_UUID as RowKey
   - Upserts to table
   - Returns success

## Security Model

- **SAS Tokens**: Time-limited (15 min), scoped to specific blob, limited permissions
- **Private Container**: Photos not publicly accessible without SAS
- **Serverless**: No exposed servers or ports
- **HTTPS Only**: All traffic encrypted
- **Environment Variables**: Connection string stored securely in Azure

## Data Persistence

### Blob Storage
- **Durability**: 99.999999999% (11 9's)
- **Automatic Replication**: Locally redundant by default
- **Retention**: Indefinite until manually deleted

### Table Storage
- **Availability**: 99.99% SLA
- **Scalability**: Handles millions of entities
- **Indexing**: Automatic on PartitionKey and RowKey
- **Queries**: Fast lookups by userId (PartitionKey)

## Cost Considerations

### Blob Storage
- **Storage**: ~$0.018/GB/month
- **Transactions**: ~$0.05 per 10,000 write operations
- **Example**: 1000 photos (~5GB) = ~$0.10/month

### Table Storage
- **Storage**: ~$0.045/GB/month
- **Transactions**: ~$0.10 per 10,000 transactions
- **Example**: 10,000 task logs = ~$0.01/month

### Azure Functions
- **Free tier**: 1M requests + 400,000 GB-s free monthly
- **Example**: 1000 API calls/day = ~30,000/month = FREE

## Scaling Characteristics

- **Concurrent uploads**: Unlimited (SAS-based)
- **API requests**: 1000+ req/sec per function
- **Storage capacity**: Petabyte scale
- **Geographic replication**: Optional geo-redundancy

## Monitoring

Azure Portal provides built-in monitoring:
- Function execution logs
- Failed requests
- Storage metrics
- Cost analysis

Access via: Azure Portal → Your Static Web App → Functions → Monitor
