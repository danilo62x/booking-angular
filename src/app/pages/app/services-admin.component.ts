import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import { CATEGORIES } from '../../data/query';
import type { Service, ServiceCategory } from '../../data/types';
import { formatCurrency } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { DataTableComponent, DataColumn } from '../../components/ui/data-table.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { ServiceModalComponent } from '../../components/bk/service-modal.component';

@Component({
  selector: 'app-services-admin-page',
  standalone: true,
  imports: [
    FormsModule, TranslocoModule, PageHeaderComponent, DataTableComponent, IconComponent,
    BadgeComponent, SwitchToggleComponent, ServiceModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('servicesAdmin.title')" [subtitle]="t('servicesAdmin.subtitle')" [hasAction]="true">
        <button
          type="button"
          (click)="openCreate()"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('servicesAdmin.new') }}
        </button>
      </app-page-header>

      <div class="mb-4 flex flex-wrap gap-3">
        <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="h-10 rounded-lg border border-themed bg-card-bg px-3 text-sm text-body focus-ring surface-card">
          <option [ngValue]="''">{{ t('servicesAdmin.title') }} — {{ t('common.all') }}</option>
          @for (c of categories; track c) { <option [ngValue]="c">{{ t('categories.' + c) }}</option> }
        </select>
      </div>

      <app-data-table [columns]="columns()" [data]="rows()" [pageSize]="8" />

      <app-service-modal [open]="modalOpen()" [service]="editing()" (close)="modalOpen.set(false)" />

      <ng-template #nameCell let-s>
        <div class="flex items-center gap-3">
          <img [src]="s.photo" alt="" class="h-11 w-11 shrink-0 rounded-lg object-cover" />
          <p class="font-medium text-heading">{{ s.name }}</p>
        </div>
      </ng-template>
      <ng-template #categoryCell let-s>
        <app-badge color="gray">{{ t('categories.' + s.category) }}</app-badge>
      </ng-template>
      <ng-template #durationCell let-s>
        <span class="text-muted">{{ s.duration }} {{ t('common.minutes') }}</span>
      </ng-template>
      <ng-template #priceCell let-s>
        <span class="font-semibold text-heading">{{ price(s.price) }}</span>
      </ng-template>
      <ng-template #statusCell let-s>
        <app-switch-toggle size="sm" [checked]="s.active" (changed)="toggle(s)" />
      </ng-template>
      <ng-template #actionsCell let-s>
        <div class="flex justify-end gap-1">
          <button type="button" (click)="openEdit(s)" class="rounded-md p-1.5 text-muted hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-gray-800" [attr.aria-label]="t('common.edit')">
            <app-icon name="edit" [size]="16" />
          </button>
          <button type="button" (click)="remove(s)" class="rounded-md p-1.5 text-muted hover:bg-error-50 hover:text-error-600 dark:hover:bg-error-500/10" [attr.aria-label]="t('common.delete')">
            <app-icon name="trash" [size]="16" />
          </button>
        </div>
      </ng-template>
    </ng-container>
  `,
})
export class ServicesAdminPageComponent {
  private data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  readonly categories = CATEGORIES;
  category = signal<ServiceCategory | ''>('');
  modalOpen = signal(false);
  editing = signal<Service | null>(null);

  private nameCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('nameCell');
  private categoryCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('categoryCell');
  private durationCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('durationCell');
  private priceCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('priceCell');
  private statusCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('statusCell');
  private actionsCell = viewChild.required<TemplateRef<{ $implicit: Service }>>('actionsCell');

  protected rows = computed(() => {
    const cat = this.category();
    return cat ? this.data.services().filter((s) => s.category === cat) : this.data.services();
  });

  protected columns = computed<DataColumn<Service>[]>(() => [
    { key: 'name', header: this.transloco.translate('servicesAdmin.columns.service'), cell: this.nameCell() },
    { key: 'category', header: this.transloco.translate('servicesAdmin.columns.category'), cell: this.categoryCell() },
    { key: 'duration', header: this.transloco.translate('servicesAdmin.columns.duration'), cell: this.durationCell() },
    { key: 'price', header: this.transloco.translate('servicesAdmin.columns.price'), cell: this.priceCell() },
    { key: 'active', header: this.transloco.translate('servicesAdmin.columns.status'), cell: this.statusCell() },
    { key: 'actions', header: '', sortable: false, align: 'right', cell: this.actionsCell() },
  ]);

  price(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }

  openCreate() {
    this.editing.set(null);
    this.modalOpen.set(true);
  }
  openEdit(s: Service) {
    this.editing.set(s);
    this.modalOpen.set(true);
  }
  toggle(s: Service) {
    this.data.toggleServiceActive(s.id);
    this.ui.notifySuccess(this.transloco.translate(s.active ? 'servicesAdmin.deactivated' : 'servicesAdmin.activated'));
  }
  remove(s: Service) {
    this.data.removeService(s.id);
    this.ui.notifySuccess(this.transloco.translate('servicesAdmin.removed'));
  }

  constructor() {
    usePageTitle('servicesAdmin.title');
  }
}
