"use strict";
// ============================================================================
// ციფრული კლინიკა (Digital Clinic)
// სტუდენტი 1: გიორგი ჭყონია
// მოდული: ექიმებისა და განრიგის მოდული (Doctors Module)
// ============================================================================
function isSurgeonDoctor(doctor) {
    return "surgeryLicense" in doctor;
}
// რეალური ველების ამოჭრა destructuring-ით, რათა runtime-ზეც არ გაჟონოს პირადი მონაცემები
function toPublicDoctorProfile(doctor) {
    if (isSurgeonDoctor(doctor)) {
        const { salary, internalRating, ...publicSurgeon } = doctor;
        return publicSurgeon;
    }
    const { salary, internalRating, ...publicDoctor } = doctor;
    return publicDoctor;
}
// --- 4. აბსტრაქტული კლასი (Abstraction + protected) ---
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
// --- 5. მემკვიდრეობითობა და პოლიმორფიზმი (extends, super, override) ---
class ConsultationSchedule extends BaseSchedule {
    constructor(scheduleId, doctorId, doctorName, date, maxDailyConsultations = 12) {
        super(scheduleId, doctorId, doctorName, date);
        this.maxDailyConsultations = maxDailyConsultations;
    }
    // კონსულტაციები: 09:00–17:30, ყოველი 30 წუთი (:00 ან :30)
    validateTimeSlot(timeSlot) {
        if (!this.isValidTimeFormat(timeSlot))
            return false;
        if (this.bookedSlots.includes(timeSlot))
            return false;
        if (this.bookedSlots.length >= this.maxDailyConsultations)
            return false;
        const totalMinutes = this.toMinutes(timeSlot);
        const startMinutes = 9 * 60; // 09:00
        const endMinutes = 17 * 60 + 30; // 17:30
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
    // ოპერაციები: 08:00–15:00, მხოლოდ მთელი საათი (:00), მოქმედი ლიცენზია და მინ. 2-საათიანი შუალედი
    validateTimeSlot(timeSlot) {
        if (!this.surgeryLicense || this.surgeryLicense.trim().length < 5)
            return false;
        if (!this.isValidTimeFormat(timeSlot))
            return false;
        const totalMinutes = this.toMinutes(timeSlot);
        const startMinutes = 8 * 60; // 08:00
        const endMinutes = 15 * 60; // 15:00
        const minutePart = totalMinutes % 60;
        if (totalMinutes < startMinutes || totalMinutes > endMinutes || minutePart !== 0) {
            return false;
        }
        // მინიმუმ 2 საათი (120 წუთი) შუალედი უკვე დაგეგმილ ოპერაციებთან
        return this.bookedSlots.every((booked) => Math.abs(this.toMinutes(booked) - totalMinutes) >= 120);
    }
    getScheduleType() {
        return `საოპერაციო განრიგი (${this.operatingRoom})`;
    }
}
// --- 6. ინკაფსულაცია (Manager კლასი + private მასივი) ---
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
// ============================================================================
// დემონსტრაცია (ინდივიდუალური გაშვებისთვის)
// ============================================================================
const doctorManager = new DoctorManager();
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
doctorManager.addSchedule(new ConsultationSchedule(101, cardiologist.id, cardiologist.name, "2026-12-29", 10));
doctorManager.addSchedule(new SurgerySchedule(102, surgeon.id, surgeon.name, "2026-12-29", "საოპერაციო #3", surgeon.surgeryLicense));
const publicProfiles = doctorManager.getAllPublicDoctors();
const booking1 = doctorManager.bookAppointment(1, "2026-12-29", "10:30");
const booking2 = doctorManager.bookAppointment(2, "2026-12-29", "09:00");
const booking3Invalid = doctorManager.bookAppointment(2, "2026-12-29", "10:00"); // 2-სთ შუალედის დარღვევა
const booking4Valid = doctorManager.bookAppointment(2, "2026-12-29", "11:00");
console.log("=== გიორგი ჭყონია — ექიმებისა და განრიგის მოდული ===");
console.log("საჯარო პროფილები (Omit-ით დაცული):", publicProfiles);
console.log("კარდიოლოგიის ფილტრი:", doctorManager.findDoctorsBySpecialty("კარდიოლოგია"));
console.log(booking1.message);
console.log(booking2.message);
console.log(booking3Invalid.message);
console.log(booking4Valid.message);
const salaryLeaked = publicProfiles.some((p) => "salary" in p || "internalRating" in p);
console.log("უსაფრთხოების შემოწმება — გაჟონა salary/internalRating?:", salaryLeaked);
// პოლიმორფული გადარბენა BaseSchedule[] მასივზე
const allSchedules = doctorManager.getAllSchedules();
console.log("განრიგების შეჯამება:");
allSchedules.forEach((s) => {
    console.log(`- ${s.getScheduleType()} | ${s.getDoctorName()} | დაჯავშნილი: [${s.getBookedSlots().join(", ")}]`);
});
if (typeof document !== "undefined") {
    let feedback = {
        ok: booking4Valid.success,
        text: `${booking4Valid.message} • კონფლიქტის ტესტი: ${booking3Invalid.message}`,
    };
    const renderDoctorsUI = () => {
        const outputEl = document.getElementById("output");
        if (!outputEl)
            return;
        const doctors = doctorManager.getAllPublicDoctors();
        const schedules = doctorManager.getAllSchedules();
        outputEl.innerHTML = `
      <section class="section">
        <h2>ექიმები და განრიგის მართვა (სტუდენტი 1: გიორგი ჭყონია)</h2>
        <div class="two-col">
          <div>
            ${doctors
            .map((doc) => {
            const docSch = schedules.filter((s) => s.getDoctorId() === doc.id);
            const slots = docSch.flatMap((s) => s.getBookedSlots());
            const schType = docSch[0]?.getScheduleType() ?? "";
            return `
                  <div class="card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <strong>${doc.name}</strong>
                      <span class="badge ${isSurgeonDoctor(doc) ? "surgeon" : ""}">
                        ${doc.specialty}${isSurgeonDoctor(doc) ? " • ქირურგი" : ""}
                      </span>
                    </div>
                    <div style="font-size:0.86rem;color:#475569;">განრიგი: <strong>${schType}</strong></div>
                    <div style="font-size:0.86rem;color:#475569;">დაჯავშნილი დროები: <strong>${slots.join(", ")}</strong></div>
                    <div class="shield">✓ Omit-ით დაცული: salary და internalRating ამოჭრილია (გაჟონვა: ${salaryLeaked})</div>
                  </div>
                `;
        })
            .join("")}
          </div>

          <form id="doc-book-form" class="form-box">
            <h3 style="margin:0 0 10px;font-size:0.98rem;color:#0b3954;">ახალი ჯავშნის დამატება</h3>
            <div class="field">
              <label for="doc-select">ექიმი</label>
              <select id="doc-select">
                ${doctors.map((d) => `<option value="${d.id}">${d.name} (${d.specialty})</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="slot-input">დრო (კონსულტაცია :00/:30 • ოპერაცია :00, მინ. 2-სთ შუალედი)</label>
              <input id="slot-input" type="text" value="13:00" />
            </div>
            <button type="submit" class="action">ჯავშნის დადასტურება</button>
            <div class="alert ${feedback.ok ? "ok" : "err"}">${feedback.text}</div>
          </form>
        </div>
      </section>
    `;
        document.getElementById("doc-book-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const docId = Number(document.getElementById("doc-select").value);
            const slot = document.getElementById("slot-input").value.trim();
            const res = doctorManager.bookAppointment(docId, "2026-12-29", slot);
            feedback = { ok: res.success, text: res.message };
            renderDoctorsUI();
        });
    };
    renderDoctorsUI();
}
