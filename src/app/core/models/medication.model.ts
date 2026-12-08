export interface MedicationBatch {
  id?: string;
  medicationId?: string;
  batchNo: string;
  /** Format: dd/MM/yyyy */
  expiryDate: string;
}

export interface Medication {
  id: string;
  pharmacyId: string;
  brandId: string;
  unitId: string;
  itemCode: string;
  name: string;
  itemType: string;
  variant: string;
  category: string;
  warehouse: string;
  purchasePrice: number;
  sellPrice: number;
  minimumStock: number;
  image: string;
  batches: MedicationBatch[];
  status: string;
  /** Format: dd/MM/yyyy HH:mm:ss */
  createdDate: string;
  updatedDate: string;
}

export interface MedicationRequest {
  brandId: string | null;
  unitId: string | null;
  itemCode: string;
  name: string;
  itemType: string | null;
  variant: string | null;
  category: string | null;
  warehouse: string;
  purchasePrice: number | null;
  sellPrice: number | null;
  minimumStock: number;
  image: string;
  batches: MedicationBatch[];
}

/** Generic dropdown option (brand, unit, item type, variant, category). */
export interface SelectOption {
  id: string;
  label: string;
}
