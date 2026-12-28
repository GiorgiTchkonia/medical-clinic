// ============================================================================
// ციფრული კლინიკა (Digital Clinic) — გუნდური ინტეგრაცია (main.ts)
// გუნდის წევრები:
//   - სტუდენტი 1: გიორგი ჭყონია       (Doctors Module)
//   - სტუდენტი 2: დიანა შავაძე         (Patients Module)
//   - სტუდენტი 3: ნოდო ნუგზარაშვილი   (Pharmacy Module)
// ============================================================================

import {
  ConsultationSchedule,
  DoctorManager,
  IDoctor,
  ISurgeonDoctor,
  isSurgeonDoctor,
  SurgerySchedule,
} from "./doctors.js";
import {
  InpatientRecord,
  IPatient,
  IPremiumPatient,
  isPremiumPatient,
  OutpatientRecord,
  PatientManager,
} from "./patients.js";
import {
  AcutePrescription,
  ChronicPrescription,
  formatDateISO,
  IMedication,
  INarcoticMedication,
  isNarcoticMedication,
  PharmacyManager,
} from "./pharmacy.js";

// 1. სამივე მოდულის მენეჯერების ინიციალიზაცია
const doctorManager = new DoctorManager();
const patientManager = new PatientManager();
const pharmacyManager = new PharmacyManager();

// 2. ექიმებისა და განრიგების დამატება (სტუდენტი 1: გიორგი ჭყონია)
const cardiologist: IDoctor = {
  id: 1,
  name: "დრ. ნინო კაპანაძე",
  specialty: "კარდიოლოგია",
  salary: 4500,
  internalRating: 4.8,
};

