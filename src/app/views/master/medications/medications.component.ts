import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NgForm } from '@angular/forms';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { MedicationService } from '../../../core/services/medication.service';
import { BrandService } from '../../../core/services/brand.service';
import { MedicationUnitService } from '../../../core/services/medication-unit.service';
import { LovService } from '../../../core/services/lov.service';
import { Lov, LovCategory } from '../../../core/models/lov.model';
import {
  Medication, MedicationBatch, MedicationRequest, SelectOption
} from '../../../core/models/medication.model';
import { PaginationInfo } from '../../../core/models/pagination.model';

type SortField = 'itemCode' | 'name' | 'sellPrice' | 'createdDate';

interface ConfirmState {
  title: string;
  message: string;
  confirmText: string;
  confirmClass: string;
  action: () => Observable<any>;
  successMessage: string;
}

/** Form model: numbers are kept as strings while typing and converted on save. */
interface MedicationForm {
  brandId: string;
  unitId: string;
  itemCode: string;
  name: string;
  itemType: string;
  variant: string;
  category: string;
  warehouse: string;
  purchasePrice: string;
  sellPrice: string;
  minimumStock: string;
}

interface BatchForm {
  batchNo: string;
  /** yyyy-MM-dd (native date input). */
  expiryDate: string;
}

@Component({
  selector: 'app-medications',
  templateUrl: './medications.component.html'
})
export class MedicationsComponent implements OnInit, OnDestroy {

  @ViewChild('viewModal', { static: true }) viewModal!: ModalDirective;
  @ViewChild('formModal', { static: true }) formModal!: ModalDirective;
  @ViewChild('confirmModal', { static: true }) confirmModal!: ModalDirective;
  @ViewChild('medicationForm', { static: true }) medicationForm!: NgForm;

  // ---- dropdown options ----
  brandOptions: SelectOption[] = [];
  unitOptions: SelectOption[] = [];
  itemTypeOptions: SelectOption[] = [];
  variantOptions: SelectOption[] = [];
  categoryOptions: SelectOption[] = [];

  // ---- table ----
  medications: Medication[] = [];
  pageInfo: PaginationInfo | null = null;
  page = 1;              // 1-based for the pager; the API is 0-based
  size = 10;
  keyword = '';
  sortBy: SortField = 'name';
  sortOrder: 'ASC' | 'DESC' = 'ASC';
  loading = false;

  // ---- view popup ----
  selectedMedication: Medication | null = null;
  viewLoading = false;

  // ---- add / edit popup ----
  formMode: 'add' | 'edit' = 'add';
  editingId: string | null = null;
  form: MedicationForm = this.emptyForm();
  formLoading = false;
  formError = '';

  // ---- batches (UI only until the item is saved) ----
  batches: MedicationBatch[] = [];
  batchForm: BatchForm = { batchNo: '', expiryDate: '' };
  editingBatchIndex: number | null = null;
  batchError = '';

  // ---- confirmation popup ----
  confirm: ConfirmState | null = null;
  processing = false;

  // ---- page alert ----
  alert: { type: string; message: string } | null = null;
  private alertTimer: any;

  brandOptionsLoading = false;
  unitOptionsLoading = false;
  lovOptionsLoading = false;

  constructor(
    private medicationService: MedicationService,
    private brandService: BrandService,
    private medicationUnitService: MedicationUnitService,
    private lovService: LovService
  ) {}

  ngOnInit(): void {
    this.loadMedications();
    this.loadDropdownOptions();
    this.loadLovOptions();
  }

  // ================= DROPDOWN OPTIONS =================

  /** GET /lovs?category=... -> Tipe Item, Varian, Kategori dropdowns (shows the "value" attribute). */
  loadLovOptions(): void {
    this.lovOptionsLoading = true;
    const toOptions = (lovs: Lov[]): SelectOption[] => lovs.map(l => ({ id: l.id, label: l.value }));
    const safe = (category: string) => this.lovService.getByCategory(category).pipe(catchError(() => of([])));

    forkJoin(
      safe(LovCategory.MEDICATION_ITEM_TYPE),
      safe(LovCategory.MEDICATION_VARIANT),
      safe(LovCategory.MEDICATION_CATEGORY)
    ).subscribe(([itemTypes, variants, categories]) => {
      this.lovOptionsLoading = false;
      this.itemTypeOptions = toOptions(itemTypes);
      this.variantOptions = toOptions(variants);
      this.categoryOptions = toOptions(categories);
    });
  }

