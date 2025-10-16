/**
 * Payments API Routes
 * GET /api/payments - List payments
 * POST /api/payments - Create a new payment
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '@/integrations/supabase/client';
import {
  withApiHandler,
  successResponse,
  errorResponse,
  createApiError,
  checkMethod,
  getPaginationParams,
  validateRequestBody,
  handleValidationError,
} from '@/lib/api/utils';
import { createPaymentSchema } from '@/lib/api/validations';
import { ApiErrorCode, HttpStatus } from '@/lib/api/types';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  // GET /api/payments
  if (req.method === 'GET') {
    await handleGetPayments(req, res);
    return;
  }

  // POST /api/payments
  if (req.method === 'POST') {
    await handleCreatePayment(req, res);
    return;
  }

  checkMethod(req, res, ['GET', 'POST']);
}

async function handleGetPayments(req: NextApiRequest, res: NextApiResponse) {
  const { page, limit, offset } = getPaginationParams(req);
  const { order_id, venue_id, payment_method } = req.query;

  let query = supabase
    .from('payments')
    .select('*', { count: 'exact' })
    .range(offset, offset + limit - 1)
    .order('processed_at', { ascending: false });

  // Apply filters
  if (order_id) {
    query = query.eq('order_id', order_id as string);
  }
  if (venue_id) {
    query = query.eq('venue_id', venue_id as string);
  }
  if (payment_method) {
    query = query.eq('payment_method', payment_method as string);
  }

  const { data, error, count } = await query;

  if (error) {
    throw error;
  }

  successResponse(res, data, HttpStatus.OK, {
    page,
    limit,
    total: count || 0,
    hasMore: count ? offset + limit < count : false,
  });
}

async function handleCreatePayment(req: NextApiRequest, res: NextApiResponse) {
  // Validate request body
  const validation = validateRequestBody(createPaymentSchema, req.body);

  if (!validation.success) {
    handleValidationError(res, validation.errors);
    return;
  }

  const paymentData = validation.data;

  // Verify order exists
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id, total, status')
    .eq('id', paymentData.order_id)
    .single();

  if (orderError || !order) {
    errorResponse(
      res,
      createApiError(ApiErrorCode.NOT_FOUND, 'Order not found'),
      HttpStatus.NOT_FOUND
    );
    return;
  }

  // Business logic: Check if order is already paid
  if (order.status === 'PAID') {
    errorResponse(
      res,
      createApiError(
        ApiErrorCode.ORDER_ALREADY_PAID,
        'Order has already been paid',
        { order_id: order.id }
      ),
      HttpStatus.UNPROCESSABLE_ENTITY
    );
    return;
  }

  // Create payment
  const { data: payment, error: paymentError } = await supabase
    .from('payments')
    .insert({
      ...paymentData,
      processed_at: new Date().toISOString(),
      status: 'COMPLETED',
    })
    .select()
    .single();

  if (paymentError) {
    throw paymentError;
  }

  // Check if order is fully paid and update status
  const { data: allPayments } = await supabase
    .from('payments')
    .select('amount')
    .eq('order_id', order.id)
    .eq('status', 'COMPLETED');

  if (allPayments) {
    const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
    if (totalPaid >= order.total) {
      await supabase
        .from('orders')
        .update({ status: 'PAID', updated_at: new Date().toISOString() })
        .eq('id', order.id);
    }
  }

  successResponse(res, payment, HttpStatus.CREATED);
}

export default withApiHandler(handler);

