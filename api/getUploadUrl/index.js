const { BlobServiceClient, StorageSharedKeyCredential, generateBlobSASQueryParameters, BlobSASPermissions } = require('@azure/storage-blob');

module.exports = async function (context, req) {
  context.log('getUploadUrl function triggered');

  try {
    // Parse request body
    const { userId, filename, contentType } = req.body || {};

    // Validate input
    if (!userId || !filename || !contentType) {
      context.res = {
        status: 400,
        body: { error: 'Missing required fields: userId, filename, contentType' }
      };
      return;
    }

    // Get storage connection string from environment
    const connectionString = process.env.STORAGE_CONNECTION;
    if (!connectionString) {
      context.log.error('STORAGE_CONNECTION environment variable not set');
      context.res = {
        status: 500,
        body: { error: 'Storage configuration missing' }
      };
      return;
    }

    // Initialize BlobServiceClient
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerName = 'photos';
    const containerClient = blobServiceClient.getContainerClient(containerName);

    // Ensure container exists
    await containerClient.createIfNotExists({
      access: 'private'
    });

    // Sanitize filename - remove special characters, keep only alphanumeric, dots, hyphens, underscores
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

    // Build blob path: photos/{userId}/{YYYY-MM-DD}/{ISO-timestamp}-{sanitized-filename}
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const timestamp = now.toISOString(); // Full ISO timestamp
    const blobPath = `${userId}/${dateStr}/${timestamp}-${sanitizedFilename}`;

    // Get blob client
    const blobClient = containerClient.getBlobClient(blobPath);

    // Extract account name and key from connection string for SAS generation
    const match = connectionString.match(/AccountName=([^;]+);AccountKey=([^;]+)/);
    if (!match) {
      context.log.error('Invalid connection string format');
      context.res = {
        status: 500,
        body: { error: 'Storage configuration error' }
      };
      return;
    }

    const accountName = match[1];
    const accountKey = match[2];
    const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);

    // Generate SAS token with create and write permissions for 15 minutes
    const sasOptions = {
      containerName: containerName,
      blobName: blobPath,
      permissions: BlobSASPermissions.parse('cw'), // create, write
      startsOn: new Date(),
      expiresOn: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
    };

    const sasToken = generateBlobSASQueryParameters(sasOptions, sharedKeyCredential).toString();
    const uploadUrl = `${blobClient.url}?${sasToken}`;

    // Return upload URL and blob path
    context.res = {
      status: 200,
      body: {
        uploadUrl,
        blobPath
      }
    };

  } catch (error) {
    context.log.error('Error in getUploadUrl:', error);
    context.res = {
      status: 500,
      body: { error: 'Internal server error', details: error.message }
    };
  }
};
