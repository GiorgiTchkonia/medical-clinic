// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 3: ნოდო ნუგზარაშვილი (Pharmacy Module)
// ============================================================================
export function isNarcoticMedication(medication) {
    return "specialPermitId" in medication;
}
export function toReceiptMedication(medication) {
    if (isNarcoticMedication(medication)) {
        const { manufacturerCost, licenseKey, ...safeNarcotic } = medication;
        return safeNarcotic;
    }
    const { manufacturerCost, licenseKey, ...safeStandard } = medication;
    return safeStandard;
}
export function formatDateISO(date) {
    return date.toISOString().split("T")[0];
}
export class BasePrescription {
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
export class ChronicPrescription extends BasePrescription {
    constructor(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity, refillsAllowed = 3, validityMonths = 6) {
        super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
        this.refillsAllowed = refillsAllowed;
        this.validityMonths = validityMonths;
    }
    getRefillsAllowed() {
        return this.refillsAllowed;
    }
    calculateExpirationDate() {
        return this.addDays(this.issueDate, this.validityMonths * 30);
    }
    getPrescriptionType() {
        return `ქრონიკული რეცეპტი (${this.refillsAllowed} განახლება)`;
    }
}
export class AcutePrescription extends BasePrescription {
    constructor(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity, isControlled = false) {
        super(prescriptionId, patientId, doctorId, medicationId, issueDate, quantity);
        this.isControlled = isControlled;
    }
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
export class PharmacyManager {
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
