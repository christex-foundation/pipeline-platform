import type { EmailProvider } from '@pipeline/domain';
import type { IntegrationsConfig } from '../config';
import { createResendEmailProvider } from './resend';
import { createSmtpEmailProvider } from './smtp';

export const createEmailProvider = (cfg: IntegrationsConfig['email']): EmailProvider =>
  cfg.provider === 'resend' ? createResendEmailProvider(cfg) : createSmtpEmailProvider(cfg);
