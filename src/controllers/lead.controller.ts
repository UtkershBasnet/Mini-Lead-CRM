import { Request, Response } from 'express';
import { LeadService } from '../services/lead.service';
import { Status } from '@prisma/client';

export const createLead = async (req: Request, res: Response) => {
  try {
    const data = req.body as { name: string, email: string, phone?: string, source?: string };
    const lead = await LeadService.createLead(data);
    return res.status(201).json(lead);
  } catch (error: any) {
    if (error.message === 'Email already exists') {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getLeads = async (req: Request, res: Response) => {
  try {
    const status = req.query.status as Status | undefined;
    const leads = await LeadService.getLeads(status);
    return res.status(200).json(leads);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getLeadById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { lead, source } = await LeadService.getLeadById(id);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    return res.status(200).set('X-Cache', source === 'cache' ? 'HIT' : 'MISS').json(lead);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateLead = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const data = req.body as { name?: string, email?: string, phone?: string, source?: string };
    const lead = await LeadService.updateLead(id, data);
    return res.status(200).json(lead);
  } catch (error: any) {
    if (error.message === 'Lead not found') return res.status(404).json({ error: error.message });
    if (error.message === 'Email is already taken') return res.status(400).json({ error: error.message });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteLead = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    await LeadService.deleteLead(id);
    return res.status(200).json({ message: 'Lead deleted successfully' });
  } catch (error: any) {
    if (error.message === 'Lead not found') return res.status(404).json({ error: error.message });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateLeadStatus = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { status } = req.body as { status: Status };
    const lead = await LeadService.updateLeadStatus(id, status);
    return res.status(200).json(lead);
  } catch (error: any) {
    if (error.message === 'Lead not found') return res.status(404).json({ error: error.message });
    if (error.message.startsWith('Invalid status transition')) return res.status(400).json({ error: error.message });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const bulkCreateLeads = async (req: Request, res: Response) => {
  try {
    const leadsData = req.body as Array<{ name: string, email: string, phone?: string, source?: string }>;
    const result = await LeadService.bulkCreateLeads(leadsData);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const bulkUpdateLeads = async (req: Request, res: Response) => {
  try {
    const leadsData = req.body as Array<{ id: string, name?: string, email?: string, phone?: string, source?: string }>;
    const result = await LeadService.bulkUpdateLeads(leadsData);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};
