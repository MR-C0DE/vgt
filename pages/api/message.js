import { createHash } from 'node:crypto';
import { connectToDatabase } from '@/lib/mongodb';
import Message from '@/lib/models/MessageModel';
import emailService from "../../utils/emailService";
import { enforceRateLimit } from '@/utils/rateLimit';
import { isAllowedContactOrigin, validateContactSubmission } from '@/utils/contactProtection';

export const config = { api: { bodyParser: { sizeLimit: '12kb' } } };

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method Not Allowed' });
  }
  if (!isAllowedContactOrigin(req)) return res.status(403).json({ message: 'Request refused' });
  if (!enforceRateLimit(req, res, { name: 'contact', limit: 3, windowMs: 15 * 60_000 })) return;

  try {
    const validation = validateContactSubmission(req.body);
    if (!validation.ok) {
      if (validation.status === 200) return res.status(200).json({ message: 'Form submission successful' });
      return res.status(validation.status).json({ message: 'Invalid form submission' });
    }
    const { firstname, lastname, email, telephone, object, message, language } = validation.data;
    await connectToDatabase();

    await Message.init();
    const cutoff = new Date(Date.now() - 30 * 60_000);
    const duplicate = await Message.exists({ email, message, date: { $gte: cutoff } });
    if (duplicate) return res.status(200).json({ message: 'Form submission successful' });

    // Release an expired reservation while keeping the original message in the inbox.
    const submissionKey = createHash('sha256').update(JSON.stringify([email, message])).digest('hex');
    await Message.updateOne({ submissionKey, date: { $lt: cutoff } }, { $unset: { submissionKey: 1 } });

    // Sauvegarder dans la base de données
    const insertResult = await Message.create({
      submissionKey,
      firstname,
      lastname,
      email,
      telephone: telephone || "000-000-000",
      objet: object,
      message,
      date: new Date(),
      state: "no-read",
    });

    // Envoyer les notifications par email
    const emailResult = await emailService.sendNewMessageNotifications(
      { firstname, lastname, email, telephone, object, message },
      language
    );

    if (!emailResult.success) {
      console.warn('Email notifications failed but message was saved:', emailResult.error);
    }

    // Réponse réussie
    return res.status(200).json({ message: 'Form submission successful', id: insertResult._id });
    
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.submissionKey) {
      return res.status(200).json({ message: 'Form submission successful' });
    }
    // Gérer les erreurs
    console.error(error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}
