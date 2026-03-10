import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { GoogleDriveAdapter } from '../adapters/storage/GoogleDriveAdapter';
import type { IStorageAdapter } from '../adapters/storage/IStorageAdapter';
import { config } from '../config';

declare module 'fastify' {
  interface FastifyInstance {
    storage: IStorageAdapter;
  }
}

const storagePlugin: FastifyPluginAsync = async (fastify) => {
  let adapter: IStorageAdapter;

  if (config.STORAGE_ADAPTER === 'google-drive') {
    adapter = new GoogleDriveAdapter(fastify.db);
  } else {
    // Local adapter for dev/test — just logs instead of uploading
    adapter = {
      async uploadFile(opts) { console.log('[LocalStorage] Upload:', opts.fileName); return { fileId: `local-${Date.now()}`, webViewLink: '#' }; },
      async getFileUrl(fileId) { return `#${fileId}`; },
      async deleteFile() {},
      async createFolder(name) { return { folderId: `folder-${name}` }; },
      async grantReadAccess() {},
      async healthCheck() { return true; },
    };
  }

  fastify.decorate('storage', adapter);
};

export default fp(storagePlugin, { name: 'storage', dependencies: ['database'] });
