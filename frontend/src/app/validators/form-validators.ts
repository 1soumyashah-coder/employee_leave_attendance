import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function noWhitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (typeof val === 'string' && val.length > 0 && val.trim().length === 0) {
      return { whitespace: true };
    }
    return null;
  };
}

export function phoneNumberValidator(): ValidatorFn {
  const regex = /^[+]?[\d\s()-]{7,18}$/;
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val || typeof val !== 'string' || !val.trim()) {
      return null;
    }
    const digits = val.replace(/\D/g, '');
    if (!regex.test(val.trim()) || digits.length < 7 || digits.length > 15) {
      return { invalidPhone: true };
    }
    return null;
  };
}

export function dateRangeValidator(fromField: string, toField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const fromVal = group.get(fromField)?.value as string | null;
    const toVal = group.get(toField)?.value as string | null;
    if (!fromVal || !toVal) {
      return null;
    }
    if (toVal < fromVal) {
      return { dateRangeInvalid: true };
    }
    return null;
  };
}

export function timeRangeValidator(inField: string, outField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const inVal = group.get(inField)?.value as string | null;
    const outVal = group.get(outField)?.value as string | null;
    if (!inVal || !outVal) {
      return null;
    }
    if (outVal < inVal) {
      return { timeRangeInvalid: true };
    }
    return null;
  };
}
