const { BlobServiceClient, StorageSharedKeyCredential, generateBlobSASQueryParameters, BlobSASPermissions } = require('@azure/storage-blob');
const { TableClient } = require('@azure/data-tables');

let blobServiceClient = null;
let tableClient = null;

/**
 * Initialize Azure Storage clients using connection string from environment
 */
function initStorage() {
  const connectionString = process.env.STORAGE_CONNECTION;
  
  if (!connectionString) {
    throw new Error('STORAGE_CONNECTION environment variable is not set. Please configure it in your Static Web App settings.');
  }

  if (!blobServiceClient) {
    blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
  }

  if (!tableClient) {
    tableClient = TableClient.fromConnectionString(connectionString, 'Logs');
  }

  return { blobServiceClient, tableClient };
}

/**
 * Get or create the photos container
 */
async function getPhotosContainer() {
  const { blobServiceClient } = initStorage();
  const containerClient = blobServiceClient.getContainerClient('photos');
  await containerClient.createIfNotExists({
    access: 'blob'
  });
  return containerClient;
}

/**
 * Ensure the Logs table exists
 */
async function ensureLogsTable() {
  const { tableClient } = initStorage();
  await tableClient.createTable().catch(err => {
    // Ignore if table already exists
    if (err.statusCode !== 409) throw err;
  });
  return tableClient;
}

/**
 * Generate a SAS URL for uploading a blob
 * @param {string} blobName - The name of the blob
 * @param {number} expiryMinutes - Minutes until SAS expires (default 10)
 * @returns {Promise<{sasUrl: string, blobUrl: string}>}
 */
async function generateUploadSasUrl(blobName, expiryMinutes = 10) {
  const connectionString = process.env.STORAGE_CONNECTION;
  
  // Parse connection string to get account name and key
  const parts = connectionString.split(';').reduce((acc, part) => {
    const [key, value] = part.split('=', 2);
    if (key && value) acc[key] = value;
    return acc;
  }, {});

  const accountName = parts['AccountName'];
  const accountKey = parts['AccountKey'];

  if (!accountName || !accountKey) {
    throw new Error('Invalid STORAGE_CONNECTION string format');
  }

  const containerClient = await getPhotosContainer();
  const blobClient = containerClient.getBlobClient(blobName);

  // Generate SAS token
  const startsOn = new Date();
  const expiresOn = new Date(startsOn.getTime() + expiryMinutes * 60 * 1000);

  const permissions = BlobSASPermissions.parse('cw'); // create, write
  const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);

  const sasToken = generateBlobSASQueryParameters(
    {
      containerName: 'photos',
      blobName: blobName,
      permissions: permissions,
      startsOn: startsOn,
      expiresOn: expiresOn,
    },
    sharedKeyCredential
  ).toString();

  return {
    sasUrl: `${blobClient.url}?${sasToken}`,
    blobUrl: blobClient.url,
    expiresAt: expiresOn.toISOString()
  };
}

module.exports = {
  initStorage,
  getPhotosContainer,
  ensureLogsTable,
  generateUploadSasUrl
};
