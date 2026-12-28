// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 1: გიორგი ჭყონია (Doctors Module)
// ============================================================================
export function isSurgeonDoctor(doctor) {
    return "surgeryLicense" in doctor;
}
export function toPublicDoctorProfile(doctor) {
    if (isSurgeonDoctor(doctor)) {
        const { salary, internalRating, ...publicSurgeon } = doctor;
        return publicSurgeon;
    }
    const { salary, internalRating, ...publicDoctor } = doctor;
    return publicDoctor;
}
export class BaseSchedule {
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
export class ConsultationSchedule extends BaseSchedule {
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
export class SurgerySchedule extends BaseSchedule {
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
export class DoctorManager {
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
