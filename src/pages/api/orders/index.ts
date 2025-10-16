/**
 * Orders API Routes
 * GET /api/orders - List orders
 * POST /api/orders - Create a new order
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
import { createOrderSchema } from '@/lib/api/validations';
import { ApiErrorCode, HttpStatus } from '@/lib/api/types';
import type { Order } from '@/types';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  // GET /api/orders - List orders
  if (req.method === 'GET') {
    await handleGetOrders(req, res);
    return;
  }

  // POST /api/orders - Create order
  if (req.method === 'POST') {
    await handleCreateOrder(req, res);
    return;
  }

  // Method not allowed
  checkMethod(req, res, ['GET', 'POST']);
}

async function handleGetOrders(req: NextApiRequest, res: NextApiResponse) {
  const { page, limit, offset } = getPaginationParams(req);
  const { venue_id, status, order_type } = req.query;

  // Build query
  let query = supabase
    .from('orders')
    .select('*, order_items!order_items_order_id_fkey(*)', { count: 'exact' })
    .range(offset, offset + limit - 1)
    .order('created_at', { ascending: false });

  // Apply filters
  if (venue_id) {
    query = query.eq('venue_id', venue_id as string);
  }
  if (status) {
    query = query.eq('status', status as string);
  }
  if (order_type) {
    query = query.eq('order_type', order_type as string);
  }

  const { data, error, count } = await query;

  if (error) {
    throw error;
  }

  successResponse(
    res,
    data,
    HttpStatus.OK,
    {
      page,
      limit,
      total: count || 0,
      hasMore: count ? offset + limit < count : false,
    }
  );
}

async function handleCreateOrder(req: NextApiRequest, res: NextApiResponse) {
  // Validate request body
  const validation = validateRequestBody(createOrderSchema, req.body);
  
  if (!validation.success) {
    handleValidationError(res, validation.errors);
    return;
  }

  const orderData = validation.data;
  const { items, ...orderFields } = orderData;

  // Create order
  const { data: newOrder, error: orderError } = await supabase
    .from('orders')
    .insert({
      ...orderFields,
      items: [], // Deprecated column
      status: 'OPEN',
    })
    .select()
    .single();

  if (orderError) {
    throw orderError;
  }

  // Create order items
  if (items.length > 0) {
    const orderItemsToInsert = items.map((item) => ({
      order_id: newOrder.id,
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
      // Rollback order creation
      await supabase.from('orders').delete().eq('id', newOrder.id);
      throw itemsError;
    }
  }

  // Fetch complete order with items
  const { data: completeOrder, error: fetchError } = await supabase
    .from('orders')
    .select('*, order_items!order_items_order_id_fkey(*)')
    .eq('id', newOrder.id)
    .single();

  if (fetchError) {
    throw fetchError;
  }

  successResponse(res, completeOrder, HttpStatus.CREATED);
}

export default withApiHandler(handler);

