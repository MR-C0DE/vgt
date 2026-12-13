import { afterEach, expect, it, vi } from 'vitest';
import emailService from '../utils/emailService';

afterEach(() => vi.restoreAllMocks());

it.each(['VGT@LIVE.CA', 'visitor@example.org'])('routes contact mail for %s', async email => {
  const send = vi.spyOn(emailService.transporter, 'sendMail').mockResolvedValue({ messageId: 'test' });
  const result = await emailService.sendNewMessageNotifications({
    firstname: 'Jean', lastname: 'Dupont', email, telephone: '',
    object: 'Service', message: 'Bonjour à vous.',
  });
  expect(result.success).toBe(true);
  const deliveries = send.mock.calls.map(([options]) => options.to);
  expect(deliveries[0]).toEqual(emailService.notificationEmails);
  expect(deliveries[0]).not.toContain('vgt@live.ca');
  expect(deliveries.slice(1)).toEqual(email === 'VGT@LIVE.CA' ? [] : [[email]]);
});
