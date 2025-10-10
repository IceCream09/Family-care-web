const { app } = require('@azure/functions');
const { ensureLogsTable } = require('../shared/storageHelper');

app.http('getStatus', {
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    context.log('Processing getStatus request');

    try {
      // Get user from query parameter
      const user = request.query.get('user');

      if (!user) {
        return {
          status: 400,
          jsonBody: {
            error: 'Missing required query parameter: user'
          }
        };
      }

      // Ensure table exists
      const tableClient = await ensureLogsTable();

      // Query logs for the user
      const entities = [];
      const queryResults = tableClient.listEntities({
        queryOptions: {
          filter: `PartitionKey eq '${user}'`
        }
      });

      for await (const entity of queryResults) {
        entities.push({
          id: entity.rowKey,
          userId: entity.partitionKey,
          date: entity.date,
          taskType: entity.taskType,
          title: entity.title,
          caption: entity.caption,
          amount: entity.amount,
          duration: entity.duration,
          photoPath: entity.photoPath,
          createdAt: entity.createdAt
        });
      }

      // Sort by createdAt descending
      entities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return {
        status: 200,
        jsonBody: {
          user,
          count: entities.length,
          logs: entities
        }
      };
    } catch (error) {
      context.error('Error in getStatus:', error);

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
          error: 'Internal server error while fetching status',
          details: error.message
        }
      };
    }
  }
});
