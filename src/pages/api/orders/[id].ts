/**
 * Single Order API Routes
 * GET /api/orders/:id - Get order by ID
 * PATCH /api/orders/:id - Update order
 * DELETE /api/orders/:id - Delete order
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '@/integrations/supabase/client';
import {
  withApiHandler,
  successResponse,
  errorResponse,
  createApiError,
  checkMethod,
  validateRequestBody,
  handleValidationError,
} from '@/lib/api/utils';
import { updateOrderSchema } from '@/lib/api/validations';
import { ApiErrorCode, HttpStatus } from '@/lib/api/types';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    errorResponse(
      res,
      createApiError(ApiErrorCode.INVALID_INPUT, 'Invalid order ID'),
      HttpStatus.BAD_REQUEST
    );
    return;
  }

  // GET /api/orders/:id
  if (req.method === 'GET') {
    await handleGetOrder(id, res);
    return;
  }

  // PATCH /api/orders/:id
  if (req.method === 'PATCH') {
    await handleUpdateOrder(id, req, res);
    return;
  }

  // DELETE /api/orders/:id
  if (req.method === 'DELETE') {
    await handleDeleteOrder(id, res);
    return;
  }

  checkMethod(req, res, ['GET', 'PATCH', 'DELETE']);
}

async function handleGetOrder(id: string, res: NextApiResponse) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items!order_items_order_id_fkey(*)')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      errorResponse(
        res,
        createApiError(ApiErrorCode.NOT_FOUND, 'Order not found'),
        HttpStatus.NOT_FOUND
      );
      return;
    }
    throw error;
  }

  successResponse(res, data);
}

async function handleUpdateOrder(
  id: string,
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Validate request body
  const validation = validateRequestBody(updateOrderSchema, req.body);

  if (!validation.success) {
    handleValidationError(res, validation.errors);
    return;
  }

  const updates = validation.data;
  const { items, ...orderUpdates } = updates;

  // Update order
  const updatePayload = {
    ...orderUpdates,
    updated_at: new Date().toISOString(),
  };

  // If items are provided, handle them separately
  if (items) {
    // Delete existing items
    const { error: deleteError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', id);

    if (deleteError) {
      throw deleteError;
    }

    // Insert new items
    if (items.length > 0) {
      const orderItemsToInsert = items.map((item) => ({
        order_id: id,
        menu_product_id: item.menu_product_id,
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        notes: item.notes || '',
        station: item.station,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

      if (itemsError) {
        throw itemsError;
      }
    }
  }

  // Update order fields
  const { data: updatedOrder, error: updateError } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', id)
    .select('*, order_items!order_items_order_id_fkey(*)')
    .single();

  if (updateError) {
    if (updateError.code === 'PGRST116') {
      errorResponse(
        res,
        createApiError(ApiErrorCode.NOT_FOUND, 'Order not found'),
        HttpStatus.NOT_FOUND
      );
      return;
    }
    throw updateError;
  }

  successResponse(res, updatedOrder);
}

async function handleDeleteOrder(id: string, res: NextApiResponse) {
  // Delete order items first (cascade should handle this, but being explicit)
  await supabase.from('order_items').delete().eq('order_id', id);

  // Delete order
  const { error } = await supabase.from('orders').delete().eq('id', id);

  if (error) {
    if (error.code === 'PGRST116') {
      errorResponse(
        res,
        createApiError(ApiErrorCode.NOT_FOUND, 'Order not found'),
        HttpStatus.NOT_FOUND
      );
      return;
    }
    throw error;
  }

  successResponse(res, { deleted: true }, HttpStatus.OK);
}

export default withApiHandler(handler);

