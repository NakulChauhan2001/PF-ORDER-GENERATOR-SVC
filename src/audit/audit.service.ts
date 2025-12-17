import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface AuditEventData {
  entityType: string;
  entityId: string;
  eventType: string;
  actorType: 'user' | 'system' | 'ops';
  actorId?: string;
  beforeState?: any;
  afterState?: any;
  changes?: any;
  metadata?: any;
}

@Injectable()
export class AuditService {
  constructor(private readonly databaseService: DatabaseService) {}

  async logEvent(eventData: AuditEventData): Promise<void> {
    try {
      await this.databaseService.client.from('audit_events').insert({
        entity_type: eventData.entityType,
        entity_id: eventData.entityId,
        event_type: eventData.eventType,
        actor_type: eventData.actorType,
        actor_id: eventData.actorId || null,
        before_state: eventData.beforeState || null,
        after_state: eventData.afterState || null,
        changes: eventData.changes || null,
        metadata: eventData.metadata || null,
      });
    } catch (error) {
      // Log error but don't throw - audit failures shouldn't break the main flow
      console.error('Failed to log audit event:', error);
    }
  }

  async logStateChange(
    entityType: string,
    entityId: string,
    eventType: string,
    beforeState: any,
    afterState: any,
    actorType: 'user' | 'system' | 'ops' = 'system',
    actorId?: string,
    metadata?: any,
  ): Promise<void> {
    const changes = this.computeChanges(beforeState, afterState);

    await this.logEvent({
      entityType,
      entityId,
      eventType,
      actorType,
      actorId,
      beforeState,
      afterState,
      changes,
      metadata,
    });
  }

  private computeChanges(before: any, after: any): any {
    if (!before || !after) {
      return null;
    }

    const changes: any = {};
    const allKeys = new Set([
      ...Object.keys(before),
      ...Object.keys(after),
    ]);

    for (const key of allKeys) {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        changes[key] = {
          from: before[key],
          to: after[key],
        };
      }
    }

    return changes;
  }
}

