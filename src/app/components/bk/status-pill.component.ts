import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import type { AppointmentStatus } from '../../data/types';

type BadgeColor = 'warning' | 'brand' | 'success' | 'error';

const COLOR: Record<AppointmentStatus, BadgeColor> = {
  pendente: 'warning',
  confirmado: 'brand',
  concluido: 'success',
  cancelado: 'error',
};

@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="color" [dot]="true">{{ 'appointmentStatuses.' + status | transloco }}</app-badge>
  `,
})
export class StatusPillComponent {
  @Input({ required: true }) status!: AppointmentStatus;
  get color(): BadgeColor {
    return COLOR[this.status];
  }
}
