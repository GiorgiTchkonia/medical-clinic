// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 2: დიანა შავაძე (Patients Module)
// ============================================================================

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type RecordStatus = "აქტიური" | "დახურული" | "გადახდილი";

export interface IPatient {
  id: number;
  name: string;
  anamnesis: string;
  bloodGroup: BloodGroup;
  confidentialDiagnosis: string;
  geneticCode: string;
}

export interface IPremiumPatient extends IPatient {
  vipInsuranceCode: string;
  insuranceDiscountPercent: number;
  personalCoordinator: string;
}

export type BillingPatientInfo = Omit<IPatient, "confidentialDiagnosis" | "geneticCode">;
export type BillingPremiumPatientInfo = Omit<IPremiumPatient, "confidentialDiagnosis" | "geneticCode">;

export interface BillingInvoice {
  invoiceId: number;
  recordId: number;
  patient: BillingPatientInfo | BillingPremiumPatientInfo;
  recordType: string;
  treatmentCost: number;
  discountAppliedPercent: number;
  issuedAt: string;
  status: RecordStatus;
}

export function isPremiumPatient(
  patient: IPatient | IPremiumPatient
): patient is IPremiumPatient {
  return "vipInsuranceCode" in patient;
}

export function toBillingPatientInfo(
  patient: IPatient | IPremiumPatient
): BillingPatientInfo | BillingPremiumPatientInfo {
  if (isPremiumPatient(patient)) {
    const { confidentialDiagnosis, geneticCode, ...billingVip } = patient;
    return billingVip;
  }
  const { confidentialDiagnosis, geneticCode, ...billingStandard } = patient;
  return billingStandard;
}

export abstract class BaseMedicalRecord {
  public readonly recordId: number;
  protected patientId: number;
  protected doctorId: number;
  protected baseServiceFee: number;
  protected visitDate: string;
  protected status: RecordStatus = "აქტიური";

  constructor(
    recordId: number,
    patientId: number,
    doctorId: number,
    baseServiceFee: number,
    visitDate: string
  ) {
    if (!Number.isFinite(baseServiceFee) || baseServiceFee < 0) {
      throw new Error("საბაზისო საფასური არ შეიძლება იყოს უარყოფითი");
    }
    this.recordId = recordId;
    this.patientId = patientId;
    this.doctorId = doctorId;
    this.baseServiceFee = baseServiceFee;
    this.visitDate = visitDate;
  }

  protected applyInsuranceDiscount(amount: number, discountPercent: number): number {
    const safeDiscount = Math.min(100, Math.max(0, discountPercent));
    const discounted = amount * (1 - safeDiscount / 100);
    return Math.round(discounted * 100) / 100;
  }

  public getPatientId(): number {
    return this.patientId;
  }

  public getDoctorId(): number {
    return this.doctorId;
  }

  public getVisitDate(): string {
    return this.visitDate;
  }

  public getStatus(): RecordStatus {
    return this.status;
  }

  public markAsPaid(): void {
    this.status = "გადახდილი";
  }

  abstract calculateTreatmentCost(discountPercent?: number): number;
  abstract getRecordType(): string;
}

export class InpatientRecord extends BaseMedicalRecord {
  private daysHospitalized: number;
  private dailyRoomRate: number;
  private procedureFee: number;

  constructor(
    recordId: number,
    patientId: number,
    doctorId: number,
    baseServiceFee: number,
    visitDate: string,
    daysHospitalized: number,
    dailyRoomRate: number,
    procedureFee: number
  ) {
    super(recordId, patientId, doctorId, baseServiceFee, visitDate);
    if (daysHospitalized < 1) {
      throw new Error("სტაციონარში ყოფნის დღეები უნდა იყოს მინიმუმ 1");
    }
    this.daysHospitalized = daysHospitalized;
    this.dailyRoomRate = dailyRoomRate;
    this.procedureFee = procedureFee;
  }

  public getDaysHospitalized(): number {
    return this.daysHospitalized;
  }

  override calculateTreatmentCost(discountPercent: number = 0): number {
    const total =
      this.baseServiceFee +
      this.daysHospitalized * this.dailyRoomRate +
      this.procedureFee;
    return this.applyInsuranceDiscount(total, discountPercent);
  }

  override getRecordType(): string {
    return "სტაციონარული მკურნალობა";
  }
}

export class OutpatientRecord extends BaseMedicalRecord {
  private consultationCount: number;
  private labTestsCost: number;

