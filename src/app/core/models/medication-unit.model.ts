export interface MedicationUnit {
  id: string;
  pharmacyId: string;
  code: string;
  description: string;
  status: string;
  /** Format: dd/MM/yyyy HH:mm:ss */
  createdDate: string;
  updatedDate: string;
}
