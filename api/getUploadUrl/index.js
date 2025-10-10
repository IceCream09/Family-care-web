const { app } = require('@azure/functions');
const { generateUploadSasUrl } = require('../shared/storageHelper');
const { randomUUID } = require('crypto');

app.http('getUploadUrl', {
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    context.log('Processing getUploadUrl request');

    try {
      // Parse request body
      const body = await request.json();
      const { userId, filename, contentType } = body;

      // Validate input
      if (!userId || !filename) {
        return {
          status: 400,
          jsonBody: {
            error: 'Missing required fields: userId and filename are required'
          }
        };
      }

      // Generate blob path: photos/{userId}/{YYYY-MM-DD}/{uuid}{ext}
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
      const uuid = randomUUID();
      const ext = filename.includes('.') ? filename.substring(filename.lastIndexOf('.')) : '';
      const blobPath = `${userId}/${dateStr}/${uuid}${ext}`;

      // Generate SAS URL
      const { sasUrl, blobUrl, expiresAt } = await generateUploadSasUrl(blobPath, 10);

      return {
        status: 200,
        jsonBody: {
          sasUrl,
          blobUrl,
          blobPath,
          expiresAt
        }
      };
    } catch (error) {
      context.error('Error in getUploadUrl:', error);
      
      // Check if it's a missing env var error
      if (error.message.includes('STORAGE_CONNECTION')) {
        return {
          status: 500,
          jsonBody: {
            error: 'Server configuration error: STORAGE_CONNECTION environment variable is not set. Please contact the administrator.'
          }
        };
      }

      return {
        status: 500,
        jsonBody: {
          error: 'Internal server error while generating upload URL',
          details: error.message
        }
      };
    }
  }
});
