const { TableClient } = require('@azure/data-tables');
const crypto = require('crypto');

module.exports = async function (context, req) {
  context.log('tasks function triggered', req.method, req.query);

  try {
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

    // Initialize TableClient for Tasks table
    const tableName = 'Tasks';
    const tableClient = TableClient.fromConnectionString(connectionString, tableName);

    // Ensure table exists
    await tableClient.createTable().catch(err => {
      // Ignore error if table already exists
      if (err.statusCode !== 409) {
        throw err;
      }
    });

    // Handle different HTTP methods
    const method = req.method.toUpperCase();

    if (method === 'GET') {
      // GET /api/tasks?family=<familyId>
      const familyId = req.query.family;
      
      if (!familyId) {
        context.res = {
          status: 400,
          body: { error: 'Missing required query parameter: family' }
        };
        return;
      }

      // Query tasks for the family
      const queryIterator = tableClient.listEntities({
        queryOptions: { filter: `PartitionKey eq '${familyId}'` }
      });

      const tasks = [];
      for await (const entity of queryIterator) {
        tasks.push({
          taskId: entity.rowKey,
          familyId: entity.partitionKey,
          title: entity.title || '',
          forWho: entity.forWho || '',
          done: entity.done || false,
          createdAt: entity.createdAt || '',
          completedAt: entity.completedAt || null,
          note: entity.note || '',
          photoPath: entity.photoPath || '',
          lastUpdatedAt: entity.lastUpdatedAt || ''
        });
      }

      context.log(`Retrieved ${tasks.length} tasks for family ${familyId}`);
      context.res = {
        status: 200,
        body: { tasks }
      };

    } else if (method === 'POST') {
      // POST /api/tasks - Create a new task
      const { familyId, title, forWho, note } = req.body || {};

      if (!familyId || !title || !forWho) {
        context.res = {
          status: 400,
          body: { error: 'Missing required fields: familyId, title, forWho' }
        };
        return;
      }

      const taskId = crypto.randomUUID();
      const now = new Date().toISOString();

      const entity = {
        partitionKey: familyId,
        rowKey: taskId,
        title: title,
        forWho: forWho,
        done: false,
        createdAt: now,
        completedAt: null,
        note: note || '',
        photoPath: '',
        lastUpdatedAt: now
      };

      await tableClient.createEntity(entity);

      context.log(`Task created: ${taskId} for family ${familyId}`);
      context.res = {
        status: 201,
        body: {
          success: true,
          task: {
            taskId: entity.rowKey,
            familyId: entity.partitionKey,
            title: entity.title,
            forWho: entity.forWho,
            done: entity.done,
            createdAt: entity.createdAt,
            completedAt: entity.completedAt,
            note: entity.note,
            photoPath: entity.photoPath,
            lastUpdatedAt: entity.lastUpdatedAt
          }
        }
      };

    } else if (method === 'PUT') {
      // PUT /api/tasks - Update an existing task
      const { familyId, taskId, title, forWho, done, completedAt, note, photoPath } = req.body || {};

      if (!familyId || !taskId) {
        context.res = {
          status: 400,
          body: { error: 'Missing required fields: familyId, taskId' }
        };
        return;
      }

      const now = new Date().toISOString();

      // Get existing entity first
      let existingEntity;
      try {
        existingEntity = await tableClient.getEntity(familyId, taskId);
      } catch (error) {
        if (error.statusCode === 404) {
          context.res = {
            status: 404,
            body: { error: 'Task not found' }
          };
          return;
        }
        throw error;
      }

      // Update only provided fields
      const updatedEntity = {
        partitionKey: familyId,
        rowKey: taskId,
        title: title !== undefined ? title : existingEntity.title,
        forWho: forWho !== undefined ? forWho : existingEntity.forWho,
        done: done !== undefined ? done : existingEntity.done,
        createdAt: existingEntity.createdAt,
        completedAt: completedAt !== undefined ? completedAt : existingEntity.completedAt,
        note: note !== undefined ? note : existingEntity.note,
        photoPath: photoPath !== undefined ? photoPath : existingEntity.photoPath,
        lastUpdatedAt: now
      };

      await tableClient.updateEntity(updatedEntity, 'Replace');

      context.log(`Task updated: ${taskId} for family ${familyId}`);
      context.res = {
        status: 200,
        body: {
          success: true,
          task: {
            taskId: updatedEntity.rowKey,
            familyId: updatedEntity.partitionKey,
            title: updatedEntity.title,
            forWho: updatedEntity.forWho,
            done: updatedEntity.done,
            createdAt: updatedEntity.createdAt,
            completedAt: updatedEntity.completedAt,
            note: updatedEntity.note,
            photoPath: updatedEntity.photoPath,
            lastUpdatedAt: updatedEntity.lastUpdatedAt
          }
        }
      };

    } else if (method === 'DELETE') {
      // DELETE /api/tasks?taskId=<id>&family=<familyId>
      const familyId = req.query.family;
      const taskId = req.query.taskId;

      if (!familyId || !taskId) {
        context.res = {
          status: 400,
          body: { error: 'Missing required query parameters: family, taskId' }
        };
        return;
      }

      // Check if entity exists before deleting
      try {
        await tableClient.getEntity(familyId, taskId);
      } catch (error) {
        if (error.statusCode === 404) {
          context.res = {
            status: 404,
            body: { error: 'Task not found' }
          };
          return;
        }
        throw error;
      }

      await tableClient.deleteEntity(familyId, taskId);

      context.log(`Task deleted: ${taskId} for family ${familyId}`);
      context.res = {
        status: 200,
        body: {
          success: true,
          message: 'Task deleted successfully'
        }
      };

    } else {
      context.res = {
        status: 405,
        body: { error: 'Method not allowed' }
      };
    }

  } catch (error) {
    context.log.error('Error in tasks function:', error);
    context.res = {
      status: 500,
      body: { error: 'Internal server error', details: error.message }
    };
  }
};
