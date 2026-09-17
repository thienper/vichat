import * as webpush from 'web-push';

function generateVapidKeys() {
  const vapidKeys = webpush.generateVAPIDKeys();
  console.log('====================================');
  console.log('✅ Generated VAPID Keys for Web Push:');
  console.log('====================================');
  console.log(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
  console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
  console.log(`VAPID_SUBJECT_MAIL=mailto:admin@vichat.click`);
  console.log('====================================');
  console.log('Copy the keys above into your backend/.env and frontend/.env.local if needed.');
}

generateVapidKeys();
