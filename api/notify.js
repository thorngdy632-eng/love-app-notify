const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  if (req.headers['x-app-secret'] !== process.env.APP_SHARED_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  const { recipientToken, senderName, body, type, sentAtMillis } = req.body || {};
  if (!recipientToken || !senderName) {
    return res.status(400).json({ error: 'missing fields' });
  }

  try {
    const timeLabel = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Phnom_Penh',
    }).format(new Date(Number(sentAtMillis) || Date.now()));

    const message = {
      token: recipientToken,
      notification: {
        title: senderName,
        body: `${body || ''}  ·  ${timeLabel}`,
      },
      data: {
        type: type || 'text',
        senderName,
        body: body || '',
        sentAtMillis: String(sentAtMillis || Date.now()),
        click_action: 'FLUTTER_NOTIFICATION_CLICK',
      },
      android: {
        priority: 'high',
        notification: {
          channel_id: 'high_importance_channel',
          sound: 'cat',
          priority: 'max',
          notification_priority: 'PRIORITY_MAX',
        },
      },
    };

    console.log('[NOTIFY DEBUG] Full payload:', JSON.stringify(message, null, 2));

    const response = await admin.messaging().send(message);
    res.status(200).json({ ok: true, id: response });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
};
