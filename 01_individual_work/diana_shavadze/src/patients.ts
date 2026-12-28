// ============================================================================
// ციფრული კლინიკა (Digital Clinic)
// სტუდენტი 2: დიანა შავაძე
// მოდული: პაციენტების და სამედიცინო ბარათების მოდული (Patients Module)
// ============================================================================

// --- 1. ტიპები (type) ---
type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
type RecordStatus = "აქტიური" | "დახურული" | "გადახდილი";

// --- 2. ინტერფეისები (interface და extends) ---
interface IPatient {
  id: number;
  name: string;
  anamnesis: string;             // ანამნეზი
  bloodGroup: BloodGroup;
  confidentialDiagnosis: string; // კონფიდენციალური დიაგნოზი (არ ჩანს ინვოისში)
  geneticCode: string;           // გენეტიკური კოდი (არ ჩანს ინვოისში)
}

interface IPremiumPatient extends IPatient {
  vipInsuranceCode: string;         // VIP დაზღვევის კოდი
  insuranceDiscountPercent: number; // ფასდაკლების პროცენტი (0–100)
  personalCoordinator: string;
}

// --- 3. მონაცემთა დაცვა (Omit<T, K>) ---
type BillingPatientInfo = Omit<IPatient, "confidentialDiagnosis" | "geneticCode">;
type BillingPremiumPatientInfo = Omit<IPremiumPatient, "confidentialDiagnosis" | "geneticCode">;

interface BillingInvoice {
  invoiceId: number;
  recordId: number;
  patient: BillingPatientInfo | BillingPremiumPatientInfo;
  recordType: string;
  treatmentCost: number;
  discountAppliedPercent: number;
  issuedAt: string;
  status: RecordStatus;
}

function isPremiumPatient(patient: IPatient | IPremiumPatient): patient is IPremiumPatient {
  return "vipInsuranceCode" in patient;
}

// რეალური ველების ამოჭრა destructuring-ით, რათა ინვოისში არ გაჟონოს დიაგნოზი და გენეტიკური კოდი
function toBillingPatientInfo(
  patient: IPatient | IPremiumPatient
): BillingPatientInfo | BillingPremiumPatientInfo {
  if (isPremiumPatient(patient)) {
    const { confidentialDiagnosis, geneticCode, ...billingVip } = patient;
    return billingVip;
  }
  const { confidentialDiagnosis, geneticCode, ...billingStandard } = patient;
  return billingStandard;
}

