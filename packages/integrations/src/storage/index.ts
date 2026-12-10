import type { ObjectStorage } from '@pipeline/domain';
import type { IntegrationsConfig } from '../config';
import { createCloudinaryObjectStorage } from './cloudinary';
import { createS3ObjectStorage } from './s3';

export const createObjectStorage = (cfg: IntegrationsConfig['storage']): ObjectStorage =>
  cfg.provider === 'cloudinary' ? createCloudinaryObjectStorage(cfg) : createS3ObjectStorage(cfg);
