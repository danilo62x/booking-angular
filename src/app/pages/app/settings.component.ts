import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { TabsComponent, TabItem } from '../../components/ui/tabs.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    FormsModule, ReactiveFormsModule, TranslocoModule, PageHeaderComponent, TabsComponent,
    AvatarComponent, SwitchToggleComponent, FormFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('settings.title')" [subtitle]="t('settings.subtitle')" />
      <div class="surface-card rounded-2xl border p-6">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)">
          @switch (tab()) {
            @case (0) {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="max-w-xl space-y-4">
                <div class="flex items-center gap-4">
                  <app-avatar [name]="auth.user()?.name" size="lg" />
                  <button type="button" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
                    {{ t('settings.profile.changePhoto') }}
                  </button>
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <app-form-field name="name" [label]="t('settings.profile.name')" [control]="$any(profileForm.get('name'))" />
                  <app-form-field name="email" type="email" [label]="t('settings.profile.email')" [control]="$any(profileForm.get('email'))" />
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <app-form-field name="role" [label]="t('settings.profile.role')" [control]="$any(profileForm.get('role'))" />
                  <app-form-field name="phone" [label]="t('settings.profile.phone')" [control]="$any(profileForm.get('phone'))" />
                </div>
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('settings.profile.save') }}
                </button>
              </form>
            }
            @case (1) {
              <form [formGroup]="businessForm" (ngSubmit)="saveBusiness()" class="max-w-xl space-y-4">
                <app-form-field name="bname" [label]="t('settings.business.name')" [control]="$any(businessForm.get('name'))" />
                <app-form-field name="baddress" [label]="t('settings.business.address')" [control]="$any(businessForm.get('address'))" />
                <app-form-field name="bphone" [label]="t('settings.business.phone')" [control]="$any(businessForm.get('phone'))" />
                <div class="grid gap-4 sm:grid-cols-3">
                  <app-form-field name="openTime" type="time" [label]="t('settings.business.openTime')" [control]="$any(businessForm.get('openTime'))" />
                  <app-form-field name="closeTime" type="time" [label]="t('settings.business.closeTime')" [control]="$any(businessForm.get('closeTime'))" />
                  <app-form-field name="slotInterval" type="number" [label]="t('settings.business.slotInterval')" [control]="$any(businessForm.get('slotInterval'))" />
                </div>
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('settings.business.save') }}
                </button>
              </form>
            }
            @case (2) {
              <div class="max-w-xl">
                @for (row of notifRows; track row.key) {
                  <div class="flex items-center justify-between border-b border-themed py-4 last:border-0">
                    <div>
                      <p class="text-sm font-medium text-heading">{{ t('settings.notifications.' + row.key) }}</p>
                      <p class="text-xs text-muted">{{ t('settings.notifications.' + row.key + 'Desc') }}</p>
                    </div>
                    <app-switch-toggle [checked]="notif()[row.key]" (changed)="setNotif(row.key, $event)" />
                  </div>
                }
                <button type="button" (click)="saveNotifications()" class="mt-5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </div>
            }
          }
        </app-tabs>
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  protected auth = inject(AuthService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private fb = inject(FormBuilder);

  tab = signal(0);
  readonly notifRows = [{ key: 'email' as const }, { key: 'push' as const }, { key: 'reminders' as const }, { key: 'marketing' as const }];
  notif = signal<Record<string, boolean>>({ email: true, push: false, reminders: true, marketing: false });

  profileForm = this.fb.group({
    name: [this.auth.user()?.name ?? ''],
    email: [this.auth.user()?.email ?? ''],
    role: [this.auth.user()?.role ?? ''],
    phone: [this.auth.user()?.phone ?? ''],
  });

  businessForm = this.fb.group({
    name: [this.auth.user()?.business ?? ''],
    address: [this.transloco.translate('contact.addressValue')],
    phone: [this.transloco.translate('contact.phoneValue')],
    openTime: ['09:00'],
    closeTime: ['19:00'],
    slotInterval: [30],
  });

  protected tabs = computed<TabItem[]>(() => [
    { label: this.transloco.translate('settings.tabs.profile'), icon: 'user' },
    { label: this.transloco.translate('settings.tabs.business'), icon: 'store' },
    { label: this.transloco.translate('settings.tabs.notifications'), icon: 'bell' },
  ]);

  saveProfile() {
    this.auth.updateProfile(this.profileForm.getRawValue() as any);
    this.ui.notifySuccess(this.transloco.translate('settings.profile.saved'));
  }
  saveBusiness() {
    this.auth.updateProfile({ business: this.businessForm.get('name')!.value ?? '' });
    this.ui.notifySuccess(this.transloco.translate('settings.business.saved'));
  }
  setNotif(key: string, val: boolean) {
    this.notif.update((n) => ({ ...n, [key]: val }));
  }
  saveNotifications() {
    this.ui.notifySuccess(this.transloco.translate('settings.notifications.saved'));
  }

  constructor() {
    usePageTitle('settings.title');
  }
}
