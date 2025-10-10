const { TableClient } = require('@azure/data-tables');
const crypto = require('crypto');

module.exports = async function (context, req) {
  context.log('logTask function triggered');

  try {
    // Parse request body
    const { userId, taskType, date, amount, duration, note, photoPath } = req.body || {};

    // Validate required fields
    if (!userId || !taskType) {
      context.res = {
        status: 400,
        body: { error: 'Missing required fields: userId, taskType' }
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

    // Initialize TableClient
    const tableName = 'Logs';
    const tableClient = TableClient.fromConnectionString(connectionString, tableName);

    // Ensure table exists
    await tableClient.createTable().catch(err => {
      // Ignore error if table already exists
      if (err.statusCode !== 409) {
        throw err;
      }
    });

    // Create entity
    // PartitionKey = userId
    // RowKey = ISO timestamp + UUID for uniqueness
    const timestamp = new Date().toISOString();
    const uniqueId = crypto.randomUUID();
    const rowKey = `${timestamp}_${uniqueId}`;

    const entity = {
      partitionKey: userId,
      rowKey: rowKey,
      taskType: taskType,
      timestamp: timestamp,
      date: date || timestamp.split('T')[0], // Use provided date or current date (YYYY-MM-DD)
      amount: amount !== undefined ? amount : null,
      duration: duration !== undefined ? duration : null,
      note: note || '',
      photoPath: photoPath || ''
    };

    // Upsert entity (insert or update if exists)
    await tableClient.upsertEntity(entity, 'Merge');

    context.log(`Task logged successfully: ${taskType} for user ${userId}`);

    // Return success response
    context.res = {
      status: 200,
      body: {
        success: true,
        entityId: rowKey,
        message: 'Task logged successfully'
      }
    };

  } catch (error) {
    context.log.error('Error in logTask:', error);
    context.res = {
      status: 500,
      body: { error: 'Internal server error', details: error.message }
    };
  }
};
