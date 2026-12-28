// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 3: ნოდო ნუგზარაშვილი (Pharmacy Module)
// ============================================================================

export type MedicationCategory =
  | "ანტიბიოტიკი"
  | "ტკივილგამაყუჩებელი"
  | "კარდიოლოგიური"
  | "სპეციალური კონტროლის"
  | "ვიტამინი";

export type DosageForm = "ტაბლეტი" | "კაფსულა" | "ამპულა" | "სიროფი";
export type PrescriptionStatus = "აქტიური" | "გაცემული" | "ვადაგასული";

export interface IMedication {
  id: number;
  name: string;
  dosage: string;
  category: MedicationCategory;
  form: DosageForm;
  retailPrice: number;
  stock: number;
  manufacturerCost: number;
  licenseKey: string;
}

export interface INarcoticMedication extends IMedication {
  specialPermitId: string;
  controlledSubstanceLevel: 1 | 2 | 3;
}

export type CustomerReceiptMedication = Omit<IMedication, "manufacturerCost" | "licenseKey">;
export type CustomerReceiptNarcotic = Omit<INarcoticMedication, "manufacturerCost" | "licenseKey">;

export interface CustomerReceipt {
  receiptId: number;
  prescriptionId: number;
  patientName: string;
  medication: CustomerReceiptMedication | CustomerReceiptNarcotic;
  quantity: number;
  totalPrice: number;
  prescriptionType: string;
  issuedDate: string;
  expirationDate: string;
}

export function isNarcoticMedication(
  medication: IMedication | INarcoticMedication
): medication is INarcoticMedication {
  return "specialPermitId" in medication;
}

export function toReceiptMedication(
  medication: IMedication | INarcoticMedication
): CustomerReceiptMedication | CustomerReceiptNarcotic {
  if (isNarcoticMedication(medication)) {
    const { manufacturerCost, licenseKey, ...safeNarcotic } = medication;
    return safeNarcotic;
  }
  const { manufacturerCost, licenseKey, ...safeStandard } = medication;
  return safeStandard;
}

export function formatDateISO(date: Date): string {
  return date.toISOString().split("T")[0];
}

export abstract class BasePrescription {
  public readonly prescriptionId: number;
  protected patientId: number;
  protected doctorId: number;
  protected medicationId: number;
  protected issueDate: Date;
  protected quantity: number;
  protected status: PrescriptionStatus = "აქტიური";

  constructor(
    prescriptionId: number,
    patientId: number,
    doctorId: number,
    medicationId: number,
    issueDate: Date,
    quantity: number
  ) {
    if (quantity < 1) {
      throw new Error("რაოდენობა უნდა იყოს მინიმუმ 1");
    }
    this.prescriptionId = prescriptionId;
    this.patientId = patientId;
    this.doctorId = doctorId;
    this.medicationId = medicationId;
    this.issueDate = new Date(issueDate.getTime());
    this.quantity = quantity;
  }

  protected addDays(base: Date, days: number): Date {
    const result = new Date(base.getTime());
    result.setDate(result.getDate() + days);
    return result;
  }

  public getPatientId(): number {
    return this.patientId;
  }

  public getDoctorId(): number {
    return this.doctorId;
  }

  public getMedicationId(): number {
    return this.medicationId;
  }

  public getQuantity(): number {
    return this.quantity;
  }

  public getIssueDate(): Date {
    return new Date(this.issueDate.getTime());
  }

  public getStatus(): PrescriptionStatus {
    return this.status;
  }

  public markAsDispensed(): void {
    this.status = "გაცემული";
  }

  public markAsExpired(): void {
    this.status = "ვადაგასული";
  }

  public isExpired(currentDate: Date = new Date()): boolean {
    return currentDate.getTime() > this.calculateExpirationDate().getTime();
  }

  abstract calculateExpirationDate(): Date;
  abstract getPrescriptionType(): string;
}

export class ChronicPrescription extends BasePrescription {
  private refillsAllowed: number;
  private validityMonths: number;

  constructor(
    prescriptionId: number,
    patientId: number,
    doctorId: number,
    medicationId: number,
    issueDate: Date,
    quantity: number,
    refillsAllowed: number = 3,
    validityMonths: number = 6
  ) {
    super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
    this.refillsAllowed = refillsAllowed;
    this.validityMonths = validityMonths;
  }

  public getRefillsAllowed(): number {
    return this.refillsAllowed;
  }

  override calculateExpirationDate(): Date {
    return this.addDays(this.issueDate, this.validityMonths * 30);
  }

  override getPrescriptionType(): string {
    return `ქრონიკული რეცეპტი (${this.refillsAllowed} განახლება)`;
  }
}

