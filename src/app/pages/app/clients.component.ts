import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { appointmentsForClient, serviceById } from '../../data/query';
import { formatCurrency, formatDate, formatDateTime } from '../../lib/format';
import type { Client } from '../../data/types';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { DataTableComponent, DataColumn } from '../../components/ui/data-table.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { StatusPillComponent } from '../../components/bk/status-pill.component';

@Component({
  selector: 'app-clients-page',
  standalone: true,
  imports: [
    TranslocoModule, PageHeaderComponent, DataTableComponent, IconComponent,
    AvatarComponent, ModalComponent, StatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('clients.title')" [subtitle]="t('clients.subtitle')" />

      <app-data-table [columns]="columns()" [data]="data.clients()" [pageSize]="8" />

      <app-modal [open]="detail() !== null" [title]="t('clients.detailTitle')" size="md" (closed)="detail.set(null)">
        @if (detail(); as c) {
          <div class="space-y-5">
            <div class="flex items-center gap-4">
              <app-avatar [src]="c.avatar" [name]="c.name" size="lg" />
              <div>
                <p class="text-lg font-semibold text-heading">{{ c.name }}</p>
                <p class="text-sm text-muted">{{ t('clients.since') }} {{ date(c.since) }}</p>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.contact') }}</p>
                <p class="mt-1 text-sm text-body">{{ c.email }}</p>
                <p class="text-sm text-body">{{ c.phone }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.totalSpent') }}</p>
                <p class="mt-1 text-lg font-bold text-brand-600 dark:text-brand-400">{{ price(totalSpent()) }}</p>
              </div>
            </div>

            @if (c.notes) {
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.notes') }}</p>
                <p class="mt-1 text-sm text-body">{{ c.notes }}</p>
              </div>
            }

            <div>
              <p class="mb-2 text-sm font-semibold text-heading">{{ t('clients.history') }}</p>
              @if (history().length === 0) {
                <p class="py-4 text-center text-sm text-muted">{{ t('clients.noHistory') }}</p>
              } @else {
                <ul class="max-h-56 space-y-2 overflow-y-auto">
                  @for (a of history(); track a.id) {
                    <li class="flex items-center justify-between gap-2 rounded-lg border border-themed p-3">
                      <div class="min-w-0">
                        <p class="truncate text-sm font-medium text-heading">{{ svc(a.serviceId)?.name }}</p>
                        <p class="text-xs text-muted">{{ dt(a.datetime) }}</p>
                      </div>
                      <app-status-pill [status]="a.status" />
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        }
      </app-modal>

      <ng-template #nameCell let-c>
        <div class="flex items-center gap-3">
          <app-avatar [src]="c.avatar" [name]="c.name" size="sm" />
          <p class="font-medium text-heading">{{ c.name }}</p>
        </div>
      </ng-template>
      <ng-template #contactCell let-c>
        <div class="text-xs text-muted">
          <p>{{ c.email }}</p>
          <p>{{ c.phone }}</p>
        </div>
      </ng-template>
      <ng-template #sinceCell let-c>
        <span class="text-muted">{{ date(c.since) }}</span>
      </ng-template>
      <ng-template #apptCell let-c>
        <span class="font-medium text-heading">{{ apptCount(c.id) }}</span>
      </ng-template>
      <ng-template #actionsCell let-c>
        <div class="flex justify-end">
          <button type="button" (click)="detail.set(c)" class="flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            <app-icon name="eye" [size]="14" /> {{ t('clients.view') }}
          </button>
        </div>
      </ng-template>
    </ng-container>
  `,
})
export class ClientsPageComponent {
  protected data = inject(BookingDataService);
  private transloco = inject(TranslocoService);

  detail = signal<Client | null>(null);

  private nameCell = viewChild.required<TemplateRef<{ $implicit: Client }>>('nameCell');
  private contactCell = viewChild.required<TemplateRef<{ $implicit: Client }>>('contactCell');
  private sinceCell = viewChild.required<TemplateRef<{ $implicit: Client }>>('sinceCell');
  private apptCell = viewChild.required<TemplateRef<{ $implicit: Client }>>('apptCell');
  private actionsCell = viewChild.required<TemplateRef<{ $implicit: Client }>>('actionsCell');

  protected columns = computed<DataColumn<Client>[]>(() => [
    { key: 'name', header: this.transloco.translate('clients.columns.client'), cell: this.nameCell() },
    { key: 'contact', header: this.transloco.translate('clients.columns.contact'), sortable: false, cell: this.contactCell() },
    { key: 'since', header: this.transloco.translate('clients.columns.since'), cell: this.sinceCell() },
    { key: 'appointments', header: this.transloco.translate('clients.columns.appointments'), sortable: false, accessor: (c) => this.apptCount(c.id), cell: this.apptCell() },
    { key: 'actions', header: '', sortable: false, align: 'right', cell: this.actionsCell() },
  ]);

  protected history = computed(() => {
    const c = this.detail();
    return c ? appointmentsForClient(this.data.appointments(), c.id) : [];
  });

  protected totalSpent = computed(() =>
    this.history()
      .filter((a) => a.status === 'concluido')
      .reduce((s, a) => s + a.price, 0)
  );

  apptCount(id: number) {
    return this.data.appointments().filter((a) => a.clientId === id).length;
  }
  svc(id: number) {
    return serviceById(this.data.services(), id);
  }
  price(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }
  date(iso: string) {
    return formatDate(iso, this.transloco.getActiveLang());
  }
  dt(iso: string) {
    return formatDateTime(iso, this.transloco.getActiveLang());
  }

  constructor() {
    usePageTitle('clients.title');
  }
}
