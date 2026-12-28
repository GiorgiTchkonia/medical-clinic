// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 2: დიანა შავაძე (Patients Module)
// ============================================================================
export function isPremiumPatient(patient) {
    return "vipInsuranceCode" in patient;
}
export function toBillingPatientInfo(patient) {
    if (isPremiumPatient(patient)) {
        const { confidentialDiagnosis, geneticCode, ...billingVip } = patient;
        return billingVip;
    }
    const { confidentialDiagnosis, geneticCode, ...billingStandard } = patient;
    return billingStandard;
}
export class BaseMedicalRecord {
    constructor(recordId, patientId, doctorId, baseServiceFee, visitDate) {
        this.status = "აქტიური";
        if (!Number.isFinite(baseServiceFee) || baseServiceFee < 0) {
            throw new Error("საბაზისო საფასური არ შეიძლება იყოს უარყოფითი");
        }
        this.recordId = recordId;
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.baseServiceFee = baseServiceFee;
        this.visitDate = visitDate;
    }
    applyInsuranceDiscount(amount, discountPercent) {
        const safeDiscount = Math.min(100, Math.max(0, discountPercent));
        const discounted = amount * (1 - safeDiscount / 100);
        return Math.round(discounted * 100) / 100;
    }
    getPatientId() {
        return this.patientId;
    }
    getDoctorId() {
        return this.doctorId;
    }
    getVisitDate() {
        return this.visitDate;
    }
    getStatus() {
        return this.status;
    }
    markAsPaid() {
        this.status = "გადახდილი";
    }
}
export class InpatientRecord extends BaseMedicalRecord {
    constructor(recordId, patientId, doctorId, baseServiceFee, visitDate, daysHospitalized, dailyRoomRate, procedureFee) {
        super(recordId, patientId, doctorId, baseServiceFee, visitDate);
        if (daysHospitalized < 1) {
            throw new Error("სტაციონარში ყოფნის დღეები უნდა იყოს მინიმუმ 1");
        }
        this.daysHospitalized = daysHospitalized;
        this.dailyRoomRate = dailyRoomRate;
        this.procedureFee = procedureFee;
    }
    getDaysHospitalized() {
        return this.daysHospitalized;
    }
    calculateTreatmentCost(discountPercent = 0) {
        const total = this.baseServiceFee +
            this.daysHospitalized * this.dailyRoomRate +
            this.procedureFee;
        return this.applyInsuranceDiscount(total, discountPercent);
    }
    getRecordType() {
        return "სტაციონარული მკურნალობა";
    }
}
export class OutpatientRecord extends BaseMedicalRecord {
    constructor(recordId, patientId, doctorId, baseServiceFee, visitDate, consultationCount, labTestsCost) {
        super(recordId, patientId, doctorId, baseServiceFee, visitDate);
        if (consultationCount < 1) {
            throw new Error("კონსულტაციების რაოდენობა უნდა იყოს მინიმუმ 1");
        }
        this.consultationCount = consultationCount;
        this.labTestsCost = labTestsCost;
    }
    calculateTreatmentCost(discountPercent = 0) {
        const total = this.baseServiceFee * this.consultationCount + this.labTestsCost;
        return this.applyInsuranceDiscount(total, discountPercent);
    }
    getRecordType() {
        return "ამბულატორიული ვიზიტი";
    }
}
export class PatientManager {
    constructor() {
        this.patients = [];
        this.records = [];
        this.invoices = [];
        this.nextInvoiceId = 1001;
    }
    registerPatient(patient) {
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
    getAllBillingPatients() {
        return this.patients.map((p) => toBillingPatientInfo(p));
    }
    findBillingPatientById(id) {
        const found = this.patients.find((p) => p.id === id);
        return found ? toBillingPatientInfo(found) : undefined;
    }
    updateAnamnesis(id, newAnamnesis) {
        const patient = this.patients.find((p) => p.id === id);
        if (!patient || !newAnamnesis.trim())
            return false;
        patient.anamnesis = newAnamnesis.trim();
        return true;
    }
    removePatient(id) {
        const initialLength = this.patients.length;
        this.patients = this.patients.filter((p) => p.id !== id);
        return this.patients.length < initialLength;
    }
    getDiscountPercent(patientId) {
        const patient = this.patients.find((p) => p.id === patientId);
        if (!patient || !isPremiumPatient(patient))
            return 0;
        return patient.insuranceDiscountPercent;
    }
    addMedicalRecord(record) {
        const patientExists = this.patients.some((p) => p.id === record.getPatientId());
        if (!patientExists) {
            throw new Error(`პაციენტი ID=${record.getPatientId()} ვერ მოიძებნა`);
        }
        if (this.records.some((r) => r.recordId === record.recordId)) {
            throw new Error(`სამედიცინო ჩანაწერი ID=${record.recordId} უკვე არსებობს`);
        }
        this.records.push(record);
    }
    getAllRecords() {
        return [...this.records];
    }
    getRecordsByPatient(patientId) {
        return this.records.filter((r) => r.getPatientId() === patientId);
    }
    generateBillingInvoice(recordId) {
        const record = this.records.find((r) => r.recordId === recordId);
        if (!record)
            return undefined;
        const patient = this.patients.find((p) => p.id === record.getPatientId());
        if (!patient)
            return undefined;
        const discount = isPremiumPatient(patient) ? patient.insuranceDiscountPercent : 0;
        const treatmentCost = record.calculateTreatmentCost(discount);
        record.markAsPaid();
        const invoice = {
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
    getAllInvoices() {
        return this.invoices.map((inv) => ({ ...inv, patient: { ...inv.patient } }));
    }
    getTotalRevenue() {
        const sum = this.invoices.reduce((acc, inv) => acc + inv.treatmentCost, 0);
        return Math.round(sum * 100) / 100;
    }
}