  /** Reloads every dropdown that has an API (called on page load and when the form popup opens). */
  loadDropdownOptions(): void {
    this.loadBrandOptions();
    this.loadUnitOptions();
  }

  /** GET /medication-units/list -> Satuan dropdown. */
  loadUnitOptions(): void {
    this.unitOptionsLoading = true;
    this.medicationUnitService.getAll().subscribe(
      units => {
        this.unitOptionsLoading = false;
        this.unitOptions = units
          .map(u => ({ id: u.id, label: u.description ? u.code + ' - ' + u.description : u.code }))
          .sort((a, b) => a.label.localeCompare(b.label));
      },
      () => {
        this.unitOptionsLoading = false;
        this.unitOptions = [];
      }
    );
  }

  /** GET /brands/list -> Merek dropdown. */
  loadBrandOptions(): void {
    this.brandOptionsLoading = true;
    this.brandService.getAll().subscribe(
      brands => {
        this.brandOptionsLoading = false;
        this.brandOptions = brands.map(b => ({ id: b.id, label: b.code + ' - ' + b.name }));
      },
      () => {
        this.brandOptionsLoading = false;
        this.brandOptions = [];
      }
    );
  }

  hasOption(options: SelectOption[], id: string): boolean {
    return options.some(o => o.id === id);
  }

  ngOnDestroy(): void {
    clearTimeout(this.alertTimer);
  }

  // ================= TABLE =================

  loadMedications(): void {
    this.loading = true;
    this.medicationService.getList({
      page: this.page - 1,
      size: this.size,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder,
      keyword: this.keyword.trim()
    }).subscribe(
      res => {
        this.loading = false;
        this.medications = (res && res.entries) || [];
        this.pageInfo = res ? res.paginationInfo : null;

        // The current page became empty (e.g. after deleting its last row): go back one page.
        if (this.medications.length === 0 && this.page > 1) {
          this.page--;
          this.loadMedications();
        }
      },
      err => {
        this.loading = false;
        this.medications = [];
        this.pageInfo = null;
        this.showAlert('danger', this.errorMessage(err, 'Gagal memuat data obat'));
      }
    );
  }

  search(): void {
    this.page = 1;
    this.loadMedications();
  }

  clearSearch(): void {
    this.keyword = '';
    this.search();
  }

  sort(field: SortField): void {
    if (this.sortBy === field) {
      this.sortOrder = this.sortOrder === 'ASC' ? 'DESC' : 'ASC';
    } else {
      this.sortBy = field;
      this.sortOrder = 'ASC';
    }
    this.page = 1;
    this.loadMedications();
  }

  sortIcon(field: SortField): string {
    if (this.sortBy !== field) {
      return 'fa fa-sort text-muted';
    }
    return this.sortOrder === 'ASC' ? 'fa fa-sort-asc' : 'fa fa-sort-desc';
  }

  onPageChanged(event: { page: number }): void {
    if (event.page !== this.page) {
      this.page = event.page;
      this.loadMedications();
    }
  }

  onSizeChanged(): void {
    this.page = 1;
    this.loadMedications();
  }

  rowNumber(index: number): number {
    return (this.page - 1) * this.size + index + 1;
  }

  get totalElements(): number {
    return this.pageInfo ? this.pageInfo.totalElements : 0;
  }

  get rangeStart(): number {
    return this.totalElements === 0 ? 0 : (this.page - 1) * this.size + 1;
  }

  get rangeEnd(): number {
    return Math.min(this.page * this.size, this.totalElements);
  }

  // ================= VIEW =================

  openView(medication: Medication): void {
    this.selectedMedication = medication;
    this.viewLoading = true;
    this.viewModal.show();

    this.medicationService.getById(medication.id).subscribe(
      res => {
        this.viewLoading = false;
        if (res) {
          this.selectedMedication = res;
        }
      },
      () => this.viewLoading = false
    );
  }

  editFromView(): void {
    const medication = this.selectedMedication;
    this.viewModal.hide();
    if (medication) {
      this.openEdit(medication);
    }
  }

  // ================= ADD / EDIT =================

