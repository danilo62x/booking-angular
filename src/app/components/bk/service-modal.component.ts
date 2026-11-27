import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import { CATEGORIES } from '../../data/query';
import type { Service, ServiceCategory } from '../../data/types';
import { ModalComponent } from '../ui/modal.component';
import { FormFieldComponent } from '../ui/form-field.component';

@Component({
  selector: 'app-service-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoModule, ModalComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      *transloco="let t"
      [open]="open"
      [title]="service ? t('servicesAdmin.editTitle') : t('servicesAdmin.newTitle')"
      size="md"
      (closed)="close.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <app-form-field
          name="name"
          [label]="t('servicesAdmin.fields.name')"
          [control]="$any(form.get('name'))"
          [errorText]="t('servicesAdmin.errors.name')"
        />
        <div class="grid gap-4 sm:grid-cols-3">
          <app-form-field name="category" control-type="select" [label]="t('servicesAdmin.fields.category')" [control]="$any(form.get('category'))">
            @for (c of categories; track c) {
              <option [value]="c">{{ t('categories.' + c) }}</option>
            }
          </app-form-field>
          <app-form-field
            name="duration"
            type="number"
            [label]="t('servicesAdmin.fields.duration')"
            [control]="$any(form.get('duration'))"
            [errorText]="t('servicesAdmin.errors.duration')"
          />
          <app-form-field
            name="price"
            type="number"
            [label]="t('servicesAdmin.fields.price')"
            [control]="$any(form.get('price'))"
            [errorText]="t('servicesAdmin.errors.price')"
          />
        </div>
        <app-form-field
          name="description"
          control-type="textarea"
          [rows]="3"
          [label]="t('servicesAdmin.fields.description')"
          [control]="$any(form.get('description'))"
        />
        <label class="flex cursor-pointer items-center gap-2 text-sm text-body">
          <input type="checkbox" formControlName="active" class="h-4 w-4 rounded border-themed accent-brand-500" />
          {{ t('servicesAdmin.fields.active') }}
        </label>
        <div class="flex justify-end gap-2 border-t border-themed pt-4">
          <button type="button" (click)="close.emit()" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            {{ t('common.cancel') }}
          </button>
          <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('common.save') }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class ServiceModalComponent implements OnChanges {
  private fb = inject(FormBuilder);
  private data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() open = false;
  @Input() service: Service | null = null;
  @Output() close = new EventEmitter<void>();

  readonly categories = CATEGORIES;

  form = this.fb.group({
    name: ['', Validators.required],
    category: ['cabelo' as ServiceCategory],
    duration: [30, [Validators.required, Validators.min(5)]],
    price: [0, [Validators.required, Validators.min(0)]],
    description: [''],
    active: [true],
  });

  ngOnChanges() {
    if (!this.open) return;
    const s = this.service;
    this.form.reset({
      name: s?.name ?? '',
      category: s?.category ?? 'cabelo',
      duration: s?.duration ?? 30,
      price: s?.price ?? 0,
      description: s?.description ?? '',
      active: s?.active ?? true,
    });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload = {
      name: v.name!,
      category: v.category as ServiceCategory,
      duration: Number(v.duration),
      price: Number(v.price),
      description: v.description ?? '',
      active: !!v.active,
      professionalIds: this.service?.professionalIds ?? [],
    };
    if (this.service) {
      this.data.updateService(this.service.id, payload);
      this.ui.notifySuccess(this.transloco.translate('servicesAdmin.updated'));
    } else {
      this.data.addService(payload);
      this.ui.notifySuccess(this.transloco.translate('servicesAdmin.created'));
    }
    this.close.emit();
  }
}
