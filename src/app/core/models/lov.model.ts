/** LovResponseDto from the API (list of values / lookup data). */
export interface Lov {
  id: string;
  pharmacyId: string;
  category: string;
  key: string;
  value: string;
  description: string;
  ordinal: number;
}

/** Values for the "category" query param of GET /lovs. */
export const LovCategory = {
  MEDICATION_ITEM_TYPE: 'MEDICATION_ITEM_TYPE',
  MEDICATION_VARIANT: 'MEDICATION_VARIANT',
  MEDICATION_CATEGORY: 'MEDICATION_CATEGORY'
};