  openAdd(): void {
    this.loadDropdownOptions(); // pick up brands/units added since the page was opened
    this.formMode = 'add';
    this.editingId = null;
    this.formLoading = false;
    this.fillForm(null);
    this.formModal.show();
  }

  openEdit(medication: Medication): void {
    this.loadDropdownOptions();
    this.formMode = 'edit';
    this.editingId = medication.id;
    this.fillForm(medication);
    this.formModal.show();

    // Load the latest data (including batches) from the server.
    this.formLoading = true;
    this.medicationService.getById(medication.id).subscribe(
      res => {
        this.formLoading = false;
        if (res) {
          this.fillForm(res);
        }
      },
      err => {
        this.formLoading = false;
        this.formError = this.errorMessage(err, 'Gagal memuat data obat');
      }
    );
  }

  /** "Simpan" in the form popup: validate, then ask for confirmation. */
  onSaveClicked(): void {
    if (this.formLoading) {
      return;
    }
    if (this.medicationForm.invalid) {
      Object.keys(this.medicationForm.controls).forEach(k => this.medicationForm.controls[k].markAsTouched());
      this.formError = 'Mohon lengkapi data yang wajib diisi';
      return;
    }
    if (this.batchForm.batchNo.trim() || this.batchForm.expiryDate) {
      this.batchError = 'Data batch belum ditambahkan. Klik "' +
        (this.editingBatchIndex !== null ? 'Perbarui' : 'Tambah') + '" atau kosongkan form batch.';
      return;
    }
    this.formError = '';

    const request = this.buildRequest();
    const isEdit = this.formMode === 'edit';

    this.openConfirm({
      title: isEdit ? 'Simpan Perubahan' : 'Tambah Obat',
      message: isEdit
        ? 'Simpan perubahan obat "' + request.name + '"?'
        : 'Tambah obat "' + request.name + '" dengan ' + request.batches.length + ' batch?',
      confirmText: 'Ya, Simpan',
      confirmClass: 'btn-primary',
      successMessage: isEdit ? 'Obat berhasil diperbarui' : 'Obat berhasil ditambahkan',
      action: () => isEdit
        ? this.medicationService.update(this.editingId as string, request)
        : this.medicationService.create(request)
    });
  }

  private buildRequest(): MedicationRequest {
    const f = this.form;
    return {
      brandId: f.brandId || null,
      unitId: f.unitId || null,
      itemCode: f.itemCode.trim(),
      name: f.name.trim(),
      itemType: f.itemType || null,
      variant: f.variant || null,
      category: f.category || null,
      warehouse: (f.warehouse || '').trim(),
      purchasePrice: f.purchasePrice !== '' ? parseFloat(f.purchasePrice) : null,
      sellPrice: f.sellPrice !== '' ? parseFloat(f.sellPrice) : null,
      minimumStock: f.minimumStock !== '' ? parseInt(f.minimumStock, 10) : 0,
      image: '',
      batches: this.batches.map(b => ({ batchNo: b.batchNo, expiryDate: b.expiryDate }))
    };
  }

  private fillForm(m: Medication | null): void {
    const value: MedicationForm = m ? {
      brandId: m.brandId || '',
      unitId: m.unitId || '',
      itemCode: m.itemCode || '',
      name: m.name || '',
      itemType: m.itemType || '',
      variant: m.variant || '',
      category: m.category || '',
      warehouse: m.warehouse || '',
      purchasePrice: m.purchasePrice != null ? String(m.purchasePrice) : '',
      sellPrice: m.sellPrice != null ? String(m.sellPrice) : '',
      minimumStock: m.minimumStock != null ? String(m.minimumStock) : ''
    } : this.emptyForm();

    this.formError = '';
    this.medicationForm.resetForm(value);
    this.form = value;

    this.batches = m && m.batches
      ? m.batches.map(b => ({ batchNo: b.batchNo, expiryDate: b.expiryDate }))
      : [];
    this.cancelBatchEdit();
  }

  private emptyForm(): MedicationForm {
    return {
      brandId: '', unitId: '', itemCode: '', name: '', itemType: '', variant: '',
      category: '', warehouse: '', purchasePrice: '', sellPrice: '', minimumStock: ''
    };
  }

  // ================= BATCHES (UI only) =================

