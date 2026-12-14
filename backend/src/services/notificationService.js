/**
 * One place that decides which notifications go out for each event.
 * Functions here are "fire and forget": controllers call them without `await`,
 * so a slow e-mail or SMS provider never delays the API response.
 */
import {
  sendWelcomeEmail,
  sendOrderConfirmationEmail,
  sendOrderStatusEmail,
} from './emailService.js';
import { sendOrderConfirmationSms, sendOrderStatusSms } from './smsService.js';

/** Run a notification task in the background and swallow any error. */
const background = (task) => {
  Promise.resolve()
    .then(task)
    .catch((err) => console.error('[notify] Notification failed:', err.message));
};

export const notifySignup = (user) => background(() => sendWelcomeEmail(user));

export const notifyOrderCreated = (user, order, items) =>
  background(() =>
    Promise.all([
      sendOrderConfirmationEmail(user, order, items),
      sendOrderConfirmationSms(order.phone, order),
    ])
  );

export const notifyOrderStatusChanged = (user, order) =>
  background(() =>
    Promise.all([sendOrderStatusEmail(user, order), sendOrderStatusSms(order.phone, order)])
  );
