import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '../../core/page-title';
import { AuthService } from '../../core/services/auth.service';
import { BookingDataService } from '../../core/services/booking-data.service';
import { REVENUE_SERIES } from '../../data/mock';
import {
  clientById,
  computeMetrics,
  countByService,
  professionalById,
  serviceById,
  upcomingAppointments,
} from '../../data/query';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { StatsCardComponent } from '../../components/ui/stats-card.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { StatusPillComponent } from '../../components/bk/status-pill.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, PageHeaderComponent, StatsCardComponent, ApexChartComponent, AvatarComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('dashboard.title')" [subtitle]="t('dashboard.welcome', { name: auth.user()?.name ?? '' })" />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <app-stats-card [title]="t('dashboard.kpis.today')" [value]="metrics().today" icon="calendar" accent="brand" trend="up" trendValue="8%" />
        <app-stats-card [title]="t('dashboard.kpis.week')" [value]="metrics().week" icon="activity" accent="info" trend="up" trendValue="12%" />
        <app-stats-card [title]="t('dashboard.kpis.revenue')" [value]="revenueLabel()" icon="dollar" accent="success" trend="up" trendValue="6%" />
        <app-stats-card [title]="t('dashboard.kpis.occupancy')" [value]="metrics().occupancy + '%'" icon="trending-up" accent="warning" />
      </div>

      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 xl:col-span-2">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.trendTitle') }}</h3>
          <div class="mt-4">
            <app-apex-chart type="line" [height]="300" [series]="trendSeries()" [options]="trendOptions()" />
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.byServiceTitle') }}</h3>
          <div class="mt-4">
            <app-apex-chart type="donut" [height]="300" [series]="donutSeries()" [options]="donutOptions()" />
          </div>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 xl:col-span-2">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.upcomingTitle') }}</h3>
            <a routerLink="/app/agenda" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          @if (upcoming().length === 0) {
            <p class="mt-6 text-center text-sm text-muted">{{ t('dashboard.noUpcoming') }}</p>
          } @else {
            <ul class="mt-4 divide-y divide-themed">
              @for (a of upcoming(); track a.id) {
                <li class="flex items-center gap-3 py-3">
                  <app-avatar [src]="pro(a.professionalId)?.avatar" [name]="pro(a.professionalId)?.name" size="sm" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium text-heading">{{ svc(a.serviceId)?.name }}</p>
                    <p class="truncate text-xs text-muted">{{ client(a.clientId)?.name }} · {{ dt(a.datetime) }}</p>
                  </div>
                  <app-status-pill [status]="a.status" />
                </li>
              }
            </ul>
          }
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.topServicesTitle') }}</h3>
            <a routerLink="/app/servicos" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          <ul class="mt-4 space-y-3">
            @for (x of top(); track x.service.id; let i = $index) {
              <li class="flex items-center gap-3">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">{{ i + 1 }}</span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-heading">{{ x.service.name }}</p>
                  <p class="text-xs text-muted">{{ x.count }} {{ t('dashboard.bookingsLabel') }}</p>
                </div>
                <span class="text-sm font-semibold text-brand-600 dark:text-brand-400">{{ price(x.service.price) }}</span>
              </li>
            }
          </ul>
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  protected auth = inject(AuthService);
  private data = inject(BookingDataService);
  private transloco = inject(TranslocoService);

  protected metrics = computed(() => computeMetrics(this.data.appointments(), this.data.professionals()));
  protected top = computed(() => countByService(this.data.appointments(), this.data.services()));
  protected upcoming = computed(() => upcomingAppointments(this.data.appointments(), 5));

  protected trendSeries = computed(() => [
    { name: this.transloco.translate('dashboard.legendAppointments'), type: 'column', data: REVENUE_SERIES.appointments },
    { name: this.transloco.translate('dashboard.legendRevenue'), type: 'line', data: REVENUE_SERIES.revenue },
  ]);

  protected trendOptions = computed<ApexOptions>(() => ({
    chart: { type: 'line', stacked: false },
    xaxis: { categories: REVENUE_SERIES.categories },
    yaxis: [
      { seriesName: this.transloco.translate('dashboard.legendAppointments'), labels: { formatter: (v: number) => `${Math.round(v)}` } },
      { opposite: true, seriesName: this.transloco.translate('dashboard.legendRevenue'), labels: { formatter: (v: number) => `${Math.round(v)}` } },
    ],
    stroke: { curve: 'smooth', width: [0, 3] },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '45%' } },
    legend: { show: true, position: 'top' },
    colors: ['#465fff', '#12b76a'],
  }));

  protected donutSeries = computed(() => this.top().map((x) => x.count));
  protected donutOptions = computed<ApexOptions>(() => ({
    labels: this.top().map((x) => x.service.name),
    legend: { position: 'bottom' },
    dataLabels: { enabled: true },
    plotOptions: { pie: { donut: { size: '62%' } } },
  }));

  protected revenueLabel = computed(() => this.price(this.metrics().revenue));

  svc(id: number) {
    return serviceById(this.data.services(), id);
  }
  pro(id: number) {
    return professionalById(this.data.professionals(), id);
  }
  client(id: number) {
    return clientById(this.data.clients(), id);
  }
  price(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }
  dt(iso: string) {
    return formatDateTime(iso, this.transloco.getActiveLang());
  }

  constructor() {
    usePageTitle('dashboard.title');
  }
}
