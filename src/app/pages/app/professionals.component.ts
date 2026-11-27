import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import type { Professional } from '../../data/types';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { DataTableComponent, DataColumn } from '../../components/ui/data-table.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { ProfessionalModalComponent } from '../../components/bk/professional-modal.component';

@Component({
  selector: 'app-professionals-page',
  standalone: true,
  imports: [
    TranslocoModule, PageHeaderComponent, DataTableComponent, IconComponent,
    AvatarComponent, SwitchToggleComponent, ProfessionalModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('professionals.title')" [subtitle]="t('professionals.subtitle')" [hasAction]="true">
        <button
          type="button"
          (click)="openCreate()"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('professionals.new') }}
        </button>
      </app-page-header>

      <app-data-table [columns]="columns()" [data]="data.professionals()" [pageSize]="8" />

      <app-professional-modal [open]="modalOpen()" [professional]="editing()" (close)="modalOpen.set(false)" />

      <ng-template #nameCell let-p>
        <div class="flex items-center gap-3">
          <app-avatar [src]="p.avatar" [name]="p.name" size="sm" />
          <p class="font-medium text-heading">{{ p.name }}</p>
        </div>
      </ng-template>
      <ng-template #specialtyCell let-p>
        <span class="text-muted">{{ t('specialties.' + p.specialty) }}</span>
      </ng-template>
      <ng-template #servicesCell let-p>
        <span class="text-muted">{{ t('professionals.servicesCount', { count: p.serviceIds.length }) }}</span>
      </ng-template>
      <ng-template #ratingCell let-p>
        <span class="inline-flex items-center gap-1 text-warning-500">
          <app-icon name="star" [size]="14" /> <span class="font-medium text-heading">{{ p.rating.toFixed(1) }}</span>
        </span>
      </ng-template>
      <ng-template #statusCell let-p>
        <app-switch-toggle size="sm" [checked]="p.active" (changed)="toggle(p)" />
      </ng-template>
      <ng-template #actionsCell let-p>
        <div class="flex justify-end">
          <button type="button" (click)="openEdit(p)" class="rounded-md p-1.5 text-muted hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-gray-800" [attr.aria-label]="t('common.edit')">
            <app-icon name="edit" [size]="16" />
          </button>
        </div>
      </ng-template>
    </ng-container>
  `,
})
export class ProfessionalsPageComponent {
  protected data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  modalOpen = signal(false);
  editing = signal<Professional | null>(null);

  private nameCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('nameCell');
  private specialtyCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('specialtyCell');
  private servicesCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('servicesCell');
  private ratingCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('ratingCell');
  private statusCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('statusCell');
  private actionsCell = viewChild.required<TemplateRef<{ $implicit: Professional }>>('actionsCell');

  protected columns = computed<DataColumn<Professional>[]>(() => [
    { key: 'name', header: this.transloco.translate('professionals.columns.professional'), cell: this.nameCell() },
    { key: 'specialty', header: this.transloco.translate('professionals.columns.specialty'), cell: this.specialtyCell() },
    { key: 'services', header: this.transloco.translate('professionals.columns.services'), sortable: false, accessor: (p) => p.serviceIds.length, cell: this.servicesCell() },
    { key: 'rating', header: this.transloco.translate('professionals.columns.rating'), cell: this.ratingCell() },
    { key: 'active', header: this.transloco.translate('professionals.columns.status'), cell: this.statusCell() },
    { key: 'actions', header: '', sortable: false, align: 'right', cell: this.actionsCell() },
  ]);

  openCreate() {
    this.editing.set(null);
    this.modalOpen.set(true);
  }
  openEdit(p: Professional) {
    this.editing.set(p);
    this.modalOpen.set(true);
  }
  toggle(p: Professional) {
    this.data.toggleProfessionalActive(p.id);
    this.ui.notifySuccess(this.transloco.translate(p.active ? 'professionals.deactivated' : 'professionals.activated'));
  }

  constructor() {
    usePageTitle('professionals.title');
  }
}
