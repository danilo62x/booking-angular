import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { CATEGORIES, searchServices } from '../../data/query';
import type { Service, ServiceCategory } from '../../data/types';
import { IconComponent } from '../../components/ui/icon-base.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { ServiceCardComponent } from '../../components/bk/service-card.component';

@Component({
  selector: 'app-services-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent, EmptyStateComponent, ServiceCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="text-center">
        <h1 class="text-2xl font-bold text-heading sm:text-3xl">{{ t('services.title') }}</h1>
        <p class="mt-2 text-muted">{{ t('services.subtitle') }}</p>
      </div>

      <div class="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="18" />
          </span>
          <input
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
            [placeholder]="t('services.searchPlaceholder')"
            class="h-11 w-full rounded-lg border border-themed bg-card-bg pl-10 pr-3 text-sm text-body focus-ring surface-card"
          />
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="category.set('')"
            [class]="
              'h-10 rounded-lg border px-4 text-sm font-medium transition ' +
              (category() === '' ? 'border-brand-500 bg-brand-500 text-white' : 'border-themed text-body hover:border-brand-300')
            "
          >{{ t('common.all') }}</button>
          @for (c of categories; track c) {
            <button
              type="button"
              (click)="category.set(c)"
              [class]="
                'h-10 rounded-lg border px-4 text-sm font-medium transition ' +
                (category() === c ? 'border-brand-500 bg-brand-500 text-white' : 'border-themed text-body hover:border-brand-300')
              "
            >{{ t('categories.' + c) }}</button>
          }
        </div>
      </div>

      @if (filtered().length === 0) {
        <div class="mt-12">
          <app-empty-state icon="tag" [title]="t('services.empty')" />
        </div>
      } @else {
        <div class="mt-10 space-y-12">
          @for (group of grouped(); track group.cat) {
            <div>
              <h2 class="mb-5 text-lg font-semibold text-heading">{{ t('categories.' + group.cat) }}</h2>
              <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                @for (s of group.items; track s.id) {
                  <app-service-card [service]="s" />
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ServicesPageComponent {
  private data = inject(BookingDataService);

  readonly categories = CATEGORIES;
  query = signal('');
  category = signal<ServiceCategory | ''>('');

  protected filtered = computed(() => {
    let out = this.data.services().filter((s) => s.active);
    const cat = this.category();
    if (cat) out = out.filter((s) => s.category === cat);
    return searchServices(out, this.query());
  });

  protected grouped = computed(() => {
    const map = new Map<ServiceCategory, Service[]>();
    for (const s of this.filtered()) {
      const arr = map.get(s.category) ?? [];
      arr.push(s);
      map.set(s.category, arr);
    }
    return [...map.entries()].map(([cat, items]) => ({ cat, items }));
  });

  constructor() {
    usePageTitle('services.title');
  }
}
