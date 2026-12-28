// ============================================================================
// ციფრული კლინიკა — ინტეგრირებული მოდული
// სტუდენტი 1: გიორგი ჭყონია (Doctors Module)
// ============================================================================

export type DoctorSpecialty =
  | "კარდიოლოგია"
  | "ნევროლოგია"
  | "ქირურგია"
  | "თერაპია"
  | "პედიატრია";

export type ScheduleStatus =
  | "თავისუფალი"
  | "დაჯავშნილი"
  | "გაუქმებული"
  | "დასრულებული";

export type TimeSlot = string;

export interface IDoctor {
  id: number;
  name: string;
  specialty: DoctorSpecialty;
  salary: number;
  internalRating: number;
}

export interface ISurgeonDoctor extends IDoctor {
  surgeryLicense: string;
  operatingRoomAccess: boolean;
}

export type PublicDoctorProfile = Omit<IDoctor, "salary" | "internalRating">;
export type PublicSurgeonProfile = Omit<ISurgeonDoctor, "salary" | "internalRating">;

export interface ScheduleBookingResult {
  success: boolean;
  scheduleType?: string;
  message: string;
}

export function isSurgeonDoctor(
  doctor: IDoctor | ISurgeonDoctor
): doctor is ISurgeonDoctor {
  return "surgeryLicense" in doctor;
}

export function toPublicDoctorProfile(
  doctor: IDoctor | ISurgeonDoctor
): PublicDoctorProfile | PublicSurgeonProfile {
  if (isSurgeonDoctor(doctor)) {
    const { salary, internalRating, ...publicSurgeon } = doctor;
    return publicSurgeon;
  }
  const { salary, internalRating, ...publicDoctor } = doctor;
  return publicDoctor;
}

export abstract class BaseSchedule {
  public readonly scheduleId: number;
  protected doctorId: number;
  protected doctorName: string;
  protected date: string;
  protected bookedSlots: TimeSlot[] = [];
  protected status: ScheduleStatus = "თავისუფალი";

  constructor(scheduleId: number, doctorId: number, doctorName: string, date: string) {
    this.scheduleId = scheduleId;
    this.doctorId = doctorId;
    this.doctorName = doctorName;
    this.date = date;
  }

  protected isValidTimeFormat(timeSlot: TimeSlot): boolean {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeSlot);
    return match !== null;
  }

  protected toMinutes(timeSlot: TimeSlot): number {
    const [hours, minutes] = timeSlot.split(":").map(Number);
    return hours * 60 + minutes;
  }

  public getDoctorId(): number {
    return this.doctorId;
  }

  public getDoctorName(): string {
    return this.doctorName;
  }

  public getDate(): string {
    return this.date;
  }

  public getStatus(): ScheduleStatus {
    return this.status;
  }

  public getBookedSlots(): TimeSlot[] {
    return [...this.bookedSlots];
  }

  public bookSlot(timeSlot: TimeSlot): boolean {
    if (!this.validateTimeSlot(timeSlot)) {
      return false;
    }
    this.bookedSlots.push(timeSlot);
    this.status = "დაჯავშნილი";
    return true;
  }

  abstract validateTimeSlot(timeSlot: TimeSlot): boolean;
  abstract getScheduleType(): string;
}

export class ConsultationSchedule extends BaseSchedule {
  private maxDailyConsultations: number;

  constructor(
    scheduleId: number,
    doctorId: number,
    doctorName: string,
    date: string,
    maxDailyConsultations: number = 12
  ) {
    super(scheduleId, doctorId, doctorName, date);
    this.maxDailyConsultations = maxDailyConsultations;
  }

  override validateTimeSlot(timeSlot: TimeSlot): boolean {
    if (!this.isValidTimeFormat(timeSlot)) return false;
    if (this.bookedSlots.includes(timeSlot)) return false;
    if (this.bookedSlots.length >= this.maxDailyConsultations) return false;

    const totalMinutes = this.toMinutes(timeSlot);
    const startMinutes = 9 * 60;
    const endMinutes = 17 * 60 + 30;
    const minutePart = totalMinutes % 60;

    return (
      totalMinutes >= startMinutes &&
      totalMinutes <= endMinutes &&
      (minutePart === 0 || minutePart === 30)
    );
  }

