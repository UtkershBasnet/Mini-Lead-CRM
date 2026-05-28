import prisma from '../db/prisma';
import { Status, Lead } from '@prisma/client';
import { isValidTransition } from '../utils/stateMachine';
import { getCache, setCache, invalidateCache } from '../utils/redis';

export class LeadService {
  static async createLead(data: { name: string; email: string; phone?: string; source?: string }): Promise<Lead> {
    const existing = await prisma.lead.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new Error('Email already exists');
    }
    return await prisma.lead.create({ data });
  }

  static async getLeads(status?: Status): Promise<Lead[]> {
    const filter = status ? { status } : {};
    return await prisma.lead.findMany({ where: filter });
  }

  static async getLeadById(id: string): Promise<{ lead: Lead | null, source: 'cache' | 'db' }> {
    const cacheKey = `lead:${id}`;
    
    // Check Cache
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      console.log(`[CACHE HIT] Fetched ${cacheKey} from Redis`);
      return { lead: JSON.parse(cachedData) as Lead, source: 'cache' };
    }

    // Cache Miss -> Fetch from DB
    console.log(`[CACHE MISS] Fetched ${cacheKey} from PostgreSQL`);
    const lead = await prisma.lead.findUnique({ where: { id } });
    
    // Store in Cache (1 hour TTL)
    if (lead) {
      await setCache(cacheKey, JSON.stringify(lead), 3600);
    }

    return { lead, source: 'db' };
  }

  static async updateLead(id: string, updateData: { name?: string; email?: string; phone?: string; source?: string }): Promise<Lead> {
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      throw new Error('Lead not found');
    }

    if (updateData.email && updateData.email !== existing.email) {
      const emailTaken = await prisma.lead.findUnique({ where: { email: updateData.email } });
      if (emailTaken) {
        throw new Error('Email is already taken');
      }
    }

    const lead = await prisma.lead.update({ where: { id }, data: updateData });
    
    // Write-Through Cache
    await setCache(`lead:${id}`, JSON.stringify(lead), 3600);
    
    return lead;
  }

  static async deleteLead(id: string): Promise<void> {
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      throw new Error('Lead not found');
    }
    await prisma.lead.delete({ where: { id } });
    
    // Invalidate Cache
    await invalidateCache(`lead:${id}`);
  }

  static async updateLeadStatus(id: string, status: Status): Promise<Lead> {
    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      throw new Error('Lead not found');
    }

    if (!isValidTransition(lead.status, status)) {
      throw new Error(`Invalid status transition from ${lead.status} to ${status}`);
    }

    const updatedLead = await prisma.lead.update({ where: { id }, data: { status } });
    
    // Write-Through Cache
    await setCache(`lead:${id}`, JSON.stringify(updatedLead), 3600);

    return updatedLead;
  }

  static async bulkCreateLeads(leadsData: Array<{ name: string; email: string; phone?: string; source?: string }>) {
    const results = [];
    let successful = 0;
    let failed = 0;

    for (let i = 0; i < leadsData.length; i++) {
      try {
        const lead = await this.createLead(leadsData[i]);
        successful++;
        results.push({ index: i, success: true, lead });
      } catch (err: any) {
        failed++;
        results.push({ index: i, success: false, error: err.message || 'Failed to create' });
      }
    }
    return { total: leadsData.length, successful, failed, results };
  }

  static async bulkUpdateLeads(leadsData: Array<{ id: string; name?: string; email?: string; phone?: string; source?: string }>) {
    const results = [];
    let successful = 0;
    let failed = 0;

    for (let i = 0; i < leadsData.length; i++) {
      const { id, ...updateData } = leadsData[i];
      try {
        const lead = await this.updateLead(id, updateData);
        successful++;
        results.push({ index: i, success: true, lead });
      } catch (err: any) {
        failed++;
        results.push({ index: i, success: false, error: err.message || 'Failed to update' });
      }
    }
    return { total: leadsData.length, successful, failed, results };
  }
}
