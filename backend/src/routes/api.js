import { Router } from 'express';
import { requireAuth } from '../middleware.js';
import { login } from '../controllers/authController.js';
import { getFeed, createJob, getJobDetail } from '../controllers/jobController.js';
import {
  applyToJob,
  getMyApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js';

const router = Router();

// ─── Auth (public) ────────────────────────────────────────────────────────────
router.post('/auth/login', login);

// ─── Jobs ─────────────────────────────────────────────────────────────────────
router.get('/jobs', getFeed);                          // public feed
router.post('/jobs', requireAuth, createJob);          // must be logged in to post
router.get('/jobs/:id', requireAuth, getJobDetail);    // must be logged in to see applicants

// ─── Applications ──────────────────────────────────────────────────────────────
router.post('/jobs/:id/apply', requireAuth, applyToJob);
router.get('/applications/mine', requireAuth, getMyApplications);
router.patch('/applications/:id', requireAuth, updateApplicationStatus);

export default router;
