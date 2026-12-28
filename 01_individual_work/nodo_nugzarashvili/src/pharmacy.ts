// ============================================================================
// ციფრული კლინიკა (Digital Clinic)
// სტუდენტი 3: ნოდო ნუგზარაშვილი
// მოდული: რეცეპტებისა და აფთიაქის მოდული (Pharmacy Module)
// ============================================================================

// --- 1. ტიპები (type) ---
type MedicationCategory =
  | "ანტიბიოტიკი"
  | "ტკივილგამაყუჩებელი"
  | "კარდიოლოგიური"
  | "სპეციალური კონტროლის"
  | "ვიტამინი";

type DosageForm = "ტაბლეტი" | "კაფსულა" | "ამპულა" | "სიროფი";
type PrescriptionStatus = "აქტიური" | "გაცემული" | "ვადაგასული";

// --- 2. ინტერფეისები (interface და extends) ---
interface IMedication {
  id: number;
  name: string;             // დასახელება
  dosage: string;           // დოზირება
  category: MedicationCategory;
  form: DosageForm;
  retailPrice: number;      // გასაყიდი ფასი
  stock: number;            // მარაგი
  manufacturerCost: number; // სენსიტიური (არ ჩანს მყიდველის ჩეკში)
  licenseKey: string;       // სენსიტიური (არ ჩანს მყიდველის ჩეკში)
}

interface INarcoticMedication extends IMedication {
  specialPermitId: string;         // სპეციალური ნებართვის ID
  controlledSubstanceLevel: 1 | 2 | 3;
}

// --- 3. მონაცემთა დაცვა (Omit<T, K>) ---
type CustomerReceiptMedication = Omit<IMedication, "manufacturerCost" | "licenseKey">;
type CustomerReceiptNarcotic = Omit<INarcoticMedication, "manufacturerCost" | "licenseKey">;

interface CustomerReceipt {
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

function isNarcoticMedication(
  medication: IMedication | INarcoticMedication
): medication is INarcoticMedication {
  return "specialPermitId" in medication;
}

// რეალური ველების ამოჭრა destructuring-ით, რათა ჩეკზე არ გაჟონოს თვითღირებულება და ლიცენზიის გასაღები
function toReceiptMedication(
  medication: IMedication | INarcoticMedication
): CustomerReceiptMedication | CustomerReceiptNarcotic {
  if (isNarcoticMedication(medication)) {
    const { manufacturerCost, licenseKey, ...safeNarcotic } = medication;
    return safeNarcotic;
  }
  const { manufacturerCost, licenseKey, ...safeStandard } = medication;
  return safeStandard;
}

function formatDateISO(date: Date): string {
  return date.toISOString().split("T")[0];
}

// --- 4. აბსტრაქტული კლასი (Abstraction + protected) ---
abstract class BasePrescription {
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

// --- 5. მემკვიდრეობითობა და პოლიმორფიზმი (extends, super, override) ---
class ChronicPrescription extends BasePrescription {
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

  // ქრონიკული რეცეპტის ვადა: validityMonths * 30 დღე (სტანდარტულად 180 დღე)
  override calculateExpirationDate(): Date {
    return this.addDays(this.issueDate, this.validityMonths * 30);
  }

  override getPrescriptionType(): string {
    return `ქრონიკული რეცეპტი (${this.refillsAllowed} განახლება)`;
  }
}

class AcutePrescription extends BasePrescription {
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

