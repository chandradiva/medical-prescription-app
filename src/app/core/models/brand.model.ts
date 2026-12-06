export interface Brand {
  id: string;
  pharmacyId: string;
  code: string;
  name: string;
  status: string;
  /** Format: dd/MM/yyyy HH:mm:ss */
  createdDate: string;
  updatedDate: string;
  createdById: string;
  updatedById: string;
}

export interface BrandRequest {
  code: string;
  name: string;
}
