import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NgForm } from '@angular/forms';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { Observable } from 'rxjs';

import { BrandService } from '../../../core/services/brand.service';
import { Brand, BrandRequest } from '../../../core/models/brand.model';
import { PaginationInfo } from '../../../core/models/pagination.model';

type SortField = 'code' | 'name' | 'createdDate';

interface ConfirmState {
  title: string;
  message: string;
  confirmText: string;
  confirmClass: string;
  action: () => Observable<any>;
  successMessage: string;
}

@Component({
  selector: 'app-brands',
  templateUrl: './brands.component.html'
})
export class BrandsComponent implements OnInit, OnDestroy {

  @ViewChild('viewModal', { static: true }) viewModal!: ModalDirective;
  @ViewChild('formModal', { static: true }) formModal!: ModalDirective;
  @ViewChild('confirmModal', { static: true }) confirmModal!: ModalDirective;
  @ViewChild('brandForm', { static: true }) brandForm!: NgForm;

  // ---- table ----
  brands: Brand[] = [];
  pageInfo: PaginationInfo | null = null;
  page = 1;              // 1-based for the pager; the API is 0-based
  size = 10;
  keyword = '';
  sortBy: SortField = 'name';
  sortOrder: 'ASC' | 'DESC' = 'ASC';
  loading = false;

  // ---- view popup ----
  selectedBrand: Brand | null = null;
  viewLoading = false;

  // ---- add / edit popup ----
  formMode: 'add' | 'edit' = 'add';
  editingId: string | null = null;
  form: BrandRequest = { code: '', name: '' };
  formError = '';

  // ---- confirmation popup ----
  confirm: ConfirmState | null = null;
  processing = false;

  // ---- page alert ----
  alert: { type: string; message: string } | null = null;
  private alertTimer: any;

  constructor(private brandService: BrandService) {}

  ngOnInit(): void {
    this.loadBrands();
  }

  ngOnDestroy(): void {
    clearTimeout(this.alertTimer);
  }

  // ================= TABLE =================

  loadBrands(): void {
    this.loading = true;
    this.brandService.getList({
      page: this.page - 1,
      size: this.size,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder,
      keyword: this.keyword.trim()
    }).subscribe(
      res => {
        this.loading = false;
        this.brands = (res && res.entries) || [];
        this.pageInfo = res ? res.paginationInfo : null;

        // The current page became empty (e.g. after deleting its last row): go back one page.
        if (this.brands.length === 0 && this.page > 1) {
          this.page--;
          this.loadBrands();
        }
      },
      err => {
        this.loading = false;
        this.brands = [];
        this.pageInfo = null;
        this.showAlert('danger', this.errorMessage(err, 'Gagal memuat data merek obat'));
      }
    );
  }

  search(): void {
    this.page = 1;
    this.loadBrands();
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
    this.loadBrands();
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
      this.loadBrands();
    }
  }

  onSizeChanged(): void {
    this.page = 1;
    this.loadBrands();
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

  openView(brand: Brand): void {
    this.selectedBrand = brand;
    this.viewLoading = true;
    this.viewModal.show();

    // Load the latest data from the server.
    this.brandService.getById(brand.id).subscribe(
      res => {
        this.viewLoading = false;
        if (res) {
          this.selectedBrand = res;
        }
      },
      () => this.viewLoading = false
    );
  }

  editFromView(): void {
    const brand = this.selectedBrand;
    this.viewModal.hide();
    if (brand) {
      this.openEdit(brand);
    }
  }

  // ================= ADD / EDIT =================

  openAdd(): void {
    this.formMode = 'add';
    this.editingId = null;
    this.resetForm({ code: '', name: '' });
    this.formModal.show();
  }

  openEdit(brand: Brand): void {
    this.formMode = 'edit';
    this.editingId = brand.id;
    this.resetForm({ code: brand.code, name: brand.name });
    this.formModal.show();
  }

  /** "Simpan" in the form popup: validate, then ask for confirmation. */
  onSaveClicked(): void {
    if (this.brandForm.invalid) {
      Object.keys(this.brandForm.controls).forEach(k => this.brandForm.controls[k].markAsTouched());
      return;
    }

    const request: BrandRequest = {
      code: this.form.code.trim(),
      name: this.form.name.trim()
    };
    const isEdit = this.formMode === 'edit';

    this.openConfirm({
      title: isEdit ? 'Simpan Perubahan' : 'Tambah Merek Obat',
      message: isEdit
        ? 'Simpan perubahan merek obat "' + request.name + '"?'
        : 'Tambah merek obat "' + request.name + '"?',
      confirmText: 'Ya, Simpan',
      confirmClass: 'btn-primary',
      successMessage: isEdit ? 'Merek obat berhasil diperbarui' : 'Merek obat berhasil ditambahkan',
      action: () => isEdit
        ? this.brandService.update(this.editingId as string, request)
        : this.brandService.create(request)
    });
  }

  private resetForm(value: BrandRequest): void {
    this.formError = '';
    this.brandForm.resetForm(value);
    this.form = { code: value.code, name: value.name };
  }

  // ================= DELETE =================

  openDelete(brand: Brand): void {
    this.openConfirm({
      title: 'Hapus Merek Obat',
      message: 'Yakin ingin menghapus merek obat "' + brand.name + '" (' + brand.code + ')?',
      confirmText: 'Ya, Hapus',
      confirmClass: 'btn-danger',
      successMessage: 'Merek obat berhasil dihapus',
      action: () => this.brandService.delete(brand.id)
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
        this.loadBrands();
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

  statusClass(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'badge-success';
      case 'INACTIVE': return 'badge-secondary';
      case 'SUSPEND': return 'badge-warning';
      case 'DELETED': return 'badge-danger';
      default: return 'badge-light';
    }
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
