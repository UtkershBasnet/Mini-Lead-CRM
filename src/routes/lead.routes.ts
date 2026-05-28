import { Router } from 'express';
import {
  createLead,
  getLeads,
  getLeadById,
  updateLead,
  deleteLead,
  updateLeadStatus,
  bulkCreateLeads,
  bulkUpdateLeads
} from '../controllers/lead.controller';
import { 
  validate, 
  createLeadSchema, 
  updateLeadSchema, 
  statusUpdateSchema, 
  bulkCreateLeadSchema, 
  bulkUpdateLeadSchema 
} from '../middlewares/validation.middleware';

const router = Router();

// Bulk Operations (Must be placed before /:id routes)
router.post('/bulk', validate(bulkCreateLeadSchema), bulkCreateLeads);
router.put('/bulk', validate(bulkUpdateLeadSchema), bulkUpdateLeads);

router.post('/', validate(createLeadSchema), createLead);
router.get('/', getLeads);
router.get('/:id', getLeadById);
router.put('/:id', validate(updateLeadSchema), updateLead);
router.delete('/:id', deleteLead);
router.patch('/:id/status', validate(statusUpdateSchema), updateLeadStatus);

export default router;