  constructor(
    recordId: number,
    patientId: number,
    doctorId: number,
    baseServiceFee: number,
    visitDate: string,
    consultationCount: number,
    labTestsCost: number
  ) {
    super(recordId, patientId, doctorId, baseServiceFee, visitDate);
    if (consultationCount < 1) {
      throw new Error("კონსულტაციების რაოდენობა უნდა იყოს მინიმუმ 1");
    }
    this.consultationCount = consultationCount;
    this.labTestsCost = labTestsCost;
  }

  override calculateTreatmentCost(discountPercent: number = 0): number {
    const total = this.baseServiceFee * this.consultationCount + this.labTestsCost;
    return this.applyInsuranceDiscount(total, discountPercent);
  }

  override getRecordType(): string {
    return "ამბულატორიული ვიზიტი";
  }
}

export class PatientManager {
  private patients: (IPatient | IPremiumPatient)[] = [];
  private records: BaseMedicalRecord[] = [];
  private invoices: BillingInvoice[] = [];
  private nextInvoiceId: number = 1001;

  public registerPatient(patient: IPatient | IPremiumPatient): void {
    if (this.patients.some((p) => p.id === patient.id)) {
      throw new Error(`პაციენტი ID=${patient.id} უკვე დარეგისტრირებულია`);
    }
    if (isPremiumPatient(patient)) {
      if (patient.insuranceDiscountPercent < 0 || patient.insuranceDiscountPercent > 100) {
        throw new Error("დაზღვევის ფასდაკლება უნდა იყოს 0-დან 100-მდე");
      }
    }
    this.patients.push({ ...patient });
  }

  public getAllBillingPatients(): (BillingPatientInfo | BillingPremiumPatientInfo)[] {
    return this.patients.map((p) => toBillingPatientInfo(p));
  }

  public findBillingPatientById(
    id: number
  ): BillingPatientInfo | BillingPremiumPatientInfo | undefined {
    const found = this.patients.find((p) => p.id === id);
    return found ? toBillingPatientInfo(found) : undefined;
  }

  public updateAnamnesis(id: number, newAnamnesis: string): boolean {
    const patient = this.patients.find((p) => p.id === id);
    if (!patient || !newAnamnesis.trim()) return false;
    patient.anamnesis = newAnamnesis.trim();
    return true;
  }

  public removePatient(id: number): boolean {
    const initialLength = this.patients.length;
    this.patients = this.patients.filter((p) => p.id !== id);
    return this.patients.length < initialLength;
  }

  public getDiscountPercent(patientId: number): number {
    const patient = this.patients.find((p) => p.id === patientId);
    if (!patient || !isPremiumPatient(patient)) return 0;
    return patient.insuranceDiscountPercent;
  }

  public addMedicalRecord(record: BaseMedicalRecord): void {
    const patientExists = this.patients.some((p) => p.id === record.getPatientId());
    if (!patientExists) {
      throw new Error(`პაციენტი ID=${record.getPatientId()} ვერ მოიძებნა`);
    }
    if (this.records.some((r) => r.recordId === record.recordId)) {
      throw new Error(`სამედიცინო ჩანაწერი ID=${record.recordId} უკვე არსებობს`);
    }
    this.records.push(record);
  }

  public getAllRecords(): BaseMedicalRecord[] {
    return [...this.records];
  }

  public getRecordsByPatient(patientId: number): BaseMedicalRecord[] {
    return this.records.filter((r) => r.getPatientId() === patientId);
  }

  public generateBillingInvoice(recordId: number): BillingInvoice | undefined {
    const record = this.records.find((r) => r.recordId === recordId);
    if (!record) return undefined;

    const patient = this.patients.find((p) => p.id === record.getPatientId());
    if (!patient) return undefined;

    const discount = isPremiumPatient(patient) ? patient.insuranceDiscountPercent : 0;
    const treatmentCost = record.calculateTreatmentCost(discount);
    record.markAsPaid();

    const invoice: BillingInvoice = {
      invoiceId: this.nextInvoiceId++,
      recordId: record.recordId,
      patient: toBillingPatientInfo(patient),
      recordType: record.getRecordType(),
      treatmentCost,
      discountAppliedPercent: discount,
      issuedAt: new Date().toISOString().split("T")[0],
      status: record.getStatus(),
    };

    this.invoices.push(invoice);
    return { ...invoice, patient: { ...invoice.patient } };
  }

  public getAllInvoices(): BillingInvoice[] {
    return this.invoices.map((inv) => ({ ...inv, patient: { ...inv.patient } }));
  }

  public getTotalRevenue(): number {
    const sum = this.invoices.reduce((acc, inv) => acc + inv.treatmentCost, 0);
    return Math.round(sum * 100) / 100;
  }
}
