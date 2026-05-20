import { Response } from 'express';
import { validationResult } from 'express-validator';
import { Lead } from '../models/Lead.model';
import { AuthRequest } from '../types';

export const getLeads = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    // Build query filters
    let query: any = {};

    // Status filter
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    // Source filter
    if (req.query.source && req.query.source !== 'all') {
      query.source = req.query.source;
    }

    // Search filter (name or email)
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    // Sorting
    const sortOptions: any = {};
    if (req.query.sortBy === 'oldest') {
      sortOptions.createdAt = 1;
    } else {
      sortOptions.createdAt = -1; // default: latest
    }

    const leads = await Lead.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email');

    const totalLeads = await Lead.countDocuments(query);
    const totalPages = Math.ceil(totalLeads / limit);

    res.status(200).json({
      success: true,
      data: {
        leads,
        pagination: {
          currentPage: page,
          totalPages,
          totalLeads,
          limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

export const exportLeadsCSV = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    let query: any = {};

    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }
    if (req.query.source && req.query.source !== 'all') {
      query.source = req.query.source;
    }
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const leads = await Lead.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    const csvHeaders = ['Name', 'Email', 'Status', 'Source', 'Created By', 'Created At'];
    const csvRows = leads.map((lead: any) => [
      `"${lead.name}"`,
      `"${lead.email}"`,
      lead.status,
      lead.source,
      `"${lead.createdBy.name}"`,
      new Date(lead.createdAt).toLocaleString(),
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=leads_${Date.now()}.csv`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

export const createLead = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        errors: errors.array(),
      });
      return;
    }

    const { name, email, status, source } = req.body;

    const lead = await Lead.create({
      name,
      email,
      status,
      source,
      createdBy: req.user?._id,
    });

    res.status(201).json({
      success: true,
      data: lead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

export const updateLead = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      res.status(404).json({
        success: false,
        error: 'Lead not found',
      });
      return;
    }

    const { name, email, status, source } = req.body;

    lead.name = name || lead.name;
    lead.email = email || lead.email;
    lead.status = status || lead.status;
    lead.source = source || lead.source;

    const updatedLead = await lead.save();

    res.status(200).json({
      success: true,
      data: updatedLead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

export const deleteLead = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      res.status(404).json({
        success: false,
        error: 'Lead not found',
      });
      return;
    }

    await lead.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
      message: 'Lead deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};
