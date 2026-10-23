import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import Message from '@/lib/models/MessageModel';
import { authenticateActiveRequest } from '@/utils/authMiddleware';
import contactHandler from '../../message';

export const config = { api: { bodyParser: { sizeLimit: '12kb' } } };

export default async function handler(req, res) {
  if (req.method === 'POST') return contactHandler(req, res);
  if (!['GET', 'PUT', 'DELETE'].includes(req.method)) return res.status(405).json({ message: 'Method Not Allowed' });

  const roles = req.method === 'DELETE' ? ['admin'] : ['admin', 'editor'];
  if (!await authenticateActiveRequest(req, res, roles)) return;

  const { id } = req.query;
  if (!id || !ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid message ID' });

  try {
    await connectToDatabase();
    if (req.method === 'GET') {
      const message = await Message.findById(id);
      return message ? res.status(200).json({ message: 'Message retrieved successfully', data: message }) : res.status(404).json({ message: 'Message not found' });
    }
    if (req.method === 'DELETE') {
      const message = await Message.findByIdAndDelete(id);
      return message ? res.status(200).json({ message: 'Message deleted successfully' }) : res.status(404).json({ message: 'Message not found' });
    }

    const state = req.body?.state;
    if (!['read', 'no-read'].includes(state)) return res.status(400).json({ message: 'Invalid state' });
    const message = await Message.findByIdAndUpdate(id, { state }, { new: true, runValidators: true });
    return message ? res.status(200).json({ message: 'Message updated successfully', data: message }) : res.status(404).json({ message: 'Message not found' });
  } catch (error) {
    console.error('Message controller error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}
