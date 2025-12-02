/**
 * Validation utility functions for input sanitization and validation
 */

// Email validation
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim()) && email.length <= 254;
}

// Phone number validation (international format)
export function isValidPhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  
  const phoneRegex = /^\+?[1-9]\d{8,14}$/;
  return phoneRegex.test(phone.replace(/[\s()-]/g, ''));
}

// Name validation (alphanumeric with spaces, hyphens, apostrophes)
export function isValidName(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  
  const nameRegex = /^[a-zA-Z\s'-]{1,100}$/;
  return nameRegex.test(name.trim());
}

// Age validation
export function isValidAge(age: number | string): boolean {
  const ageNum = typeof age === 'string' ? parseInt(age, 10) : age;
  return !isNaN(ageNum) && ageNum >= 0 && ageNum <= 150;
}

// Subject initials validation
export function isValidSubjectInitials(initials: string): boolean {
  if (!initials || typeof initials !== 'string') return false;
  
  const initialsRegex = /^[A-Z0-9]{1,10}$/;
  return initialsRegex.test(initials.trim());
}

// Gender validation
export function isValidGender(gender: string): boolean {
  const validGenders = ['M', 'F', 'Male', 'Female', 'Other', 'Prefer not to say'];
  return validGenders.includes(gender);
}

// Blood pressure validation
export function isValidBloodPressure(bp: string): boolean {
  if (!bp || typeof bp !== 'string') return false;
  
  const bpRegex = /^(\d{2,3})\/(\d{2,3})$/;
  const match = bp.match(bpRegex);
  
  if (!match) return false;
  
  const systolic = parseInt(match[1], 10);
  const diastolic = parseInt(match[2], 10);
  
  return systolic >= 60 && systolic <= 250 && diastolic >= 40 && diastolic <= 150;
}

// URL validation
export function isValidURL(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  
  try {
    const urlObj = new URL(url);
    return ['http:', 'https:'].includes(urlObj.protocol);
  } catch {
    return false;
  }
}

// File extension validation (allow-list)
export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp',
  '.csv', '.xlsx', '.xls', '.txt', '.doc', '.docx',
  '.json', '.xml', '.zip', '.rar'
];

export function isValidFileExtension(filename: string): boolean {
  if (!filename || typeof filename !== 'string') return false;
  
  const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  return ALLOWED_FILE_EXTENSIONS.includes(ext);
}

// String length validation
export function isValidLength(str: string, min: number, max: number): boolean {
  if (!str || typeof str !== 'string') return false;
  
  const length = str.trim().length;
  return length >= min && length <= max;
}

// Numeric range validation
export function isInRange(value: number | string, min: number, max: number): boolean {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && num >= min && num <= max;
}

// Date validation
export function isValidDate(dateStr: string): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date.getTime());
}

// Patient data validation
export interface PatientData {
  subject_initials: string;
  name?: string;
  age?: number;
  gender?: string;
  phone_number?: string;
  email?: string;
  blood_pressure?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validatePatientData(data: PatientData): ValidationResult {
  const errors: Record<string, string> = {};
  
  // Required field
  if (!data.subject_initials || !isValidSubjectInitials(data.subject_initials)) {
    errors.subject_initials = 'Subject initials are required (1-10 alphanumeric characters)';
  }
  
  // Optional fields
  if (data.name && !isValidName(data.name)) {
    errors.name = 'Invalid name format';
  }
  
  if (data.age !== undefined && !isValidAge(data.age)) {
    errors.age = 'Age must be between 0 and 150';
  }
  
  if (data.gender && !isValidGender(data.gender)) {
    errors.gender = 'Invalid gender value';
  }
  
  if (data.phone_number && !isValidPhone(data.phone_number)) {
    errors.phone_number = 'Invalid phone number format';
  }
  
  if (data.email && !isValidEmail(data.email)) {
    errors.email = 'Invalid email format';
  }
  
  if (data.blood_pressure && !isValidBloodPressure(data.blood_pressure)) {
    errors.blood_pressure = 'Invalid blood pressure format (should be systolic/diastolic)';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

// Search query validation
export function validateSearchQuery(query: string): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (!query || typeof query !== 'string') {
    errors.query = 'Search term is required';
  } else if (query.trim().length < 2) {
    errors.query = 'Search term too short (minimum 2 characters)';
  } else if (query.length > 200) {
    errors.query = 'Search term too long (maximum 200 characters)';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