const surgeon: ISurgeonDoctor = {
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
doctorManager.addSchedule(
  new ConsultationSchedule(101, cardiologist.id, cardiologist.name, visitDate, 10)
);
doctorManager.addSchedule(
  new SurgerySchedule(
    102,
    surgeon.id,
    surgeon.name,
    visitDate,
    "საოპერაციო #3",
    surgeon.surgeryLicense
  )
);

// 3. პაციენტების რეგისტრაცია (სტუდენტი 2: დიანა შავაძე)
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

// 4. აფთიაქის მარაგების შევსება (სტუდენტი 3: ნოდო ნუგზარაშვილი)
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

// ============================================================================
// 5. საწყისი ბიზნეს-კავშირების სცენარი (3-ვე მოდულის თანამშრომლობა)
// ============================================================================
const surgeryBooking = doctorManager.bookAppointment(surgeon.id, visitDate, "10:00");
const surgeryConflictTest = doctorManager.bookAppointment(surgeon.id, visitDate, "11:00");

const inpatientRecord = new InpatientRecord(
  202,
  vipPatient.id,
  surgeon.id,
  250,
  visitDate,
  4,
  300,
  1400
);
patientManager.addMedicalRecord(inpatientRecord);
const vipInvoice = patientManager.generateBillingInvoice(inpatientRecord.recordId);

const acuteRx = new AcutePrescription(
  402,
  vipPatient.id,
  surgeon.id,
  narcoticPainkiller.id,
  new Date(visitDate),
  1,
  true
);
pharmacyManager.issuePrescription(acuteRx);
const vipReceipt = pharmacyManager.dispensePrescription(
  acuteRx.prescriptionId,
  vipPatient.name,
  new Date("2026-12-30")
);

const consultBooking = doctorManager.bookAppointment(cardiologist.id, visitDate, "11:30");

const outpatientRecord = new OutpatientRecord(
  201,
  standardPatient.id,
  cardiologist.id,
  120,
  visitDate,
  2,
  180
);
patientManager.addMedicalRecord(outpatientRecord);
const standardInvoice = patientManager.generateBillingInvoice(outpatientRecord.recordId);

const chronicRx = new ChronicPrescription(
  401,
  standardPatient.id,
  cardiologist.id,
  bloodPressureMed.id,
  new Date(visitDate),
  2,
  3,
  6
);
pharmacyManager.issuePrescription(chronicRx);
const standardReceipt = pharmacyManager.dispensePrescription(
  chronicRx.prescriptionId,
  standardPatient.name,
  new Date("2026-12-30")
);

let nextRecordId = 203;
let nextPrescriptionId = 403;

function getAuditState() {
  const publicDoctors = doctorManager.getAllPublicDoctors();
  const allInvoices = patientManager.getAllInvoices();
  const allReceipts = pharmacyManager.getAllReceipts();

  const doctorSecretLeaked = publicDoctors.some(
    (d) => "salary" in d || "internalRating" in d
  );
  const patientSecretLeaked = allInvoices.some(
    (inv) => "confidentialDiagnosis" in inv.patient || "geneticCode" in inv.patient
  );
  const pharmacySecretLeaked = allReceipts.some(
    (rec) => "manufacturerCost" in rec.medication || "licenseKey" in rec.medication
  );

  const pharmacyRevenue = allReceipts.reduce((sum, r) => sum + r.totalPrice, 0);
  const grandTotalRevenue =
    Math.round((patientManager.getTotalRevenue() + pharmacyRevenue) * 100) / 100;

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
  let bookingFeedback: { ok: boolean; text: string } = {
    ok: surgeryBooking.success,
    text: `${surgeryBooking.message} • კონფლიქტის ტესტი: ${surgeryConflictTest.message}`,
  };
  let billingFeedback: { ok: boolean; text: string } | null = null;
  let pharmacyFeedback: { ok: boolean; text: string } | null = null;

  const renderDashboard = () => {
    const outputEl = document.getElementById("output");
    if (!outputEl) return;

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
                        <span class="badge ${isSurgeonDoctor(doc as IDoctor) ? "surgeon" : ""}">
                          ${doc.specialty}${isSurgeonDoctor(doc as IDoctor) ? " • ქირურგი" : ""}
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
            ${
              bookingFeedback
                ? `<div class="alert ${bookingFeedback.ok ? "ok" : "err"}">${bookingFeedback.text}</div>`
                : ""
            }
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
                  const vip = isPremiumPatient(p as IPatient);
                  const vipInfo = vip
                    ? `VIP კოდი: ${(p as IPremiumPatient).vipInsuranceCode} (-${(p as IPremiumPatient).insuranceDiscountPercent}%)`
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
            ${
              billingFeedback
                ? `<div class="alert ${billingFeedback.ok ? "ok" : "err"}">${billingFeedback.text}</div>`
                : ""
            }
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
                  .map(
                    (m) => `
                  <tr>
                    <td><strong>${m.name}</strong> (${m.dosage})</td>
                    <td>${
                      isNarcoticMedication(m as IMedication)
                        ? `<span class="badge narc">სპეც-კონტროლი (${(m as INarcoticMedication).specialPermitId})</span>`
                        : m.category
                    }</td>
                    <td>${m.retailPrice} ₾</td>
                    <td><span class="badge ok">${m.stock} ცალი</span></td>
                    <td style="font-size:0.78rem;color:#059669;">✓ cost/key ამოჭრილია</td>
                  </tr>
                `
                  )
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
                  .map(
                    (r) => `
                  <tr>
                    <td>#${r.receiptId}</td>
                    <td>${r.patientName}</td>
                    <td>${r.medication.name} × ${r.quantity}</td>
                    <td>${r.prescriptionType}<br/><small style="color:#64748b;">ვადა: ${r.expirationDate}</small></td>
                    <td><strong>${r.totalPrice} ₾</strong></td>
                  </tr>
                `
                  )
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
            ${
              pharmacyFeedback
                ? `<div class="alert ${pharmacyFeedback.ok ? "ok" : "err"}">${pharmacyFeedback.text}</div>`
                : ""
            }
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
      const docId = Number((document.getElementById("book-doctor") as HTMLSelectElement).value);
      const slot = (document.getElementById("book-slot") as HTMLInputElement).value.trim();
      const res = doctorManager.bookAppointment(docId, visitDate, slot);
      bookingFeedback = { ok: res.success, text: res.message };
      renderDashboard();
    });

    const billingForm = document.getElementById("billing-form");
    billingForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const patId = Number((document.getElementById("bill-patient") as HTMLSelectElement).value);
      const recType = (document.getElementById("bill-type") as HTMLSelectElement).value;
      const units = Math.max(1, Number((document.getElementById("bill-days") as HTMLInputElement).value));
      const record =
        recType === "inpatient"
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
      const patId = Number((document.getElementById("rx-patient") as HTMLSelectElement).value);
      const medId = Number((document.getElementById("rx-med") as HTMLSelectElement).value);
      const rxType = (document.getElementById("rx-type") as HTMLSelectElement).value;
      const qty = Math.max(1, Number((document.getElementById("rx-qty") as HTMLInputElement).value));
      const patient = patientManager.findBillingPatientById(patId);
      const med = pharmacyManager.findMedicationById(medId);
      if (!patient || !med) return;

      const isControlled = isNarcoticMedication(med as IMedication);
      const rx =
        rxType === "chronic"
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
