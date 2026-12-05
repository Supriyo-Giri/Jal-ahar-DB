import { Router } from 'express';
import { createRecordController } from '../controllers/recordController.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export function createRecordRouter(Model) {
  const router = Router();
  const controller = createRecordController(Model);

  // Reference & analytics routes (must be defined before /:id)
  router.get('/thresholds', asyncHandler(controller.getThresholds));
  router.get('/stats', asyncHandler(controller.getStats));
  router.get('/alerts', asyncHandler(controller.listAlerts));

  // Bulk & seeding routes
  router.post('/bulk', asyncHandler(controller.bulkInsertRecords));
  router.post('/seed', asyncHandler(controller.seedRecords));

  // Core CRUD routes
  router.get('/', asyncHandler(controller.listRecords));
  router.post('/', asyncHandler(controller.createRecord));
  router.get('/:id', asyncHandler(controller.getRecordById));
  router.put('/:id', asyncHandler(controller.replaceRecord));
  router.patch('/:id', asyncHandler(controller.updateRecord));
  router.delete('/:id', asyncHandler(controller.deleteRecord));

  return router;
}

export default createRecordRouter();

