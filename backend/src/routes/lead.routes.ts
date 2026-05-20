import express from 'express';
import { body } from 'express-validator';
import {
  createLead,
  updateLead,
  deleteLead,
} from '../controllers/lead.controller';
import { protect, authorize } from '../middlewares/auth.middleware';

const router = express.Router();

router.use(protect); // All lead routes require authentication

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Lead name is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('source').isIn(['Website', 'Instagram', 'Referral']).withMessage('Invalid source'),
    body('status').optional().isIn(['New', 'Contacted', 'Qualified', 'Lost']),
  ],
  createLead
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty(),
    body('email').optional().isEmail(),
    body('source').optional().isIn(['Website', 'Instagram', 'Referral']),
    body('status').optional().isIn(['New', 'Contacted', 'Qualified', 'Lost']),
  ],
  updateLead
);

router.delete('/:id', authorize('admin'), deleteLead);

export default router;
