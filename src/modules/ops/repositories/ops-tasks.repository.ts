import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export type OpsTaskType =
  | 'place_order'
  | 'cancel_order'
  | 'schedule_pickup'
  | 'process_refund'
  | 'send_payout'
  | 'order_replacement';

export type OpsTaskStatus = 'open' | 'claimed' | 'completed' | 'failed';

export interface OpsTask {
  id: string;
  task_type: OpsTaskType;
  status: OpsTaskStatus;
  gift_order_id: string | null;
  return_request_id: string | null;
  assigned_to: string | null;
  priority: number;
  metadata: any;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  claimed_at: string | null;
  completed_at: string | null;
}

@Injectable()
export class OpsTasksRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    task_type: OpsTaskType;
    status?: OpsTaskStatus;
    gift_order_id?: string | null;
    return_request_id?: string | null;
    assigned_to?: string | null;
    priority?: number;
    metadata?: any;
  }): Promise<OpsTask> {
    const { data: result, error } = await this.databaseService.client
      .from('ops_tasks')
      .insert({
        ...data,
        status: data.status || 'open',
        priority: data.priority || 5,
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create ops task: ${error?.message}`);
    }

    return result as OpsTask;
  }

  async findById(id: string): Promise<OpsTask | null> {
    const { data, error } = await this.databaseService.client
      .from('ops_tasks')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as OpsTask;
  }

  async findByStatus(status: OpsTaskStatus): Promise<OpsTask[]> {
    const { data, error } = await this.databaseService.client
      .from('ops_tasks')
      .select('*')
      .eq('status', status)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch ops tasks: ${error.message}`);
    }

    return (data || []) as OpsTask[];
  }

  async update(id: string, updates: Partial<OpsTask>): Promise<OpsTask> {
    const { data, error } = await this.databaseService.client
      .from('ops_tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update ops task: ${error?.message}`);
    }

    return data as OpsTask;
  }
}

