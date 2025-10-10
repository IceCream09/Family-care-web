const { app } = require('@azure/functions');
const { ensureLogsTable } = require('../shared/storageHelper');
const { randomUUID } = require('crypto');

app.http('logTask', {
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    context.log('Processing logTask request');

    try {
      // Parse request body
      const body = await request.json();
      const { userId, date, taskType, title, caption, amount, duration, photoPath } = body;

      // Validate required fields
      if (!userId) {
        return {
          status: 400,
          jsonBody: {
            error: 'Missing required field: userId'
          }
        };
      }

      // Ensure table exists
      const tableClient = await ensureLogsTable();

      // Create entity
      const id = randomUUID();
      const createdAt = new Date().toISOString();
      
      const entity = {
        partitionKey: userId,
        rowKey: id,
        date: date || new Date().toISOString().split('T')[0],
        taskType: taskType || '',
        title: title || '',
        caption: caption || '',
        amount: amount || '',
        duration: duration || '',
        photoPath: photoPath || '',
        createdAt: createdAt
      };

      // Upsert entity to table
      await tableClient.upsertEntity(entity, 'Replace');

      return {
        status: 200,
        jsonBody: {
          ok: true,
          id,
          createdAt
        }
      };
    } catch (error) {
      context.error('Error in logTask:', error);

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
          error: 'Internal server error while logging task',
          details: error.message
        }
      };
    }
  }
});
