import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { BadgeComponent } from '../ui/badge.component';
import { formatCurrency } from '../../lib/format';
import type { Service } from '../../data/types';

@Component({
  selector: 'app-service-card',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="surface-card group flex flex-col overflow-hidden rounded-2xl border transition hover:shadow-theme-md">
      <div class="relative h-44 overflow-hidden">
        <img [src]="service.photo" [alt]="service.name" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        <div class="absolute left-3 top-3">
          <app-badge color="brand" variant="solid">{{ t('categories.' + service.category) }}</app-badge>
        </div>
      </div>
      <div class="flex flex-1 flex-col p-5">
        <h3 class="text-base font-semibold text-heading">{{ service.name }}</h3>
        <p class="mt-1 line-clamp-2 text-sm text-muted">{{ service.description }}</p>
        <div class="mt-4 flex items-center gap-4 text-sm text-muted">
          <span class="inline-flex items-center gap-1.5">
            <app-icon name="clock" [size]="15" /> {{ service.duration }} {{ t('common.minutes') }}
          </span>
          <span class="font-semibold text-brand-600 dark:text-brand-400">{{ price() }}</span>
        </div>
        <div class="mt-5 flex-1"></div>
        @if (selectable) {
          <button
            type="button"
            (click)="book.emit(service)"
            class="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="calendar" [size]="16" /> {{ t('services.book') }}
          </button>
        } @else {
          <a
            [routerLink]="['/agendar']"
            [queryParams]="{ servico: service.slug }"
            class="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="calendar" [size]="16" /> {{ t('services.book') }}
          </a>
        }
      </div>
    </div>
  `,
})
export class ServiceCardComponent {
  private transloco = inject(TranslocoService);
  @Input({ required: true }) service!: Service;
  /** when true, emit (book) instead of linking into the wizard */
  @Input() selectable = false;
  @Output() book = new EventEmitter<Service>();

  price() {
    return formatCurrency(this.service.price, this.transloco.getActiveLang());
  }
}
