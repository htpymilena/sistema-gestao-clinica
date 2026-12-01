/**
 * Utilitários de formatação e máscaras de campos para a clínica.
 */

export function cleanDigits(value?: string | null): string {
  if (!value) return '';
  return String(value).replace(/\D/g, '');
}

export function maskCPF(value: string = ''): string {
  const digits = cleanDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function maskCNS(value: string = ''): string {
  const digits = cleanDigits(value).slice(0, 15);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  if (digits.length <= 11) return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7, 11)} ${digits.slice(11)}`;
}

export function maskCBO(value: string = ''): string {
  return cleanDigits(value).slice(0, 6);
}

export function maskCEP(value: string = ''): string {
  const digits = cleanDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function maskPhone(value: string = ''): string {
  const digits = cleanDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatDateBR(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    // dateStr pode vir como "YYYY-MM-DD"
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

export function formatDateTimeBR(dateTimeStr?: string | null): string {
  if (!dateTimeStr) return 'Nenhuma agendada';
  try {
    const str = String(dateTimeStr).trim();

    // Se vier no formato sem fuso (ex: "2026-11-28T12:01:17"), preservamos o horário exato já gravado
    if (!str.includes('Z') && !/[+-]\d{2}:?\d{2}$/.test(str)) {
      if (str.includes('T') || str.includes(' ')) {
        const cleanIso = str.replace(' ', 'T');
        const [dPart, tPart] = cleanIso.split('T');
        const [ano, mes, dia] = dPart.split('-');
        const [hora, min] = (tPart || '00:00').split(':');
        if (ano && mes && dia && hora && min) {
          return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano} às ${hora.padStart(2, '0')}:${min.padStart(2, '0')}`;
        }
      }
    }

    // Caso possua indicador de fuso (Z ou offset), converte explicitamente para o fuso de Brasília
    const d = new Date(str);
    const datePart = d.toLocaleDateString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart} às ${timePart}`;
  } catch {
    return dateTimeStr;
  }
}

export function calculateAge(birthDateStr?: string | null): string {
  if (!birthDateStr) return '';
  try {
    const birth = new Date(birthDateStr);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      years--;
    }
    if (years <= 0) {
      const months = (today.getFullYear() - birth.getFullYear()) * 12 + today.getMonth() - birth.getMonth();
      return months <= 1 ? '1 mês' : `${months} meses`;
    }
    return years === 1 ? '1 ano' : `${years} anos`;
  } catch {
    return '';
  }
}