  // მწვავე რეცეპტის ვადა: კონტროლირებადი (ნარკოტიკული) — 7 დღე, სტანდარტული — 14 დღე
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

// --- 6. ინკაფსულაცია (Manager კლასი + private მასივი) ---
class PharmacyManager {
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

// ============================================================================
// დემონსტრაცია (ინდივიდუალური გაშვებისთვის)
// ============================================================================
const pharmacyManager = new PharmacyManager();

const bloodPressureMed: IMedication = {
  id: 301,
  name: "ლოზარტანი",
  dosage: "50mg",
  category: "კარდიოლოგიური",
  form: "ტაბლეტი",
  retailPrice: 18.5,
  stock: 40,
  manufacturerCost: 7.2,
  licenseKey: "LIC-CARDIO-9910-SECRET",
};

const narcoticPainkiller: INarcoticMedication = {
  id: 302,
  name: "ტრამადოლი",
  dosage: "100mg",
  category: "სპეციალური კონტროლის",
  form: "ამპულა",
  retailPrice: 45,
  stock: 15,
  manufacturerCost: 19.4,
  licenseKey: "LIC-NARC-7722-TOPSECRET",
  specialPermitId: "SP-PERMIT-2026-09",
  controlledSubstanceLevel: 2,
};

pharmacyManager.addMedication(bloodPressureMed);
pharmacyManager.addMedication(narcoticPainkiller);

const issueDate = new Date("2026-12-29");
const chronicRx = new ChronicPrescription(401, 101, 1, bloodPressureMed.id, issueDate, 2, 3, 6);
const acuteRx = new AcutePrescription(402, 102, 2, narcoticPainkiller.id, issueDate, 1, true);

pharmacyManager.issuePrescription(chronicRx);
pharmacyManager.issuePrescription(acuteRx);

const receipt1 = pharmacyManager.dispensePrescription(401, "მარიამ გელაშვილი", new Date("2026-12-30"));
const receipt2 = pharmacyManager.dispensePrescription(402, "გიორგი ლომიძე", new Date("2026-12-30"));

const allReceipts = pharmacyManager.getAllReceipts();
const costLeaked = allReceipts.some(
  (r) => "manufacturerCost" in r.medication || "licenseKey" in r.medication
);

console.log("=== ნოდო ნუგზარაშვილი — რეცეპტებისა და აფთიაქის მოდული ===");
console.log("ჩეკი #1 (ქრონიკული რეცეპტი):", receipt1);
console.log("ჩეკი #2 (მწვავე კონტროლირებადი რეცეპტი):", receipt2);
console.log("განახლებული მარაგი:", pharmacyManager.getAllCustomerMedications());
console.log("უსაფრთხოების შემოწმება — გაჟონა თვითღირებულება/ლიცენზიის გასაღები?:", costLeaked);

// პოლიმორფული გადარბენა BasePrescription[] მასივზე
const allPrescriptions: BasePrescription[] = pharmacyManager.getAllPrescriptions();
console.log("რეცეპტების ვადის პოლიმორფული გამოთვლა:");
allPrescriptions.forEach((rx) => {
  console.log(`- ${rx.getPrescriptionType()} | ვადა: ${formatDateISO(rx.calculateExpirationDate())}`);
});

if (typeof document !== "undefined") {
  let nextRxId = 403;
  let feedback: { ok: boolean; text: string } | null = null;

  const renderPharmacyUI = () => {
    const outputEl = document.getElementById("output");
    if (!outputEl) return;
    const meds = pharmacyManager.getAllCustomerMedications();
    const receipts = pharmacyManager.getAllReceipts();

    outputEl.innerHTML = `
      <section class="section">
        <h2>რეცეპტები და აფთიაქის მარაგი (სტუდენტი 3: ნოდო ნუგზარაშვილი)</h2>
        <div class="two-col">
          <div>
            <table>
              <thead>
                <tr><th>მედიკამენტი</th><th>კატეგორია</th><th>ფასი</th><th>მარაგი</th></tr>
              </thead>
              <tbody>
                ${meds
                  .map(
                    (m) => `
                  <tr>
                    <td><strong>${m.name}</strong> (${m.dosage})</td>
                    <td>${
                      isNarcoticMedication(m as IMedication)
                        ? `<span class="badge narc">სპეც-ნებართვა (${(m as INarcoticMedication).specialPermitId})</span>`
                        : m.category
                    }</td>
                    <td>${m.retailPrice} ₾</td>
                    <td><span class="badge">${m.stock} ცალი</span></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>

            <table>
              <thead>
                <tr><th>ჩეკი</th><th>პაციენტი</th><th>მედიკამენტი</th><th>ვადა</th><th>სულ</th></tr>
              </thead>
              <tbody>
                ${receipts
                  .map(
                    (r) => `
                  <tr>
                    <td>#${r.receiptId}</td>
                    <td>${r.patientName}</td>
                    <td>${r.medication.name} × ${r.quantity}</td>
                    <td>${r.expirationDate}</td>
                    <td><strong>${r.totalPrice} ₾</strong></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
            <div class="shield">✓ Omit-ით დაცული: manufacturerCost და licenseKey ამოჭრილია (გაჟონვა: ${costLeaked})</div>
          </div>

          <form id="rx-form" class="form-box">
            <h3 style="margin:0 0 10px;font-size:0.98rem;color:#0b3954;">რეცეპტის გაცემა</h3>
            <div class="field">
              <label for="rx-pat-name">პაციენტის სახელი</label>
              <input id="rx-pat-name" type="text" value="მარიამ გელაშვილი" />
            </div>
            <div class="field">
              <label for="rx-med-sel">მედიკამენტი</label>
              <select id="rx-med-sel">
                ${meds.map((m) => `<option value="${m.id}">${m.name} (${m.dosage}) — ${m.retailPrice} ₾</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="rx-type-sel">რეცეპტის ტიპი</label>
              <select id="rx-type-sel">
                <option value="chronic">ქრონიკული (180 დღე)</option>
                <option value="acute">მწვავე (7 ან 14 დღე)</option>
              </select>
            </div>
            <div class="field">
              <label for="rx-qty-in">რაოდენობა</label>
              <input id="rx-qty-in" type="number" min="1" max="10" value="1" />
            </div>
            <button type="submit" class="action">გაცემა და ჩეკის ბეჭდვა</button>
            ${feedback ? `<div class="alert ${feedback.ok ? "ok" : "err"}">${feedback.text}</div>` : ""}
          </form>
        </div>
      </section>
    `;

    document.getElementById("rx-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const patName = (document.getElementById("rx-pat-name") as HTMLInputElement).value.trim() || "პაციენტი";
      const medId = Number((document.getElementById("rx-med-sel") as HTMLSelectElement).value);
      const rxType = (document.getElementById("rx-type-sel") as HTMLSelectElement).value;
      const qty = Math.max(1, Number((document.getElementById("rx-qty-in") as HTMLInputElement).value));
      const med = pharmacyManager.findMedicationById(medId);
      if (!med) return;

      const isControlled = isNarcoticMedication(med as IMedication);
      const rx =
        rxType === "chronic"
          ? new ChronicPrescription(nextRxId++, 101, 1, medId, new Date("2026-12-29"), qty, 3, 6)
          : new AcutePrescription(nextRxId++, 102, 2, medId, new Date("2026-12-29"), qty, isControlled);
      pharmacyManager.issuePrescription(rx);
      const rec = pharmacyManager.dispensePrescription(rx.prescriptionId, patName, new Date("2026-12-30"));
      feedback = rec
        ? { ok: true, text: `ჩეკი #${rec.receiptId} გაიცა (${rec.totalPrice} ₾, ვადა: ${rec.expirationDate})` }
        : { ok: false, text: "მარაგი არასაკმარისია" };
      renderPharmacyUI();
    });
  };

  renderPharmacyUI();
}
