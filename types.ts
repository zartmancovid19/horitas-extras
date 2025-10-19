export enum Role {
  EMPLOYEE = 'employee',
  ADMIN = 'admin',
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  picture?: string;
}

export enum LogStatus {
  PENDING = 'Pendiente',
  APPROVED = 'Aprobado',
  REJECTED = 'Rechazado',
}

export interface Geolocation {
  latitude: number;
  longitude: number;
}

export interface OvertimeLog {
  id: string;
  userId: string;
  userName:string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  notes: string;
  photoURL?: string;
  location?: Geolocation;
  status: LogStatus;
}

export interface CompensationLog {
  id: string;
  userId: string;
  userName: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  notes: string;
  status: LogStatus;
}

export enum ActivityType {
  OVERTIME = 'OVERTIME',
  COMPENSATION = 'COMPENSATION',
}

export type ActivityLog = 
  | (OvertimeLog & { type: ActivityType.OVERTIME })
  | (CompensationLog & { type: ActivityType.COMPENSATION });