  override getScheduleType(): string {
    return "კონსულტაციის განრიგი";
  }
}

export class SurgerySchedule extends BaseSchedule {
  private operatingRoom: string;
  private surgeryLicense: string;

  constructor(
    scheduleId: number,
    doctorId: number,
    doctorName: string,
    date: string,
    operatingRoom: string,
    surgeryLicense: string
  ) {
    super(scheduleId, doctorId, doctorName, date);
    this.operatingRoom = operatingRoom;
    this.surgeryLicense = surgeryLicense;
  }

  public getOperatingRoom(): string {
    return this.operatingRoom;
  }

  override validateTimeSlot(timeSlot: TimeSlot): boolean {
    if (!this.surgeryLicense || this.surgeryLicense.trim().length < 5) return false;
    if (!this.isValidTimeFormat(timeSlot)) return false;

    const totalMinutes = this.toMinutes(timeSlot);
    const startMinutes = 8 * 60;
    const endMinutes = 15 * 60;
    const minutePart = totalMinutes % 60;

    if (totalMinutes < startMinutes || totalMinutes > endMinutes || minutePart !== 0) {
      return false;
    }

    return this.bookedSlots.every(
      (booked) => Math.abs(this.toMinutes(booked) - totalMinutes) >= 120
    );
  }

  override getScheduleType(): string {
    return `საოპერაციო განრიგი (${this.operatingRoom})`;
  }
}

export class DoctorManager {
  private doctors: (IDoctor | ISurgeonDoctor)[] = [];
  private schedules: BaseSchedule[] = [];

  public addDoctor(doctor: IDoctor | ISurgeonDoctor): void {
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

  public getAllPublicDoctors(): (PublicDoctorProfile | PublicSurgeonProfile)[] {
    return this.doctors.map((doctor) => toPublicDoctorProfile(doctor));
  }

  public findPublicDoctorById(
    id: number
  ): PublicDoctorProfile | PublicSurgeonProfile | undefined {
    const found = this.doctors.find((d) => d.id === id);
    return found ? toPublicDoctorProfile(found) : undefined;
  }

  public findDoctorsBySpecialty(
    specialty: DoctorSpecialty
  ): (PublicDoctorProfile | PublicSurgeonProfile)[] {
    return this.doctors
      .filter((d) => d.specialty === specialty)
      .map((d) => toPublicDoctorProfile(d));
  }

  public updateDoctorSalary(id: number, newSalary: number): boolean {
    if (!Number.isFinite(newSalary) || newSalary <= 0) return false;
    const doctor = this.doctors.find((d) => d.id === id);
    if (!doctor) return false;
    doctor.salary = newSalary;
    return true;
  }

  public updateDoctorRating(id: number, newRating: number): boolean {
    if (!Number.isFinite(newRating) || newRating < 0 || newRating > 5) return false;
    const doctor = this.doctors.find((d) => d.id === id);
    if (!doctor) return false;
    doctor.internalRating = newRating;
    return true;
  }

  public removeDoctor(id: number): boolean {
    const initialLength = this.doctors.length;
    this.doctors = this.doctors.filter((d) => d.id !== id);
    this.schedules = this.schedules.filter((s) => s.getDoctorId() !== id);
    return this.doctors.length < initialLength;
  }

  public addSchedule(schedule: BaseSchedule): void {
    const exists = this.doctors.some((d) => d.id === schedule.getDoctorId());
    if (!exists) {
      throw new Error(`ექიმი ID=${schedule.getDoctorId()} ვერ მოიძებნა`);
    }
    if (this.schedules.some((s) => s.scheduleId === schedule.scheduleId)) {
      throw new Error(`განრიგი ID=${schedule.scheduleId} უკვე არსებობს`);
    }
    this.schedules.push(schedule);
  }

  public getAllSchedules(): BaseSchedule[] {
    return [...this.schedules];
  }

  public getSchedulesByDoctor(doctorId: number): BaseSchedule[] {
    return this.schedules.filter((s) => s.getDoctorId() === doctorId);
  }

  public bookAppointment(
    doctorId: number,
    date: string,
    timeSlot: TimeSlot
  ): ScheduleBookingResult {
    const schedule = this.schedules.find(
      (s) => s.getDoctorId() === doctorId && s.getDate() === date
    );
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