export class AcutePrescription extends BasePrescription {
  private isControlled: boolean;

  constructor(
    prescriptionId: number,
    patientId: number,
    doctorId: number,
    medicationId: number,
    issueDate: Date,
    quantity: number,
    isControlled: boolean = false
  ) {
    super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
    this.isControlled = isControlled;
  }

  override calculateExpirationDate(): Date {
    const validDays = this.isControlled ? 7 : 14;
    return this.addDays(this.issueDate, validDays);
  }

  override getPrescriptionType(): string {
    return this.isControlled
      ? "მწვავე რეცეპტი (სპეციალური კონტროლის)"
      : "მწვავე რეცეპტი (სტანდარტული)";
  }
}

export class PharmacyManager {
  private medications: (IMedication | INarcoticMedication)[] = [];
  private prescriptions: BasePrescription[] = [];
  private receipts: CustomerReceipt[] = [];
  private nextReceiptId: number = 5001;

  public addMedication(medication: IMedication | INarcoticMedication): void {
    if (this.medications.some((m) => m.id === medication.id)) {
      throw new Error(`მედიკამენტი ID=${medication.id} უკვე არსებობს`);
    }
    if (medication.retailPrice <= 0 || medication.manufacturerCost <= 0) {
      throw new Error("ფასი და თვითღირებულება უნდა იყოს დადებითი");
    }
    if (medication.stock < 0) {
      throw new Error("მარაგი არ შეიძლება იყოს უარყოფითი");
    }
    this.medications.push({ ...medication });
  }

  public getAllCustomerMedications(): (CustomerReceiptMedication | CustomerReceiptNarcotic)[] {
    return this.medications.map((m) => toReceiptMedication(m));
  }

  public findMedicationById(
    id: number
  ): CustomerReceiptMedication | CustomerReceiptNarcotic | undefined {
    const found = this.medications.find((m) => m.id === id);
    return found ? toReceiptMedication(found) : undefined;
  }

  public updateStock(id: number, delta: number): boolean {
    const med = this.medications.find((m) => m.id === id);
    if (!med || med.stock + delta < 0) return false;
    med.stock += delta;
    return true;
  }

  public removeMedication(id: number): boolean {
    const initialLength = this.medications.length;
    this.medications = this.medications.filter((m) => m.id !== id);
    return this.medications.length < initialLength;
  }

  public issuePrescription(prescription: BasePrescription): void {
    const medExists = this.medications.some((m) => m.id === prescription.getMedicationId());
    if (!medExists) {
      throw new Error(`მედიკამენტი ID=${prescription.getMedicationId()} ვერ მოიძებნა`);
    }
    if (this.prescriptions.some((p) => p.prescriptionId === prescription.prescriptionId)) {
      throw new Error(`რეცეპტი ID=${prescription.prescriptionId} უკვე არსებობს`);
    }
    this.prescriptions.push(prescription);
  }

  public getAllPrescriptions(): BasePrescription[] {
    return [...this.prescriptions];
  }

  public getPrescriptionsByPatient(patientId: number): BasePrescription[] {
    return this.prescriptions.filter((p) => p.getPatientId() === patientId);
  }

  public dispensePrescription(
    prescriptionId: number,
    patientName: string,
    currentDate: Date = new Date("2026-12-30")
  ): CustomerReceipt | undefined {
    const prescription = this.prescriptions.find((p) => p.prescriptionId === prescriptionId);
    if (!prescription || prescription.getStatus() !== "აქტიური") {
      return undefined;
    }

    if (prescription.isExpired(currentDate)) {
      prescription.markAsExpired();
      return undefined;
    }

    const medication = this.medications.find((m) => m.id === prescription.getMedicationId());
    if (!medication || medication.stock < prescription.getQuantity()) {
      return undefined;
    }

    medication.stock -= prescription.getQuantity();
    prescription.markAsDispensed();

    const receipt: CustomerReceipt = {
      receiptId: this.nextReceiptId++,
      prescriptionId: prescription.prescriptionId,
      patientName,
      medication: toReceiptMedication(medication),
      quantity: prescription.getQuantity(),
      totalPrice: Math.round(medication.retailPrice * prescription.getQuantity() * 100) / 100,
      prescriptionType: prescription.getPrescriptionType(),
      issuedDate: formatDateISO(prescription.getIssueDate()),
      expirationDate: formatDateISO(prescription.calculateExpirationDate()),
    };

    this.receipts.push(receipt);
    return { ...receipt, medication: { ...receipt.medication } };
  }

  public getAllReceipts(): CustomerReceipt[] {
    return this.receipts.map((r) => ({ ...r, medication: { ...r.medication } }));
  }
}
