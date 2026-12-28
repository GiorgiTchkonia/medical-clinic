(function() {
// --- doctors.js ---
// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 1: გიორგი ჭყონია (Doctors Module)
// ============================================================================
function isSurgeonDoctor(doctor) {
    return "surgeryLicense" in doctor;
}
function toPublicDoctorProfile(doctor) {
    if (isSurgeonDoctor(doctor)) {
        const { salary, internalRating, ...publicSurgeon } = doctor;
        return publicSurgeon;
    }
    const { salary, internalRating, ...publicDoctor } = doctor;
    return publicDoctor;
}
class BaseSchedule {
    constructor(scheduleId, doctorId, doctorName, date) {
        this.bookedSlots = [];
        this.status = "თავისუფალი";
        this.scheduleId = scheduleId;
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.date = date;
    }
    isValidTimeFormat(timeSlot) {
        const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeSlot);
        return match !== null;
    }
    toMinutes(timeSlot) {
        const [hours, minutes] = timeSlot.split(":").map(Number);
        return hours * 60 + minutes;
    }
    getDoctorId() {
        return this.doctorId;
    }
    getDoctorName() {
        return this.doctorName;
    }
    getDate() {
        return this.date;
    }
    getStatus() {
        return this.status;
    }
    getBookedSlots() {
        return [...this.bookedSlots];
    }
    bookSlot(timeSlot) {
        if (!this.validateTimeSlot(timeSlot)) {
            return false;
        }
        this.bookedSlots.push(timeSlot);
        this.status = "დაჯავშნილი";
        return true;
    }
}
class ConsultationSchedule extends BaseSchedule {
    constructor(scheduleId, doctorId, doctorName, date, maxDailyConsultations = 12) {
        super(scheduleId, doctorId, doctorName, date);
        this.maxDailyConsultations = maxDailyConsultations;
    }
    validateTimeSlot(timeSlot) {
        if (!this.isValidTimeFormat(timeSlot))
            return false;
        if (this.bookedSlots.includes(timeSlot))
            return false;
        if (this.bookedSlots.length >= this.maxDailyConsultations)
            return false;
        const totalMinutes = this.toMinutes(timeSlot);
        const startMinutes = 9 * 60;
        const endMinutes = 17 * 60 + 30;
        const minutePart = totalMinutes % 60;
        return (totalMinutes >= startMinutes &&
            totalMinutes <= endMinutes &&
            (minutePart === 0 || minutePart === 30));
    }
    getScheduleType() {
        return "კონსულტაციის განრიგი";
    }
}
class SurgerySchedule extends BaseSchedule {
    constructor(scheduleId, doctorId, doctorName, date, operatingRoom, surgeryLicense) {
        super(scheduleId, doctorId, doctorName, date);
        this.operatingRoom = operatingRoom;
        this.surgeryLicense = surgeryLicense;
    }
    getOperatingRoom() {
        return this.operatingRoom;
    }
    validateTimeSlot(timeSlot) {
        if (!this.surgeryLicense || this.surgeryLicense.trim().length < 5)
            return false;
        if (!this.isValidTimeFormat(timeSlot))
            return false;
        const totalMinutes = this.toMinutes(timeSlot);
        const startMinutes = 8 * 60;
        const endMinutes = 15 * 60;
        const minutePart = totalMinutes % 60;
        if (totalMinutes < startMinutes || totalMinutes > endMinutes || minutePart !== 0) {
            return false;
        }
        return this.bookedSlots.every((booked) => Math.abs(this.toMinutes(booked) - totalMinutes) >= 120);
    }
    getScheduleType() {
        return `საოპერაციო განრიგი (${this.operatingRoom})`;
    }
}
class DoctorManager {
    constructor() {
        this.doctors = [];
        this.schedules = [];
    }
    addDoctor(doctor) {
        if (this.doctors.some((d) => d.id === doctor.id)) {
            throw new Error(`ექიმი ID=${doctor.id} უკვე დარეგისტრირებულია`);
        }
        if (!Number.isFinite(doctor.salary) || doctor.salary <= 0) {
            throw new Error("ხელფასი უნდა იყოს დადებითი რიცხვი");
        }
        if (!Number.isFinite(doctor.internalRating) || doctor.internalRating < 0 || doctor.internalRating > 5) {
            throw new Error("შიდა რეიტინგი უნდა იყოს 0-დან 5-მდე");
        }
        this.doctors.push({ ...doctor });
    }
    getAllPublicDoctors() {
        return this.doctors.map((doctor) => toPublicDoctorProfile(doctor));
    }
    findPublicDoctorById(id) {
        const found = this.doctors.find((d) => d.id === id);
        return found ? toPublicDoctorProfile(found) : undefined;
    }
    findDoctorsBySpecialty(specialty) {
        return this.doctors
            .filter((d) => d.specialty === specialty)
            .map((d) => toPublicDoctorProfile(d));
    }
    updateDoctorSalary(id, newSalary) {
        if (!Number.isFinite(newSalary) || newSalary <= 0)
            return false;
        const doctor = this.doctors.find((d) => d.id === id);
        if (!doctor)
            return false;
        doctor.salary = newSalary;
        return true;
    }
    updateDoctorRating(id, newRating) {
        if (!Number.isFinite(newRating) || newRating < 0 || newRating > 5)
            return false;
        const doctor = this.doctors.find((d) => d.id === id);
        if (!doctor)
            return false;
        doctor.internalRating = newRating;
        return true;
    }
    removeDoctor(id) {
        const initialLength = this.doctors.length;
        this.doctors = this.doctors.filter((d) => d.id !== id);
        this.schedules = this.schedules.filter((s) => s.getDoctorId() !== id);
        return this.doctors.length < initialLength;
    }
    addSchedule(schedule) {
        const exists = this.doctors.some((d) => d.id === schedule.getDoctorId());
        if (!exists) {
            throw new Error(`ექიმი ID=${schedule.getDoctorId()} ვერ მოიძებნა`);
        }
        if (this.schedules.some((s) => s.scheduleId === schedule.scheduleId)) {
            throw new Error(`განრიგი ID=${schedule.scheduleId} უკვე არსებობს`);
        }
        this.schedules.push(schedule);
    }
    getAllSchedules() {
        return [...this.schedules];
    }
    getSchedulesByDoctor(doctorId) {
        return this.schedules.filter((s) => s.getDoctorId() === doctorId);
    }
    bookAppointment(doctorId, date, timeSlot) {
        const schedule = this.schedules.find((s) => s.getDoctorId() === doctorId && s.getDate() === date);
        if (!schedule) {
            return {
                success: false,
                message: `ექიმისთვის (ID=${doctorId}) ${date} თარიღზე განრიგი არ მოიძებნა`,
            };
        }
        const booked = schedule.bookSlot(timeSlot);
        if (!booked) {
            return {
                success: false,
                scheduleType: schedule.getScheduleType(),
                message: `დრო ${timeSlot} მიუწვდომელია ან არასწორია (${schedule.getScheduleType()})`,
            };
        }
        return {
            success: true,
            scheduleType: schedule.getScheduleType(),
            message: `დაჯავშნილია: ${schedule.getDoctorName()} — ${date} ${timeSlot} (${schedule.getScheduleType()})`,
        };
    }
}

// --- patients.js ---
// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 2: დიანა შავაძე (Patients Module)
// ============================================================================
function isPremiumPatient(patient) {
    return "vipInsuranceCode" in patient;
}
function toBillingPatientInfo(patient) {
    if (isPremiumPatient(patient)) {
        const { confidentialDiagnosis, geneticCode, ...billingVip } = patient;
        return billingVip;
    }
    const { confidentialDiagnosis, geneticCode, ...billingStandard } = patient;
    return billingStandard;
}
class BaseMedicalRecord {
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
class InpatientRecord extends BaseMedicalRecord {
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
class OutpatientRecord extends BaseMedicalRecord {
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
class PatientManager {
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

// --- pharmacy.js ---
// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 3: ნოდო ნუგზარაშვილი (Pharmacy Module)
// ============================================================================
function isNarcoticMedication(medication) {
    return "specialPermitId" in medication;
}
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
class ChronicPrescription extends BasePrescription {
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
class AcutePrescription extends BasePrescription {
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

// --- main.js ---
// ============================================================================
// ციფრული კლინიკა (Digital Clinic) — გუნდური ინტეგრაცია (main.ts)
// გუნდის წევრები:
//   - სტუდენტი 1: გიორგი ჭყონია       (Doctors Module)
//   - სტუდენტი 2: დიანა შავაძე         (Patients Module)
//   - სტუდენტი 3: ნოდო ნუგზარაშვილი   (Pharmacy Module)
// ============================================================================
// 1. სამივე მოდულის მენეჯერების ინიციალიზაცია
const doctorManager = new DoctorManager();
const patientManager = new PatientManager();
const pharmacyManager = new PharmacyManager();
// 2. ექიმებისა და განრიგების დამატება (სტუდენტი 1: გიორგი ჭყონია)
const cardiologist = {
    id: 1,
    name: "დრ. ნინო კაპანაძე",
    specialty: "კარდიოლოგია",
    salary: 4500,
    internalRating: 4.8,
};
const surgeon = {
    id: 2,
    name: "დრ. ლევან ბერიძე",
    specialty: "ქირურგია",
    salary: 7200,
    internalRating: 4.95,
    surgeryLicense: "GEO-SURG-2026-041",
    operatingRoomAccess: true,
};
doctorManager.addDoctor(cardiologist);
doctorManager.addDoctor(surgeon);
const visitDate = "2026-12-29";
doctorManager.addSchedule(new ConsultationSchedule(101, cardiologist.id, cardiologist.name, visitDate, 10));
doctorManager.addSchedule(new SurgerySchedule(102, surgeon.id, surgeon.name, visitDate, "საოპერაციო #3", surgeon.surgeryLicense));
// 3. პაციენტების რეგისტრაცია (სტუდენტი 2: დიანა შავაძე)
const standardPatient = {
    id: 101,
    name: "მარიამ გელაშვილი",
    anamnesis: "არტერიული წნევის ცვალებადობა, თავბრუსხვევა",
    bloodGroup: "A+",
    confidentialDiagnosis: "ჰიპერტენზია II სტადია (საიდუმლო)",
    geneticCode: "GEN-9921-ALPHA",
};
const vipPatient = {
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
// 4. აფთიაქის მარაგების შევსება (სტუდენტი 3: ნოდო ნუგზარაშვილი)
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
// ============================================================================
// 5. საწყისი ბიზნეს-კავშირების სცენარი (3-ვე მოდულის თანამშრომლობა)
// ============================================================================
const surgeryBooking = doctorManager.bookAppointment(surgeon.id, visitDate, "10:00");
const surgeryConflictTest = doctorManager.bookAppointment(surgeon.id, visitDate, "11:00");
const inpatientRecord = new InpatientRecord(202, vipPatient.id, surgeon.id, 250, visitDate, 4, 300, 1400);
patientManager.addMedicalRecord(inpatientRecord);
const vipInvoice = patientManager.generateBillingInvoice(inpatientRecord.recordId);
const acuteRx = new AcutePrescription(402, vipPatient.id, surgeon.id, narcoticPainkiller.id, new Date(visitDate), 1, true);
pharmacyManager.issuePrescription(acuteRx);
const vipReceipt = pharmacyManager.dispensePrescription(acuteRx.prescriptionId, vipPatient.name, new Date("2026-12-30"));
const consultBooking = doctorManager.bookAppointment(cardiologist.id, visitDate, "11:30");
const outpatientRecord = new OutpatientRecord(201, standardPatient.id, cardiologist.id, 120, visitDate, 2, 180);
patientManager.addMedicalRecord(outpatientRecord);
const standardInvoice = patientManager.generateBillingInvoice(outpatientRecord.recordId);
const chronicRx = new ChronicPrescription(401, standardPatient.id, cardiologist.id, bloodPressureMed.id, new Date(visitDate), 2, 3, 6);
pharmacyManager.issuePrescription(chronicRx);
const standardReceipt = pharmacyManager.dispensePrescription(chronicRx.prescriptionId, standardPatient.name, new Date("2026-12-30"));
let nextRecordId = 203;
let nextPrescriptionId = 403;
function getAuditState() {
    const publicDoctors = doctorManager.getAllPublicDoctors();
    const allInvoices = patientManager.getAllInvoices();
    const allReceipts = pharmacyManager.getAllReceipts();
    const doctorSecretLeaked = publicDoctors.some((d) => "salary" in d || "internalRating" in d);
    const patientSecretLeaked = allInvoices.some((inv) => "confidentialDiagnosis" in inv.patient || "geneticCode" in inv.patient);
    const pharmacySecretLeaked = allReceipts.some((rec) => "manufacturerCost" in rec.medication || "licenseKey" in rec.medication);
    const pharmacyRevenue = allReceipts.reduce((sum, r) => sum + r.totalPrice, 0);
    const grandTotalRevenue = Math.round((patientManager.getTotalRevenue() + pharmacyRevenue) * 100) / 100;
    return {
        publicDoctors,
        allInvoices,
        allReceipts,
        doctorSecretLeaked,
        patientSecretLeaked,
        pharmacySecretLeaked,
        pharmacyRevenue: Math.round(pharmacyRevenue * 100) / 100,
        grandTotalRevenue,
    };
}
// კონსოლში შედეგების გამოტანა (Node.js ტესტირებისთვის)
const initial = getAuditState();
console.log("==============================================================");
console.log("  ციფრული კლინიკა (Digital Clinic) — გაერთიანებული სისტემა");
console.log("==============================================================");
console.log("\n[1] ექიმების საჯარო პროფილები (გიორგი ჭყონია):", initial.publicDoctors);
console.log("\n[2] განრიგების დაჯავშნა:");
console.log(" -", consultBooking.message);
console.log(" -", surgeryBooking.message);
console.log(" -", surgeryConflictTest.message);
console.log("\n[3] ბილინგის ინვოისები (დიანა შავაძე):", initial.allInvoices);
console.log("\n[4] აფთიაქის ჩეკები (ნოდო ნუგზარაშვილი):", initial.allReceipts);
console.log("\n[5] სულ კლინიკის ბრუნვა:", initial.grandTotalRevenue, "₾");
console.log("\n[6] Omit აუდიტი:", {
    doctorSecretLeaked: initial.doctorSecretLeaked,
    patientSecretLeaked: initial.patientSecretLeaked,
    pharmacySecretLeaked: initial.pharmacySecretLeaked,
});
// ============================================================================
// 6. ინტერაქტიული ვებ-ინტერფეისი (ბრაუზერში)
// ============================================================================
if (typeof document !== "undefined") {
    let bookingFeedback = {
        ok: surgeryBooking.success,
        text: `${surgeryBooking.message} • კონფლიქტის ტესტი: ${surgeryConflictTest.message}`,
    };
    let billingFeedback = null;
    let pharmacyFeedback = null;
    const renderDashboard = () => {
        const outputEl = document.getElementById("output");
        if (!outputEl)
            return;
        const state = getAuditState();
        const billingPatients = patientManager.getAllBillingPatients();
        const schedules = doctorManager.getAllSchedules();
        const medications = pharmacyManager.getAllCustomerMedications();
        outputEl.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi"><span class="label">ექიმები</span><span class="value">${state.publicDoctors.length}</span></div>
        <div class="kpi"><span class="label">პაციენტები</span><span class="value">${billingPatients.length}</span></div>
        <div class="kpi"><span class="label">ინვოისები</span><span class="value">${state.allInvoices.length}</span></div>
        <div class="kpi"><span class="label">აფთიაქის ჩეკები</span><span class="value">${state.allReceipts.length}</span></div>
        <div class="kpi accent"><span class="label">სრული ბრუნვა</span><span class="value">${state.grandTotalRevenue} ₾</span></div>
      </section>

      <!-- სექცია 1: ექიმები და განრიგი -->
      <section class="section">
        <div class="section-head">
          <h2>1. ექიმები და განრიგის დაჯავშნა (Doctors Module)</h2>
          <span class="owner-badge">სტუდენტი 1: გიორგი ჭყონია</span>
        </div>
        <div class="two-col">
          <div>
            <div class="cards">
              ${state.publicDoctors
            .map((doc) => {
            const docSchedules = schedules.filter((s) => s.getDoctorId() === doc.id);
            const slots = docSchedules.flatMap((s) => s.getBookedSlots());
            const scheduleLabel = docSchedules[0]?.getScheduleType() ?? "";
            return `
                    <div class="item-card">
                      <div class="item-top">
                        <span class="item-title">${doc.name}</span>
                        <span class="badge ${isSurgeonDoctor(doc) ? "surgeon" : ""}">
                          ${doc.specialty}${isSurgeonDoctor(doc) ? " • ქირურგი" : ""}
                        </span>
                      </div>
                      <div class="meta">განრიგი (${visitDate}): <strong>${scheduleLabel}</strong></div>
                      <div class="meta">დაჯავშნილი დროები: <strong>${slots.length ? slots.join(", ") : "თავისუფალია"}</strong></div>
                      <div class="shield">✓ Omit-ით დაცული: salary და internalRating ამოჭრილია</div>
                    </div>
                  `;
        })
            .join("")}
            </div>
          </div>

          <form id="booking-form" class="form-box">
            <h3>ახალი ვიზიტის / ოპერაციის ჯავშანი</h3>
            <div class="field">
              <label for="book-doctor">ექიმი</label>
              <select id="book-doctor">
                ${state.publicDoctors
            .map((d) => `<option value="${d.id}">${d.name} (${d.specialty})</option>`)
            .join("")}
              </select>
            </div>
            <div class="field">
              <label for="book-slot">დრო (კონსულტაცია :00/:30 • ოპერაცია მხოლოდ :00, მინ. 2-სთ შუალედი)</label>
              <input id="book-slot" type="text" value="13:00" placeholder="მაგ: 13:00 ან 14:30" />
            </div>
            <button type="submit" class="action">ჯავშნის დადასტურება</button>
            ${bookingFeedback
            ? `<div class="alert ${bookingFeedback.ok ? "ok" : "err"}">${bookingFeedback.text}</div>`
            : ""}
          </form>
        </div>
      </section>

      <!-- სექცია 2: პაციენტები და ბილინგი -->
      <section class="section">
        <div class="section-head">
          <h2>2. პაციენტები და ბილინგის ინვოისები (Patients Module)</h2>
          <span class="owner-badge">სტუდენტი 2: დიანა შავაძე</span>
        </div>
        <div class="two-col">
          <div>
            <div class="cards">
              ${billingPatients
            .map((p) => {
            const vip = isPremiumPatient(p);
            const vipInfo = vip
                ? `VIP კოდი: ${p.vipInsuranceCode} (-${p.insuranceDiscountPercent}%)`
                : "სტანდარტული პაციენტი";
            return `
                    <div class="item-card">
                      <div class="item-top">
                        <span class="item-title">${p.name}</span>
                        <span class="badge ${vip ? "vip" : ""}">${p.bloodGroup} • ${vip ? "VIP" : "სტანდარტული"}</span>
                      </div>
                      <div class="meta">ანამნეზი: ${p.anamnesis}</div>
                      <div class="meta">${vipInfo}</div>
                      <div class="shield">✓ Omit-ით დაცული: confidentialDiagnosis და geneticCode ამოჭრილია</div>
                    </div>
                  `;
        })
            .join("")}
            </div>
            <table>
              <thead>
                <tr>
                  <th>ინვოისი</th>
                  <th>პაციენტი</th>
                  <th>მკურნალობის ტიპი</th>
                  <th>ფასდაკლება</th>
                  <th>თანხა</th>
                </tr>
              </thead>
              <tbody>
                ${state.allInvoices
            .map((inv) => `
                  <tr>
                    <td>#${inv.invoiceId}</td>
                    <td>${inv.patient.name}</td>
                    <td>${inv.recordType}</td>
                    <td>${inv.discountAppliedPercent}%</td>
                    <td><strong>${inv.treatmentCost} ₾</strong></td>
                  </tr>
                `)
            .join("")}
              </tbody>
            </table>
          </div>

          <form id="billing-form" class="form-box">
            <h3>სამედიცინო ბარათი და ინვოისის გამოწერა</h3>
            <div class="field">
              <label for="bill-patient">პაციენტი</label>
              <select id="bill-patient">
                ${billingPatients
            .map((p) => `<option value="${p.id}">${p.name}</option>`)
            .join("")}
              </select>
            </div>
            <div class="field">
              <label for="bill-type">მკურნალობის ტიპი</label>
              <select id="bill-type">
                <option value="outpatient">ამბულატორიული ვიზიტი (OutpatientRecord)</option>
                <option value="inpatient">სტაციონარული მკურნალობა (InpatientRecord)</option>
              </select>
            </div>
            <div class="field">
              <label for="bill-days">დღეები / კონსულტაციები</label>
              <input id="bill-days" type="number" min="1" value="2" />
            </div>
            <button type="submit" class="action">ინვოისის გენერირება</button>
            ${billingFeedback
            ? `<div class="alert ${billingFeedback.ok ? "ok" : "err"}">${billingFeedback.text}</div>`
            : ""}
          </form>
        </div>
      </section>

      <!-- სექცია 3: აფთიაქი და რეცეპტები -->
      <section class="section">
        <div class="section-head">
          <h2>3. რეცეპტები და აფთიაქის მარაგი (Pharmacy Module)</h2>
          <span class="owner-badge">სტუდენტი 3: ნოდო ნუგზარაშვილი</span>
        </div>
        <div class="two-col">
          <div>
            <table>
              <thead>
                <tr>
                  <th>მედიკამენტი</th>
                  <th>კატეგორია</th>
                  <th>ფასი</th>
                  <th>მარაგი</th>
                  <th>დაცვა</th>
                </tr>
              </thead>
              <tbody>
                ${medications
            .map((m) => `
                  <tr>
                    <td><strong>${m.name}</strong> (${m.dosage})</td>
                    <td>${isNarcoticMedication(m)
            ? `<span class="badge narc">სპეც-კონტროლი (${m.specialPermitId})</span>`
            : m.category}</td>
                    <td>${m.retailPrice} ₾</td>
                    <td><span class="badge ok">${m.stock} ცალი</span></td>
                    <td style="font-size:0.78rem;color:#059669;">✓ cost/key ამოჭრილია</td>
                  </tr>
                `)
            .join("")}
              </tbody>
            </table>

            <table>
              <thead>
                <tr>
                  <th>ჩეკი</th>
                  <th>პაციენტი</th>
                  <th>მედიკამენტი</th>
                  <th>რეცეპტი / ვადა</th>
                  <th>სულ</th>
                </tr>
              </thead>
              <tbody>
                ${state.allReceipts
            .map((r) => `
                  <tr>
                    <td>#${r.receiptId}</td>
                    <td>${r.patientName}</td>
                    <td>${r.medication.name} × ${r.quantity}</td>
                    <td>${r.prescriptionType}<br/><small style="color:#64748b;">ვადა: ${r.expirationDate}</small></td>
                    <td><strong>${r.totalPrice} ₾</strong></td>
                  </tr>
                `)
            .join("")}
              </tbody>
            </table>
          </div>

          <form id="pharmacy-form" class="form-box">
            <h3>რეცეპტის გამოწერა და მედიკამენტის გაცემა</h3>
            <div class="field">
              <label for="rx-patient">პაციენტი</label>
              <select id="rx-patient">
                ${billingPatients
            .map((p) => `<option value="${p.id}">${p.name}</option>`)
            .join("")}
              </select>
            </div>
            <div class="field">
              <label for="rx-med">მედიკამენტი</label>
              <select id="rx-med">
                ${medications
            .map((m) => `<option value="${m.id}">${m.name} (${m.dosage}) — ${m.retailPrice} ₾</option>`)
            .join("")}
              </select>
            </div>
            <div class="field">
              <label for="rx-type">რეცეპტის ტიპი</label>
              <select id="rx-type">
                <option value="chronic">ქრონიკული (180 დღე)</option>
                <option value="acute">მწვავე (7 ან 14 დღე)</option>
              </select>
            </div>
            <div class="field">
              <label for="rx-qty">რაოდენობა</label>
              <input id="rx-qty" type="number" min="1" max="10" value="1" />
            </div>
            <button type="submit" class="action">რეცეპტის გაცემა და ჩეკის ბეჭდვა</button>
            ${pharmacyFeedback
            ? `<div class="alert ${pharmacyFeedback.ok ? "ok" : "err"}">${pharmacyFeedback.text}</div>`
            : ""}
          </form>
        </div>
      </section>

      <!-- სექცია 4: Omit და OOP აუდიტი -->
      <section class="section">
        <div class="section-head">
          <h2>4. უსაფრთხოების და Omit&lt;T, K&gt; აუდიტი</h2>
          <span class="owner-badge">Runtime Verification</span>
        </div>
        <div class="audit-grid">
          <div class="audit-item">
            ✓ ექიმის <code>salary</code> / <code>internalRating</code>:
            ${state.doctorSecretLeaked ? "გაჟონა!" : "დაცულია (false)"}
          </div>
          <div class="audit-item">
            ✓ პაციენტის <code>confidentialDiagnosis</code> / <code>geneticCode</code>:
            ${state.patientSecretLeaked ? "გაჟონა!" : "დაცულია (false)"}
          </div>
          <div class="audit-item">
            ✓ აფთიაქის <code>manufacturerCost</code> / <code>licenseKey</code>:
            ${state.pharmacySecretLeaked ? "გაჟონა!" : "დაცულია (false)"}
          </div>
        </div>
      </section>
    `;
        // Event Listeners
        const bookingForm = document.getElementById("booking-form");
        bookingForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const docId = Number(document.getElementById("book-doctor").value);
            const slot = document.getElementById("book-slot").value.trim();
            const res = doctorManager.bookAppointment(docId, visitDate, slot);
            bookingFeedback = { ok: res.success, text: res.message };
            renderDashboard();
        });
        const billingForm = document.getElementById("billing-form");
        billingForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const patId = Number(document.getElementById("bill-patient").value);
            const recType = document.getElementById("bill-type").value;
            const units = Math.max(1, Number(document.getElementById("bill-days").value));
            const record = recType === "inpatient"
                ? new InpatientRecord(nextRecordId++, patId, surgeon.id, 250, visitDate, units, 300, 900)
                : new OutpatientRecord(nextRecordId++, patId, cardiologist.id, 120, visitDate, units, 150);
            patientManager.addMedicalRecord(record);
            const inv = patientManager.generateBillingInvoice(record.recordId);
            billingFeedback = inv
                ? { ok: true, text: `ინვოისი #${inv.invoiceId} შეიქმნა (${inv.treatmentCost} ₾)` }
                : { ok: false, text: "ინვოისის შექმნა ვერ მოხერხდა" };
            renderDashboard();
        });
        const pharmacyForm = document.getElementById("pharmacy-form");
        pharmacyForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const patId = Number(document.getElementById("rx-patient").value);
            const medId = Number(document.getElementById("rx-med").value);
            const rxType = document.getElementById("rx-type").value;
            const qty = Math.max(1, Number(document.getElementById("rx-qty").value));
            const patient = patientManager.findBillingPatientById(patId);
            const med = pharmacyManager.findMedicationById(medId);
            if (!patient || !med)
                return;
            const isControlled = isNarcoticMedication(med);
            const rx = rxType === "chronic"
                ? new ChronicPrescription(nextPrescriptionId++, patId, cardiologist.id, medId, new Date(visitDate), qty, 3, 6)
                : new AcutePrescription(nextPrescriptionId++, patId, surgeon.id, medId, new Date(visitDate), qty, isControlled);
            pharmacyManager.issuePrescription(rx);
            const receipt = pharmacyManager.dispensePrescription(rx.prescriptionId, patient.name, new Date("2026-12-30"));
            pharmacyFeedback = receipt
                ? { ok: true, text: `ჩეკი #${receipt.receiptId} გაიცა (${receipt.totalPrice} ₾, ვადა: ${receipt.expirationDate})` }
                : { ok: false, text: "მარაგი არასაკმარისია ან რეცეპტი ვადაგასულია" };
            renderDashboard();
        });
    };
    renderDashboard();
}

})();