  /** Adds a new batch row, or updates the row being edited. */
  saveBatch(): void {
    const batchNo = this.batchForm.batchNo.trim();
    const expiryDate = this.batchForm.expiryDate;

    if (!batchNo || !expiryDate) {
      this.batchError = 'Batch No dan Expiry Date wajib diisi';
      return;
    }
    const duplicate = this.batches.some((b, i) =>
      i !== this.editingBatchIndex && b.batchNo.toLowerCase() === batchNo.toLowerCase());
    if (duplicate) {
      this.batchError = 'Batch No "' + batchNo + '" sudah ada';
      return;
    }

    const row: MedicationBatch = { batchNo: batchNo, expiryDate: this.toApiDate(expiryDate) };
    if (this.editingBatchIndex !== null) {
      this.batches[this.editingBatchIndex] = row;
    } else {
      this.batches.push(row);
    }
    this.batches = this.batches.slice();
    this.cancelBatchEdit();
  }

  editBatch(index: number): void {
    const b = this.batches[index];
    this.editingBatchIndex = index;
    this.batchForm = { batchNo: b.batchNo, expiryDate: this.toInputDate(b.expiryDate) };
    this.batchError = '';
  }

  removeBatch(index: number): void {
    this.batches = this.batches.filter((_, i) => i !== index);
    if (this.editingBatchIndex === index) {
      this.cancelBatchEdit();
    } else if (this.editingBatchIndex !== null && this.editingBatchIndex > index) {
      this.editingBatchIndex--;
    }
  }

  cancelBatchEdit(): void {
    this.editingBatchIndex = null;
    this.batchForm = { batchNo: '', expiryDate: '' };
    this.batchError = '';
  }

  /** Enter in a batch field adds the batch instead of submitting the whole form. */
  onBatchEnter(event: Event): void {
    event.preventDefault();
    this.saveBatch();
  }

  // ================= DELETE =================

  openDelete(medication: Medication): void {
    this.openConfirm({
      title: 'Hapus Obat',
      message: 'Yakin ingin menghapus obat "' + medication.name + '" (' + medication.itemCode + ')?',
      confirmText: 'Ya, Hapus',
      confirmClass: 'btn-danger',
      successMessage: 'Obat berhasil dihapus',
      action: () => this.medicationService.delete(medication.id)
    });
  }

  // ================= CONFIRMATION =================

  private openConfirm(state: ConfirmState): void {
    this.confirm = state;
    this.processing = false;
    this.confirmModal.show();
  }

  onConfirm(): void {
    if (!this.confirm || this.processing) {
      return;
    }
    const state = this.confirm;
    this.processing = true;

    state.action().subscribe(
      () => {
        this.processing = false;
        this.confirmModal.hide();
        this.formModal.hide();
        this.showAlert('success', state.successMessage);
        this.loadMedications();
      },
      err => {
        this.processing = false;
        this.confirmModal.hide();
        const message = this.errorMessage(err, 'Terjadi kesalahan, silakan coba lagi');
        if (this.formModal.isShown) {
          this.formError = message;
        } else {
          this.showAlert('danger', message);
        }
      }
    );
  }

  // ================= HELPERS =================

  /** Label of a dropdown value; falls back to the raw id while the options are not loaded yet. */
  optionLabel(options: SelectOption[], id: string): string {
    if (!id) {
      return '-';
    }
    const found = options.filter(o => o.id === id)[0];
    return found ? found.label : id;
  }

  statusClass(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'badge-success';
      case 'INACTIVE': return 'badge-secondary';
      case 'SUSPEND': return 'badge-warning';
      case 'DELETED': return 'badge-danger';
      default: return 'badge-light';
    }
  }

  /** yyyy-MM-dd -> dd/MM/yyyy */
  private toApiDate(value: string): string {
    const p = value.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : value;
  }

  /** dd/MM/yyyy -> yyyy-MM-dd */
  private toInputDate(value: string): string {
    const p = (value || '').split('/');
    return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : '';
  }

  showAlert(type: string, message: string): void {
    this.alert = { type: type, message: message };
    clearTimeout(this.alertTimer);
    this.alertTimer = setTimeout(() => this.alert = null, 4000);
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    if (err && err.status === 0) {
      return 'Tidak dapat terhubung ke server';
    }
    return (err && err.error && err.error.message) || fallback;
  }
}
