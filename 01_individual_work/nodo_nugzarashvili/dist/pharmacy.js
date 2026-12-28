"use strict";
// ============================================================================
// ციფრული კლინიკა (Digital Clinic)
// სტუდენტი 3: ნოდო ნუგზარაშვილი
// მოდული: რეცეპტებისა და აფთიაქის მოდული (Pharmacy Module)
// ============================================================================
function isNarcoticMedication(medication) {
    return "specialPermitId" in medication;
}
// რეალური ველების ამოჭრა destructuring-ით, რათა ჩეკზე არ გაჟონოს თვითღირებულება და ლიცენზიის გასაღები
function toReceiptMedication(medication) {
    if (isNarcoticMedication(medication)) {
        const { manufacturerCost, licenseKey, ...safeNarcotic } = medication;
        return safeNarcotic;
    }
    const { manufacturerCost, licenseKey, ...safeStandard } = medication;
    return safeStandard;
}
function formatDateISO(date) {
    return date.toISOString().split("T")[0];
}
// --- 4. აბსტრაქტული კლასი (Abstraction + protected) ---
class BasePrescription {
    constructor(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity) {
        this.status = "აქტიური";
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
    addDays(base, days) {
        const result = new Date(base.getTime());
        result.setDate(result.getDate() + days);
        return result;
    }
    getPatientId() {
        return this.patientId;
    }
    getDoctorId() {
        return this.doctorId;
    }
    getMedicationId() {
        return this.medicationId;
    }
    getQuantity() {
        return this.quantity;
    }
    getIssueDate() {
        return new Date(this.issueDate.getTime());
    }
    getStatus() {
        return this.status;
    }
    markAsDispensed() {
        this.status = "გაცემული";
    }
    markAsExpired() {
        this.status = "ვადაგასული";
    }
    isExpired(currentDate = new Date()) {
        return currentDate.getTime() > this.calculateExpirationDate().getTime();
    }
}
// --- 5. მემკვიდრეობითობა და პოლიმორფიზმი (extends, super, override) ---
class ChronicPrescription extends BasePrescription {
    constructor(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity, refillsAllowed = 3, validityMonths = 6) {
        super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
        this.refillsAllowed = refillsAllowed;
        this.validityMonths = validityMonths;
    }
    getRefillsAllowed() {
        return this.refillsAllowed;
    }
    // ქრონიკული რეცეპტის ვადა: validityMonths * 30 დღე (სტანდარტულად 180 დღე)
    calculateExpirationDate() {
        return this.addDays(this.issueDate, this.validityMonths * 30);
    }
    getPrescriptionType() {
        return `ქრონიკული რეცეპტი (${this.refillsAllowed} განახლება)`;
    }
}
class AcutePrescription extends BasePrescription {
    constructor(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity, isControlled = false) {
        super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
        this.isControlled = isControlled;
    }
    // მწვავე რეცეპტის ვადა: კონტროლირებადი (ნარკოტიკული) — 7 დღე, სტანდარტული — 14 დღე
    calculateExpirationDate() {
        const validDays = this.isControlled ? 7 : 14;
        return this.addDays(this.issueDate, validDays);
    }
    getPrescriptionType() {
        return this.isControlled
            ? "მწვავე რეცეპტი (სპეციალური კონტროლის)"
            : "მწვავე რეცეპტი (სტანდარტული)";
    }
}
// --- 6. ინკაფსულაცია (Manager კლასი + private მასივი) ---
class PharmacyManager {
    constructor() {
        this.medications = [];
        this.prescriptions = [];
        this.receipts = [];
        this.nextReceiptId = 5001;
    }
    addMedication(medication) {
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
    getAllCustomerMedications() {
        return this.medications.map((m) => toReceiptMedication(m));
    }
    findMedicationById(id) {
        const found = this.medications.find((m) => m.id === id);
        return found ? toReceiptMedication(found) : undefined;
    }
    updateStock(id, delta) {
        const med = this.medications.find((m) => m.id === id);
        if (!med || med.stock + delta < 0)
            return false;
        med.stock += delta;
        return true;
    }
    removeMedication(id) {
        const initialLength = this.medications.length;
        this.medications = this.medications.filter((m) => m.id !== id);
        return this.medications.length < initialLength;
    }
    issuePrescription(prescription) {
        const medExists = this.medications.some((m) => m.id === prescription.getMedicationId());
        if (!medExists) {
            throw new Error(`მედიკამენტი ID=${prescription.getMedicationId()} ვერ მოიძებნა`);
        }
        if (this.prescriptions.some((p) => p.prescriptionId === prescription.prescriptionId)) {
            throw new Error(`რეცეპტი ID=${prescription.prescriptionId} უკვე არსებობს`);
        }
        this.prescriptions.push(prescription);
    }
    getAllPrescriptions() {
        return [...this.prescriptions];
    }
    getPrescriptionsByPatient(patientId) {
        return this.prescriptions.filter((p) => p.getPatientId() === patientId);
    }
    dispensePrescription(prescriptionId, patientName, currentDate = new Date("2026-12-30")) {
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
        const receipt = {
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
    getAllReceipts() {
        return this.receipts.map((r) => ({ ...r, medication: { ...r.medication } }));
    }
}
// ============================================================================
// დემონსტრაცია (ინდივიდუალური გაშვებისთვის)
// ============================================================================
const pharmacyManager = new PharmacyManager();
const bloodPressureMed = {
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
const narcoticPainkiller = {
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
const costLeaked = allReceipts.some((r) => "manufacturerCost" in r.medication || "licenseKey" in r.medication);
console.log("=== ნოდო ნუგზარაშვილი — რეცეპტებისა და აფთიაქის მოდული ===");
console.log("ჩეკი #1 (ქრონიკული რეცეპტი):", receipt1);
console.log("ჩეკი #2 (მწვავე კონტროლირებადი რეცეპტი):", receipt2);
console.log("განახლებული მარაგი:", pharmacyManager.getAllCustomerMedications());
console.log("უსაფრთხოების შემოწმება — გაჟონა თვითღირებულება/ლიცენზიის გასაღები?:", costLeaked);
// პოლიმორფული გადარბენა BasePrescription[] მასივზე
const allPrescriptions = pharmacyManager.getAllPrescriptions();
console.log("რეცეპტების ვადის პოლიმორფული გამოთვლა:");
allPrescriptions.forEach((rx) => {
    console.log(`- ${rx.getPrescriptionType()} | ვადა: ${formatDateISO(rx.calculateExpirationDate())}`);
});
if (typeof document !== "undefined") {
    let nextRxId = 403;
    let feedback = null;
    const renderPharmacyUI = () => {
        const outputEl = document.getElementById("output");
        if (!outputEl)
            return;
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
            .map((m) => `
                  <tr>
                    <td><strong>${m.name}</strong> (${m.dosage})</td>
                    <td>${isNarcoticMedication(m)
            ? `<span class="badge narc">სპეც-ნებართვა (${m.specialPermitId})</span>`
            : m.category}</td>
                    <td>${m.retailPrice} ₾</td>
                    <td><span class="badge">${m.stock} ცალი</span></td>
                  </tr>
                `)
            .join("")}
              </tbody>
            </table>

            <table>
              <thead>
                <tr><th>ჩეკი</th><th>პაციენტი</th><th>მედიკამენტი</th><th>ვადა</th><th>სულ</th></tr>
              </thead>
              <tbody>
                ${receipts
            .map((r) => `
                  <tr>
                    <td>#${r.receiptId}</td>
                    <td>${r.patientName}</td>
                    <td>${r.medication.name} × ${r.quantity}</td>
                    <td>${r.expirationDate}</td>
                    <td><strong>${r.totalPrice} ₾</strong></td>
                  </tr>
                `)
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
            const patName = document.getElementById("rx-pat-name").value.trim() || "პაციენტი";
            const medId = Number(document.getElementById("rx-med-sel").value);
            const rxType = document.getElementById("rx-type-sel").value;
            const qty = Math.max(1, Number(document.getElementById("rx-qty-in").value));
            const med = pharmacyManager.findMedicationById(medId);
            if (!med)
                return;
            const isControlled = isNarcoticMedication(med);
            const rx = rxType === "chronic"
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
