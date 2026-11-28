import { Router } from 'express';
import Address from '../models/Address.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
const router = Router();
router.use(requireAuth);
router.get('/', asyncHandler(async (req,res) => res.json({ addresses: await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 }) })));
router.post('/', asyncHandler(async (req,res) => {
  const { nickname, type, street, suite, city, governorate, zip, isDefault } = req.body;
  if (!nickname?.trim() || !street?.trim()) return res.status(400).json({ message: 'Address name and street are required.' });
  const address = await Address.create({ nickname, type, street, suite, city, governorate, zip, isDefault, user: req.user._id });
  res.status(201).json({ message: 'Address added.', address });
}));
router.patch('/:id', asyncHandler(async (req,res) => {
  const allowed = {};
  for (const key of ['nickname','type','street','suite','city','governorate','zip','isDefault']) if (req.body[key] !== undefined) allowed[key] = req.body[key];
  const address = await Address.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: allowed }, { new: true, runValidators: true });
  if (!address) return res.status(404).json({ message: 'Address not found.' });
  res.json({ message: 'Address updated.', address });
}));
router.delete('/:id', asyncHandler(async (req,res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) return res.status(404).json({ message: 'Address not found.' });
  res.json({ message: 'Address deleted.' });
}));
export default router;
