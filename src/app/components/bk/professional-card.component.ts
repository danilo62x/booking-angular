import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { AvatarComponent } from '../ui/avatar.component';
import { IconComponent } from '../ui/icon-base.component';
import type { Professional } from '../../data/types';

@Component({
  selector: 'app-professional-card',
  standalone: true,
  imports: [TranslocoModule, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (selectable) {
        <button
          type="button"
          (click)="select.emit(professional)"
          [class]="
            'surface-card flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition hover:border-brand-300 ' +
            (selected ? 'border-brand-500 ring-1 ring-brand-500' : '')
          "
        >
          <app-avatar [src]="professional.avatar" [name]="professional.name" size="lg" [status]="professional.active ? 'online' : 'offline'" />
          <div class="min-w-0">
            <p class="truncate font-semibold text-heading">{{ professional.name }}</p>
            <p class="truncate text-sm text-muted">{{ t('specialties.' + professional.specialty) }}</p>
            <div class="mt-1 flex items-center gap-1 text-sm text-warning-500">
              <app-icon name="star" [size]="14" />
              <span class="font-medium text-heading">{{ professional.rating.toFixed(1) }}</span>
            </div>
          </div>
          @if (selected) {
            <span class="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white">
              <app-icon name="check" [size]="14" [strokeWidth]="2.5" />
            </span>
          }
        </button>
      } @else {
        <div class="surface-card flex flex-col items-center rounded-2xl border p-6 text-center">
          <app-avatar [src]="professional.avatar" [name]="professional.name" size="xl" />
          <p class="mt-4 font-semibold text-heading">{{ professional.name }}</p>
          <p class="text-sm text-muted">{{ t('specialties.' + professional.specialty) }}</p>
          <div class="mt-2 flex items-center gap-1 text-sm text-warning-500">
            <app-icon name="star" [size]="15" />
            <span class="font-medium text-heading">{{ professional.rating.toFixed(1) }}</span>
          </div>
          <p class="mt-3 text-sm text-muted">{{ professional.bio }}</p>
        </div>
      }
    </ng-container>
  `,
})
export class ProfessionalCardComponent {
  @Input({ required: true }) professional!: Professional;
  @Input() selected = false;
  @Input() selectable = false;
  @Output() select = new EventEmitter<Professional>();
}