// --- 4. აბსტრაქტული კლასი (Abstraction + protected) ---
abstract class BaseMedicalRecord {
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

// --- 5. მემკვიდრეობითობა და პოლიმორფიზმი (extends, super, override) ---
class InpatientRecord extends BaseMedicalRecord {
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

class OutpatientRecord extends BaseMedicalRecord {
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

// --- 6. ინკაფსულაცია (Manager კლასი + private მასივი) ---
class PatientManager {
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

// ============================================================================
// დემონსტრაცია (ინდივიდუალური გაშვებისთვის)
// ============================================================================
const patientManager = new PatientManager();

const standardPatient: IPatient = {
  id: 101,
  name: "მარიამ გელაშვილი",
  anamnesis: "არტერიული წნევის ცვალებადობა, თავბრუსხვევა",
  bloodGroup: "A+",
  confidentialDiagnosis: "ჰიპერტენზია II სტადია (საიდუმლო)",
  geneticCode: "GEN-9921-ALPHA",
};

const vipPatient: IPremiumPatient = {
  id: 102,
  name: "გიორგი ლომიძე",
  anamnesis: "მენისკის ტრავმა, საჭიროებს ართროსკოპიას",
  bloodGroup: "O-",
  confidentialDiagnosis: "მარჯვენა მუხლის მენისკის სრული გახევა (საიდუმლო)",
  geneticCode: "GEN-7745-OMEGA",
  vipInsuranceCode: "VIP-MED-2026-88",
  insuranceDiscountPercent: 25,
  personalCoordinator: "თამარ იოსელიანი",
};

patientManager.registerPatient(standardPatient);
patientManager.registerPatient(vipPatient);

const outpatient = new OutpatientRecord(201, standardPatient.id, 1, 120, "2026-12-29", 2, 180);
const inpatient = new InpatientRecord(202, vipPatient.id, 2, 250, "2026-12-29", 4, 300, 1400);

patientManager.addMedicalRecord(outpatient);
patientManager.addMedicalRecord(inpatient);

const invoice1 = patientManager.generateBillingInvoice(201);
const invoice2 = patientManager.generateBillingInvoice(202);

const invoices = patientManager.getAllInvoices();
const secretLeaked = invoices.some(
  (inv) => "confidentialDiagnosis" in inv.patient || "geneticCode" in inv.patient
);

console.log("=== დიანა შავაძე — პაციენტების და სამედიცინო ბარათების მოდული ===");
console.log("ამბულატორიული ინვოისი:", invoice1);
console.log("სტაციონარული VIP ინვოისი (25% ფასდაკლებით):", invoice2);
console.log("კლინიკის ჯამური შემოსავალი:", patientManager.getTotalRevenue(), "₾");
console.log("უსაფრთხოების შემოწმება — გაჟონა დიაგნოზი/გენეტიკური კოდი?:", secretLeaked);

// პოლიმორფული გადარბენა BaseMedicalRecord[] მასივზე
const allRecords: BaseMedicalRecord[] = patientManager.getAllRecords();
console.log("მკურნალობის ღირებულების პოლიმორფული შეჯამება:");
allRecords.forEach((rec) => {
  console.log(`- ${rec.getRecordType()} (ბარათი #${rec.recordId}): ${rec.calculateTreatmentCost(0)} ₾ (ფასდაკლების გარეშე)`);
});

if (typeof document !== "undefined") {
  let nextRecId = 203;
  let feedbackText: string | null = null;

  const renderPatientsUI = () => {
    const outputEl = document.getElementById("output");
    if (!outputEl) return;
    const billingPatients = patientManager.getAllBillingPatients();
    const currentInvoices = patientManager.getAllInvoices();

    outputEl.innerHTML = `
      <section class="section">
        <h2>პაციენტები და ბილინგის ინვოისები (სტუდენტი 2: დიანა შავაძე)</h2>
        <div class="two-col">
          <div>
            ${billingPatients
              .map((p) => {
                const vip = isPremiumPatient(p as IPatient);
                return `
                  <div class="card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <strong>${p.name}</strong>
                      <span class="badge ${vip ? "vip" : ""}">${p.bloodGroup} • ${vip ? "VIP (-" + (p as IPremiumPatient).insuranceDiscountPercent + "%)" : "სტანდარტული"}</span>
                    </div>
                    <div style="font-size:0.86rem;color:#475569;">ანამნეზი: ${p.anamnesis}</div>
                    <div class="shield">✓ Omit-ით დაცული: confidentialDiagnosis და geneticCode ამოჭრილია (გაჟონვა: ${secretLeaked})</div>
                  </div>
                `;
              })
              .join("")}

            <table>
              <thead>
                <tr><th>ინვოისი</th><th>პაციენტი</th><th>ტიპი</th><th>ფასდაკლება</th><th>თანხა</th></tr>
              </thead>
              <tbody>
                ${currentInvoices
                  .map(
                    (inv) => `
                  <tr>
                    <td>#${inv.invoiceId}</td>
                    <td>${inv.patient.name}</td>
                    <td>${inv.recordType}</td>
                    <td>${inv.discountAppliedPercent}%</td>
                    <td><strong>${inv.treatmentCost} ₾</strong></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
            <div style="margin-top:10px;font-weight:700;color:#0b3954;">ჯამური შემოსავალი: ${patientManager.getTotalRevenue()} ₾</div>
          </div>

          <form id="pat-bill-form" class="form-box">
            <h3 style="margin:0 0 10px;font-size:0.98rem;color:#0b3954;">ახალი ინვოისის გამოწერა</h3>
            <div class="field">
              <label for="pat-select">პაციენტი</label>
              <select id="pat-select">
                ${billingPatients.map((p) => `<option value="${p.id}">${p.name}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="pat-rec-type">მკურნალობის ტიპი</label>
              <select id="pat-rec-type">
                <option value="outpatient">ამბულატორიული (OutpatientRecord)</option>
                <option value="inpatient">სტაციონარული (InpatientRecord)</option>
              </select>
            </div>
            <div class="field">
              <label for="pat-units">დღეები / კონსულტაციები</label>
              <input id="pat-units" type="number" min="1" value="2" />
            </div>
            <button type="submit" class="action">ინვოისის გენერირება</button>
            ${feedbackText ? `<div class="alert">${feedbackText}</div>` : ""}
          </form>
        </div>
      </section>
    `;

    document.getElementById("pat-bill-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const patId = Number((document.getElementById("pat-select") as HTMLSelectElement).value);
      const recType = (document.getElementById("pat-rec-type") as HTMLSelectElement).value;
      const units = Math.max(1, Number((document.getElementById("pat-units") as HTMLInputElement).value));
      const rec =
        recType === "inpatient"
          ? new InpatientRecord(nextRecId++, patId, 2, 250, "2026-12-29", units, 300, 900)
          : new OutpatientRecord(nextRecId++, patId, 1, 120, "2026-12-29", units, 150);
      patientManager.addMedicalRecord(rec);
      const inv = patientManager.generateBillingInvoice(rec.recordId);
      feedbackText = inv ? `ინვოისი #${inv.invoiceId} შეიქმნა (${inv.treatmentCost} ₾)` : null;
      renderPatientsUI();
    });
  };

  renderPatientsUI();
}
