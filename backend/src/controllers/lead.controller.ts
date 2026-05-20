import { Response } from 'express';
import { validationResult } from 'express-validator';
import { Lead } from '../models/Lead.model';
import { AuthRequest } from '../types';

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
