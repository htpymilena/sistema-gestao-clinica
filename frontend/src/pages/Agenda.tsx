import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../hooks/useAccessibility';
import { useIsCompactViewport } from '../hooks/useIsCompactViewport';
import { AppLayout } from '../components/layout/AppLayout';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import {
  fetchAgenda,
  fetchDoutoras,
  fetchPacientes,
  createSessao,
  updateSessaoStatus,
  rescheduleSessao,
  createBloqueio,
  deleteBloqueio,
} from '../api/agenda';
import type {
  Sessao,
  Bloqueio,
  Doutora,
  PacienteItem,
  StatusSessao,
} from '../api/agenda';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  AlertCircle,
  Lock,
  FileText,
  CheckCircle2,
  Trash2,
  GripVertical,
  CalendarDays,
  RotateCcw,
  User,
} from 'lucide-react';

type VisaoAgenda = 'dia' | 'semana';

export interface AgendaProps {
  initialPatientId?: string;
  onClearInitialPatient?: () => void;
  onNavigate?: (section: string) => void;
  onOpenProntuario?: (pacienteId: string, sessaoId?: string) => void;
}

// Auxiliares de data e formatação
const diasExtenso = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const diasAbreviadosSemana = ['DOM.', 'SEG.', 'TER.', 'QUA.', 'QUI.', 'SEX.', 'SÁB.'];

const mesesExtenso = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const formatLocalDateIso = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatLocalDateTimeIso = (d: Date): string => {
  const dateStr = formatLocalDateIso(d);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${dateStr}T${hours}:${minutes}:${seconds}`;
};

const parseIsoToDate = (isoString: string): Date => {
  if (!isoString) return new Date();
  if (
    isoString.includes('T') &&
    !isoString.endsWith('Z') &&
    !isoString.includes('+') &&
    !isoString.slice(10).includes('-')
  ) {
    const [datePart, timePart] = isoString.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes, seconds] = (timePart || '00:00:00').split(':').map(Number);
    return new Date(year, month - 1, day, hours || 0, minutes || 0, seconds || 0);
  }
  return new Date(isoString);
};

const formatDateBR = (d: Date): string => {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatDataPorExtenso = (d: Date): string => {
  const diaSemana = diasExtenso[d.getDay()];
  const diaMes = d.getDate();
  const mes = mesesExtenso[d.getMonth()];
  const ano = d.getFullYear();
  return `${diaSemana}, ${diaMes} de ${mes} de ${ano}`;
};

const formatTimeHHMM = (isoString: string): string => {
  try {
    if (!isoString) return '00:00';
    if (
      isoString.includes('T') &&
      !isoString.endsWith('Z') &&
      !isoString.includes('+') &&
      !isoString.slice(10).includes('-')
    ) {
      const timePart = isoString.split('T')[1];
      if (timePart && timePart.length >= 5) {
        return timePart.substring(0, 5);
      }
    }
    const d = new Date(isoString);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '00:00';
  }
};

const isSameCalendarDay = (d1: Date, d2: Date): boolean => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

// Segunda a Domingo (7 dias)
const getSevenWeekDays = (ref: Date): Date[] => {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const day = d.getDay();
  // Domingo (0) volta 6 dias para segunda; Segunda (1) volta 0, etc.
  const diffSegunda = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffSegunda);

  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    days.push(cur);
  }
  return days;
};

// Mapeamento estrito de estilos de cartão por status com cores marcantes e contrastantes
const STATUS_CARD_STYLES: Record<
  StatusSessao,
  {
    a11yClass: string;
    bg: string;
    border: string;
    borderLeft: string;
    text: string;
    badgeBg: string;
  }
> = {
  Agendada: {
    a11yClass: 'a11y-status-agendada',
    bg: 'bg-[#D4E6FC]',
    border: 'border-[#60A5FA]',
    borderLeft: 'border-l-[#1E40AF]',
    text: 'text-[#1E3A8A]',
    badgeBg: 'bg-[#CBE2FE] text-[#1E40AF] border-[#93C5FD]',
  },
  Realizada: {
    a11yClass: 'a11y-status-realizada',
    bg: 'bg-[#C6F6D5]',
    border: 'border-[#38A169]',
    borderLeft: 'border-l-[#14532D]',
    text: 'text-[#064E3B]',
    badgeBg: 'bg-[#BAEED6] text-[#14532D] border-[#86EFAC]',
  },
  Falta: {
    a11yClass: 'a11y-status-falta',
    bg: 'bg-[#FEF08A]',
    border: 'border-[#EAB308]',
    borderLeft: 'border-l-[#B45309]',
    text: 'text-[#78350F]',
    badgeBg: 'bg-[#FDE68A] text-[#78350F] border-[#FCD34D]',
  },
  Cancelada: {
    a11yClass: 'a11y-status-cancelada',
    bg: 'bg-[#FECDD3]',
    border: 'border-[#F87171]',
    borderLeft: 'border-l-[#B91C1C]',
    text: 'text-[#7F1D1D]',
    badgeBg: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#FCA5A5]',
  },
};

export const Agenda: React.FC<AgendaProps> = ({
  initialPatientId,
  onClearInitialPatient,
  onNavigate,
  onOpenProntuario,
}) => {
  const { user } = useAuth();
  const { preferences } = useAccessibility();
  const isCompactViewport = useIsCompactViewport(1023);
  const isDoutora = user?.role === 'Doutora';
  const isStackedScale = preferences.fontScale >= 150 || isCompactViewport;
  const isSingleColForm = preferences.fontScale >= 200 || isCompactViewport;

  // Navegação de visualização e data
  const [visao, setVisao] = useState<VisaoAgenda>('dia');
  const [dataReferencia, setDataReferencia] = useState<Date>(new Date());
  const hiddenDateInputRef = useRef<HTMLInputElement>(null);

  // Dados da API
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [bloqueios, setBloqueios] = useState<Bloqueio[]>([]);
  const [doutoras, setDoutoras] = useState<Doutora[]>([]);
  const [pacientes, setPacientes] = useState<PacienteItem[]>([]);
  const [doutoraFiltro, setDoutoraFiltro] = useState<string>('');

  // Estados de feedback e loading
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successTimerRef = useRef<number | null>(null);

  const showSuccess = useCallback((msg: string) => {
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current);
    }
    setSuccessMessage(msg);
    successTimerRef.current = window.setTimeout(() => {
      setSuccessMessage(null);
      successTimerRef.current = null;
    }, 8000);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  // Modais
  const [isModalSessaoOpen, setIsModalSessaoOpen] = useState<boolean>(false);
  const [isModalBloqueioOpen, setIsModalBloqueioOpen] = useState<boolean>(false);
  const [isModalRemarcarOpen, setIsModalRemarcarOpen] = useState<boolean>(false);
  const [sessaoParaRemarcar, setSessaoParaRemarcar] = useState<Sessao | null>(null);

  // Formulário Nova Sessão
  const [formSessaoPacienteId, setFormSessaoPacienteId] = useState('');
  const [formSessaoDoutoraId, setFormSessaoDoutoraId] = useState('');
  const [formSessaoData, setFormSessaoData] = useState(() => formatLocalDateIso(new Date()));
  const [formSessaoHoraInicio, setFormSessaoHoraInicio] = useState('08:00');
  const [formSessaoHoraFim, setFormSessaoHoraFim] = useState('09:00');
  const [formSessaoTipo, setFormSessaoTipo] = useState<'Interventiva' | 'Avaliativa'>('Interventiva');

  // Formulário Novo Bloqueio
  const [formBloqueioDoutoraId, setFormBloqueioDoutoraId] = useState('');
  const [formBloqueioData, setFormBloqueioData] = useState(() => formatLocalDateIso(new Date()));
  const [formBloqueioHoraInicio, setFormBloqueioHoraInicio] = useState('12:00');
  const [formBloqueioHoraFim, setFormBloqueioHoraFim] = useState('13:00');
  const [formBloqueioMotivo, setFormBloqueioMotivo] = useState('Almoço / Intervalo');

  // Formulário Remarcar Sessão
  const [formRemarcarData, setFormRemarcarData] = useState('');
  const [formRemarcarHoraInicio, setFormRemarcarHoraInicio] = useState('');
  const [formRemarcarHoraFim, setFormRemarcarHoraFim] = useState('');

  // Drag & drop estado
  const [draggedSessaoId, setDraggedSessaoId] = useState<string | null>(null);
  const [dragOverDateStr, setDragOverDateStr] = useState<string | null>(null);

  // Carrega lista auxiliar de doutoras e pacientes ativos
  useEffect(() => {
    async function loadAuxData() {
      try {
        const [docs, pacs] = await Promise.all([
          fetchDoutoras(),
          fetchPacientes('', 'ativos'),
        ]);
        setDoutoras(docs);
        setPacientes(pacs.filter((p) => p.status));

        if (docs.length > 0) {
          if (isDoutora && user?.id) {
            setDoutoraFiltro(user.id);
            setFormSessaoDoutoraId(user.id);
            setFormBloqueioDoutoraId(user.id);
          } else {
            setFormSessaoDoutoraId(docs[0].id);
            setFormBloqueioDoutoraId(docs[0].id);
          }
        }
      } catch (err) {
        console.error('Erro ao carregar dados auxiliares:', err);
      }
    }
    loadAuxData();
  }, [isDoutora, user?.id]);

  // Se receber um paciente inicial para agendamento direto vindo de outra tela
  useEffect(() => {
    if (initialPatientId) {
      setFormSessaoPacienteId(initialPatientId);
      setFormSessaoData(formatLocalDateIso(dataReferencia));
      setIsModalSessaoOpen(true);
      if (onClearInitialPatient) {
        onClearInitialPatient();
      }
    }
  }, [initialPatientId, dataReferencia, onClearInitialPatient]);

  // Calcula intervalo de busca no backend
  const { periodoInicio, periodoFim, diasSemana } = useMemo(() => {
    const ref = new Date(dataReferencia);

    if (visao === 'dia') {
      const inicio = new Date(ref);
      inicio.setHours(0, 0, 0, 0);
      const fim = new Date(ref);
      fim.setHours(23, 59, 59, 999);
      return { periodoInicio: inicio, periodoFim: fim, diasSemana: [inicio] };
    }

    // Visão Semana: 7 colunas (Segunda a Domingo)
    const dias = getSevenWeekDays(ref);
    const inicio = new Date(dias[0]);
    inicio.setHours(0, 0, 0, 0);
    const fim = new Date(dias[6]);
    fim.setHours(23, 59, 59, 999);

    return { periodoInicio: inicio, periodoFim: fim, diasSemana: dias };
  }, [dataReferencia, visao]);

  // Carrega agendamentos e bloqueios do período
  const loadAgenda = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchAgenda(
        formatLocalDateTimeIso(periodoInicio),
        formatLocalDateTimeIso(periodoFim),
        doutoraFiltro || undefined
      );
      setSessoes(res.sessoes);
      setBloqueios(res.bloqueios);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erro ao carregar dados da agenda.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [periodoInicio, periodoFim, doutoraFiltro]);

  useEffect(() => {
    loadAgenda();
  }, [loadAgenda]);

  // Navegações
  const handleNavAnterior = () => {
    const novaData = new Date(dataReferencia);
    if (visao === 'dia') {
      novaData.setDate(novaData.getDate() - 1);
    } else {
      novaData.setDate(novaData.getDate() - 7);
    }
    setDataReferencia(novaData);
  };

  const handleNavProximo = () => {
    const novaData = new Date(dataReferencia);
    if (visao === 'dia') {
      novaData.setDate(novaData.getDate() + 1);
    } else {
      novaData.setDate(novaData.getDate() + 7);
    }
    setDataReferencia(novaData);
  };

  const handleNavHoje = () => {
    setDataReferencia(new Date());
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    const [year, month, day] = val.split('-').map(Number);
    if (year && month && day) {
      const nova = new Date(year, month - 1, day);
      setDataReferencia(nova);
    }
  };

  // Alterar status de uma sessão
  const handleStatusChange = async (sessaoId: string, novoStatus: StatusSessao) => {
    try {
      setErrorMessage(null);
      await updateSessaoStatus(sessaoId, novoStatus);
      await loadAgenda();
      showSuccess(`Status da sessão atualizado para "${novoStatus}".`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível alterar o status da sessão.');
      }
    }
  };

  // Abrir modal de agendamento (com suporte a dia específico)
  const handleOpenAgendarModal = (dataPreenchida?: Date) => {
    const targetDate = dataPreenchida || dataReferencia;
    setFormSessaoData(formatLocalDateIso(targetDate));
    setFormSessaoHoraInicio('08:00');
    setFormSessaoHoraFim('09:00');
    setFormSessaoTipo('Interventiva');
    setIsModalSessaoOpen(true);
  };

  // Criar nova sessão
  const handleSubmitNovaSessao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSessaoPacienteId || !formSessaoDoutoraId || !formSessaoData) {
      setErrorMessage('Preencha todos os campos obrigatórios para o agendamento.');
      return;
    }

    if (formSessaoHoraFim <= formSessaoHoraInicio) {
      setErrorMessage('O horário de término deve ser posterior ao horário de início.');
      return;
    }

    const dataHoraInicioStr = `${formSessaoData}T${formSessaoHoraInicio}:00`;
    const dataHoraFimStr = `${formSessaoData}T${formSessaoHoraFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await createSessao({
        paciente_id: formSessaoPacienteId,
        usuario_id: formSessaoDoutoraId,
        data_hora_inicio: dataHoraInicioStr,
        data_hora_fim: dataHoraFimStr,
        tipo_sessao: formSessaoTipo,
      });
      setIsModalSessaoOpen(false);
      setFormSessaoPacienteId('');
      await loadAgenda();
      showSuccess('Sessão agendada com sucesso!');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erro ao agendar sessão. Verifique possíveis conflitos de horário.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Criar bloqueio de agenda
  const handleSubmitNovoBloqueio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBloqueioDoutoraId || !formBloqueioData) {
      setErrorMessage('Preencha a profissional e a data para o bloqueio.');
      return;
    }

    if (formBloqueioHoraFim <= formBloqueioHoraInicio) {
      setErrorMessage('O horário de término do bloqueio deve ser posterior ao de início.');
      return;
    }

    const dataHoraInicioStr = `${formBloqueioData}T${formBloqueioHoraInicio}:00`;
    const dataHoraFimStr = `${formBloqueioData}T${formBloqueioHoraFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await createBloqueio({
        usuario_id: formBloqueioDoutoraId,
        data_hora_inicio: dataHoraInicioStr,
        data_hora_fim: dataHoraFimStr,
        motivo: formBloqueioMotivo.trim() || 'Horário Bloqueado',
      });
      setIsModalBloqueioOpen(false);
      await loadAgenda();
      showSuccess('Intervalo de agenda bloqueado com sucesso!');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erro ao registrar bloqueio de horário.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Excluir bloqueio
  const handleDeleteBloqueio = async (bloqueioId: string) => {
    if (!window.confirm('Deseja realmente liberar este horário bloqueado?')) {
      return;
    }
    try {
      setErrorMessage(null);
      await deleteBloqueio(bloqueioId);
      await loadAgenda();
      showSuccess('Horário liberado na agenda.');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erro ao cancelar bloqueio de horário.');
      }
    }
  };

  // Abrir modal de remarcar por clique
  const handleOpenRemarcar = (sessao: Sessao) => {
    if (sessao.status === 'Realizada') {
      setErrorMessage('Sessões já realizadas não podem ser remarcadas.');
      return;
    }
    setSessaoParaRemarcar(sessao);
    const dInicio = parseIsoToDate(sessao.data_hora_inicio);
    setFormRemarcarData(formatLocalDateIso(dInicio));
    setFormRemarcarHoraInicio(formatTimeHHMM(sessao.data_hora_inicio));
    setFormRemarcarHoraFim(formatTimeHHMM(sessao.data_hora_fim));
    setIsModalRemarcarOpen(true);
  };

  // Confirmar remarcação modal
  const handleSubmitRemarcar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessaoParaRemarcar) return;

    if (formRemarcarHoraFim <= formRemarcarHoraInicio) {
      setErrorMessage('O horário de término deve ser posterior ao horário de início.');
      return;
    }

    const novaDataInicioStr = `${formRemarcarData}T${formRemarcarHoraInicio}:00`;
    const novaDataFimStr = `${formRemarcarData}T${formRemarcarHoraFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await rescheduleSessao(sessaoParaRemarcar.id, {
        data_hora_inicio: novaDataInicioStr,
        data_hora_fim: novaDataFimStr,
        status: 'Agendada',
      });
      setIsModalRemarcarOpen(false);
      setSessaoParaRemarcar(null);
      await loadAgenda();
      showSuccess('Sessão remarcada com sucesso!');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erro ao remarcar sessão.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Drag and Drop: soltar em uma coluna semanal
  const handleDragStart = (e: React.DragEvent, sessao: Sessao) => {
    if (sessao.status === 'Realizada') {
      e.preventDefault();
      return;
    }
    setDraggedSessaoId(sessao.id);
    e.dataTransfer.setData('text/plain', sessao.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverColumn = (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDateStr !== dateStr) {
      setDragOverDateStr(dateStr);
    }
  };

  const handleDragLeaveColumn = () => {
    setDragOverDateStr(null);
  };

  const handleDropOnColumn = async (e: React.DragEvent, targetDate: Date) => {
    e.preventDefault();
    setDragOverDateStr(null);
    const sessaoId = e.dataTransfer.getData('text/plain') || draggedSessaoId;
    if (!sessaoId) return;

    const sessao = sessoes.find((s) => s.id === sessaoId);
    if (!sessao) return;

    if (sessao.status === 'Realizada') {
      setErrorMessage('Sessões já realizadas não podem ser remarcadas.');
      setDraggedSessaoId(null);
      return;
    }

    // Preserva horas e minutos originais
    const horaInicio = formatTimeHHMM(sessao.data_hora_inicio);
    const horaFim = formatTimeHHMM(sessao.data_hora_fim);
    const targetDateStr = formatLocalDateIso(targetDate);
    const novoInicioStr = `${targetDateStr}T${horaInicio}:00`;
    const novoFimStr = `${targetDateStr}T${horaFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await rescheduleSessao(sessao.id, {
        data_hora_inicio: novoInicioStr,
        data_hora_fim: novoFimStr,
        status: 'Agendada',
      });
      await loadAgenda();
      showSuccess(
        `Sessão de ${sessao.paciente_nome || 'paciente'} remarcada para ${formatDateBR(targetDate)}.`
      );
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível remarcar a sessão para este horário.');
      }
    } finally {
      setDraggedSessaoId(null);
      setIsSubmitting(false);
    }
  };

  // Dados filtrados do Dia selecionado
  const sessoesDoDia = useMemo(() => {
    return sessoes
      .filter((s) => isSameCalendarDay(parseIsoToDate(s.data_hora_inicio), dataReferencia))
      .sort((a, b) => parseIsoToDate(a.data_hora_inicio).getTime() - parseIsoToDate(b.data_hora_inicio).getTime());
  }, [sessoes, dataReferencia]);

  const bloqueiosDoDia = useMemo(() => {
    return bloqueios
      .filter((b) => isSameCalendarDay(parseIsoToDate(b.data_hora_inicio), dataReferencia))
      .sort((a, b) => parseIsoToDate(a.data_hora_inicio).getTime() - parseIsoToDate(b.data_hora_inicio).getTime());
  }, [bloqueios, dataReferencia]);

  // Pacientes únicos do dia selecionado
  const pacientesDoDia = useMemo(() => {
    return sessoesDoDia;
  }, [sessoesDoDia]);

  // Alertas operacionais da data selecionada
  const alertasDoDia = useMemo(() => {
    const alertas: { tipo: 'info' | 'warning' | 'alert'; mensagem: string }[] = [];
    const faltas = sessoesDoDia.filter((s) => s.status === 'Falta');
    const canceladas = sessoesDoDia.filter((s) => s.status === 'Cancelada');

    if (faltas.length > 0) {
      alertas.push({
        tipo: 'warning',
        mensagem: `${faltas.length} falta(s) registrada(s) nesta data.`,
      });
    }

    if (canceladas.length > 0) {
      alertas.push({
        tipo: 'info',
        mensagem: `${canceladas.length} horário(s) liberado(s) por cancelamento.`,
      });
    }

    return alertas;
  }, [sessoesDoDia]);

  return (
    <AppLayout
      breadcrumbs={['Início', 'Agenda Clínica']}
      title="Agenda Clínica"
      activeSection="agenda"
      onNavigate={onNavigate}
    >
      <div className="pt-1 pb-8 space-y-6 max-w-full">
        {/* Notificações de Feedback */}
        {errorMessage && (
          <div
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            className="a11y-alert-error bg-[#EBDCDC] border border-[#CDA5A5] text-[#7A2E2E] px-5 py-3.5 rounded-[12px] flex items-center justify-between gap-3 text-[14px] shadow-xs"
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Fechar mensagem de erro"
              className="text-[#7A2E2E] hover:opacity-75 font-bold text-[16px] ml-2 px-1.5 py-0.5 rounded shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="a11y-alert-success bg-[#D5EBE3] border border-[#9CCBB9] text-[#1F5E4B] px-5 py-3.5 rounded-[12px] flex items-center justify-between gap-3 text-[14px] shadow-xs"
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              aria-label="Fechar mensagem de confirmação"
              className="text-[#1F5E4B] hover:opacity-75 font-bold text-[16px] ml-2 px-1.5 py-0.5 rounded shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 4. Barra Superior de Ferramentas (Toolbar) */}
        <div className="bg-[#DDE8F6] border border-[#C5D3E6] rounded-[14px] min-h-[88px] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          {/* Lado Esquerdo: [ Dia | Semana ]  [ ‹ ] [ Hoje ] [ › ]  [ DD/MM/AAAA + calendário ] */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Seletor Agrupado: Dia | Semana */}
            <div
              role="group"
              aria-label="Modo de visualização da agenda"
              className="inline-flex rounded-[8px] border border-[#A9BDD8] p-1 bg-[#F7F9FC]"
            >
              <button
                type="button"
                aria-pressed={visao === 'dia'}
                onClick={() => setVisao('dia')}
                className={`px-4 py-2 text-[14px] rounded-[6px] transition-colors cursor-pointer ${
                  visao === 'dia'
                    ? 'bg-[#2B5FAE] text-[#F7F9FC] font-semibold shadow-xs'
                    : 'bg-[#F7F9FC] text-[#1F4687] font-medium hover:bg-[#EEF3FA]'
                }`}
              >
                Dia
              </button>
              <button
                type="button"
                aria-pressed={visao === 'semana'}
                onClick={() => setVisao('semana')}
                className={`px-4 py-2 text-[14px] rounded-[6px] transition-colors cursor-pointer ${
                  visao === 'semana'
                    ? 'bg-[#2B5FAE] text-[#F7F9FC] font-semibold shadow-xs'
                    : 'bg-[#F7F9FC] text-[#1F4687] font-medium hover:bg-[#EEF3FA]'
                }`}
              >
                Semana
              </button>
            </div>

            {/* Setas e Botão Hoje */}
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={handleNavAnterior}
                title="Período anterior"
                aria-label="Período anterior"
                className="w-10 h-10 flex items-center justify-center rounded-[8px] border border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] hover:bg-[#EEF3FA] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleNavHoje}
                className="min-h-[40px] py-1.5 px-4 text-[14px] font-medium rounded-[8px] border border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] hover:bg-[#EEF3FA] transition-colors cursor-pointer"
              >
                Hoje
              </button>

              <button
                type="button"
                onClick={handleNavProximo}
                title="Próximo período"
                aria-label="Próximo período"
                className="w-10 h-10 flex items-center justify-center rounded-[8px] border border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] hover:bg-[#EEF3FA] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Campo de Data acessível por teclado com botão de calendário e input nativo */}
            <div className="relative inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const input = hiddenDateInputRef.current;
                  if (input && typeof input.showPicker === 'function') {
                    try {
                      input.showPicker();
                    } catch {
                      input.focus();
                    }
                  } else {
                    input?.focus();
                  }
                }}
                aria-label={`Data selecionada: ${formatDateBR(dataReferencia)}. Pressione para escolher outra data`}
                className="min-h-[40px] py-1.5 pl-3.5 pr-9 text-[14px] font-medium rounded-[8px] border border-[#A9BDD8] bg-[#F1F5FB] text-[#1B2A41] cursor-pointer hover:border-[#2B5FAE] flex items-center relative"
              >
                <span>{formatDateBR(dataReferencia)}</span>
                <CalendarIcon
                  aria-hidden="true"
                  className="w-4 h-4 text-[#465A78] absolute right-3 pointer-events-none"
                />
              </button>
              <input
                type="date"
                ref={hiddenDateInputRef}
                aria-label="Digitar ou alterar data de referência da agenda"
                value={formatLocalDateIso(dataReferencia)}
                onChange={handleDateChange}
                className="sr-only"
              />
            </div>

            {/* Filtro por Profissional (se não for médica logada exclusiva) */}
            {doutoras.length > 1 && !isDoutora && (
              <select
                aria-label="Filtrar agenda por profissional"
                value={doutoraFiltro}
                onChange={(e) => setDoutoraFiltro(e.target.value)}
                className="min-h-[40px] py-1.5 px-3 text-[13px] rounded-[8px] border border-[#A9BDD8] bg-[#F1F5FB] text-[#1B2A41]"
              >
                <option value="">Todas as Profissionais</option>
                {doutoras.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.nome}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Lado Direito: [ Bloquear Horário ] [ + Agendar Sessão ] */}
          <div className="flex items-center flex-wrap gap-3 self-end md:self-auto">
            <button
              type="button"
              onClick={() => {
                setFormBloqueioData(formatLocalDateIso(dataReferencia));
                setIsModalBloqueioOpen(true);
              }}
              className="min-h-[40px] py-2 px-4 rounded-[8px] border border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] text-[14px] font-medium hover:bg-[#EEF3FA] transition-colors flex items-center space-x-2 shadow-xs cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
              <span>Bloquear Horário</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenAgendarModal()}
              className="min-h-[40px] py-2 px-4 sm:px-5 rounded-[8px] bg-[#2B5FAE] text-[#F7F9FC] text-[14px] font-semibold hover:bg-[#1F4687] transition-colors flex items-center space-x-2 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Agendar Sessão</span>
            </button>
          </div>
        </div>

        {/* 5. VISUALIZAÇÃO SEMANAL — Grade Única Conectada */}
        {visao === 'semana' && (
          <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[20px] overflow-hidden min-h-[620px] flex flex-col shadow-xs">
            {/* 5.2. Faixa Informativa DENTRO do Container */}
            <div className="bg-[#F7F9FC] border-b border-[#C5D3E6] min-h-[42px] px-6 py-2.5 flex items-center space-x-2 text-[14px] text-[#465A78]">
              <GripVertical className="w-4 h-4 text-[#465A78] shrink-0" aria-hidden="true" />
              <span>
                Arraste sessões <strong className="font-semibold text-[#1B2A41]">agendadas</strong>,{' '}
                <strong className="font-semibold text-[#1B2A41]">canceladas</strong> ou com{' '}
                <strong className="font-semibold text-[#1B2A41]">falta</strong> para outro dia da semana ou utilize o botão{' '}
                <strong className="font-semibold text-[#1B2A41]">Remarcar</strong> em cada cartão para alterar data e horário por teclado.
              </span>
            </div>

            {/* 5.1. Container Grid de 7 Colunas Conectadas com Linha Divisória de 1px */}
            <div
              className="overflow-x-auto flex-1 flex flex-col"
              tabIndex={0}
              role="region"
              aria-label="Grade semanal de sessões"
            >
              <div className="a11y-week-grid grid grid-cols-7 min-w-[860px] flex-1 divide-x divide-[#C5D3E6]">
                {diasSemana.map((dia) => {
                  const diaIso = formatLocalDateIso(dia);
                  const isHoje = isSameCalendarDay(dia, new Date());
                  const isDragTarget = dragOverDateStr === diaIso;

                  const sessoesDoDiaSemana = sessoes
                    .filter((s) => isSameCalendarDay(parseIsoToDate(s.data_hora_inicio), dia))
                    .sort((a, b) => parseIsoToDate(a.data_hora_inicio).getTime() - parseIsoToDate(b.data_hora_inicio).getTime());

                  const bloqueiosDoDiaSemana = bloqueios
                    .filter((b) => isSameCalendarDay(parseIsoToDate(b.data_hora_inicio), dia))
                    .sort((a, b) => parseIsoToDate(a.data_hora_inicio).getTime() - parseIsoToDate(b.data_hora_inicio).getTime());

                  return (
                    <div
                      key={diaIso}
                      onDragOver={(e) => handleDragOverColumn(e, diaIso)}
                      onDragLeave={handleDragLeaveColumn}
                      onDrop={(e) => handleDropOnColumn(e, dia)}
                      className={`flex flex-col flex-1 transition-colors ${
                        isDragTarget ? 'bg-[#D6E4F7]/40' : 'bg-[#F7F9FC]'
                      }`}
                    >
                      {/* 5.3. Cabeçalho do Dia — Centralizado Vertical e Horizontalmente */}
                      <div
                        className={`min-h-[114px] py-3 px-2 flex flex-col items-center justify-center space-y-1 border-b border-[#C5D3E6] transition-colors ${
                          isHoje ? 'bg-[#D6E4F7]' : 'bg-[#DDE8F6]'
                        }`}
                      >
                        <span className="text-[14px] font-medium text-[#1F4687]">
                          {diasAbreviadosSemana[dia.getDay()]}
                        </span>
                        <span className="text-[22px] font-bold text-[#1B2A41] leading-none">
                          {dia.getDate()}
                        </span>
                        {isHoje && (
                          <span className="text-[13px] font-semibold text-[#1F4687] leading-tight">
                            Hoje
                          </span>
                        )}
                      </div>

                      {/* 5.4. Botão + Agendar Abaixo do Cabeçalho */}
                      <div className="p-2 pb-1">
                        <button
                          type="button"
                          onClick={() => handleOpenAgendarModal(dia)}
                          aria-label={`Agendar sessão para ${formatDataPorExtenso(dia)}`}
                          className="w-full min-h-[28px] py-1 rounded-[8px] border border-dashed border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] text-[12px] font-medium hover:bg-[#EEF3FA] flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Agendar</span>
                        </button>
                      </div>

                      {/* 5.5. Corpo da Coluna com Cartões de Atendimento */}
                      <div className="p-2 pt-1 space-y-2 flex-1 flex flex-col">
                        {sessoesDoDiaSemana.length === 0 && bloqueiosDoDiaSemana.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center py-10 text-[12px] text-[#465A78] font-normal">
                            Livre
                          </div>
                        ) : (
                          <>
                            {/* Sessões da Coluna */}
                            {sessoesDoDiaSemana.map((s) => {
                              const isCancelada = s.status === 'Cancelada';
                              const isRealizada = s.status === 'Realizada';
                              const statusStyle = STATUS_CARD_STYLES[s.status];
                              const tipoLabel = s.tipo_sessao === 'Avaliativa' ? 'Avaliativa' : 'Interventiva';

                              return (
                                <div
                                  key={s.id}
                                  draggable={!isRealizada}
                                  onDragStart={(e) => handleDragStart(e, s)}
                                  className={`${statusStyle.a11yClass} rounded-[8px] p-2 sm:p-2.5 text-[12px] flex flex-col justify-between space-y-1.5 border-[1.5px] border-l-[5px] min-h-[80px] h-auto transition-all shadow-2xs ${
                                    statusStyle.bg
                                  } ${statusStyle.border} ${statusStyle.borderLeft} ${
                                    isRealizada ? 'cursor-default' : 'cursor-grab hover:shadow-xs'
                                  }`}
                                >
                                  {/* Linha 1: Grip + Horário à esquerda | Tipo à direita */}
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <div className="flex items-center space-x-1">
                                      {!isRealizada && (
                                        <GripVertical className="w-3 h-3 text-[#465A78] shrink-0" aria-hidden="true" />
                                      )}
                                      <span className="text-[12.5px] font-bold text-[#1B2A41] leading-none">
                                        {formatTimeHHMM(s.data_hora_inicio)}
                                      </span>
                                    </div>

                                    <span className="text-[10.5px] font-medium px-1.5 py-0.5 rounded-[3px] bg-[#EEF3FA] text-[#465A78] border border-[#D3DEEE] leading-tight">
                                      {tipoLabel}
                                    </span>
                                  </div>

                                  {/* Identificação acessível de status com ícone e texto (alinhada à visão diária) */}
                                  <div className="flex flex-wrap items-center gap-1">
                                    <Badge
                                      variant={
                                        s.status.toLowerCase() as
                                          | 'agendada'
                                          | 'realizada'
                                          | 'falta'
                                          | 'cancelada'
                                      }
                                    >
                                      {s.status}
                                    </Badge>
                                  </div>

                                  {/* Linha 2: Nome Completo do Paciente (sem truncamento e sem riscado que prejudique a leitura) */}
                                  <p
                                    className={`text-[13px] font-semibold text-[#1B2A41] leading-tight break-words my-0.5 ${
                                      isCancelada ? 'text-[#7F1D1D]' : ''
                                    }`}
                                  >
                                    {s.paciente_nome || 'Paciente'}
                                  </p>

                                  {/* Linha 3: Divisória Horizontal + Seletor de Status, Remarcar e Prontuário */}
                                  <div className="border-t border-[#C5D3E6]/70 pt-1.5 flex items-center justify-between gap-1 flex-wrap">
                                    <select
                                      aria-label={`Status da sessão de ${s.paciente_nome || 'paciente'} às ${formatTimeHHMM(s.data_hora_inicio)}`}
                                      value={s.status}
                                      onChange={(e) =>
                                        handleStatusChange(s.id, e.target.value as StatusSessao)
                                      }
                                      className={`${statusStyle.a11yClass} text-[11px] font-bold rounded px-1 py-0.5 border border-current bg-white/90 cursor-pointer min-h-[24px] ${statusStyle.text}`}
                                    >
                                      <option value="Agendada" className="text-[#1E3A8A] font-semibold bg-white">Agendada</option>
                                      <option value="Realizada" className="text-[#064E3B] font-semibold bg-white">Realizada</option>
                                      <option value="Falta" className="text-[#78350F] font-semibold bg-white">Falta</option>
                                      <option value="Cancelada" className="text-[#7F1D1D] font-semibold bg-white">Cancelada</option>
                                    </select>

                                    <div className="flex items-center gap-1">
                                      {!isRealizada && (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenRemarcar(s)}
                                          title="Remarcar sessão"
                                          aria-label={`Remarcar sessão de ${s.paciente_nome || 'paciente'} às ${formatTimeHHMM(s.data_hora_inicio)}`}
                                          className="p-1 rounded text-[#1F4687] bg-white/70 hover:bg-[#EEF3FA] border border-[#A9BDD8] transition-colors cursor-pointer"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                      )}

                                      {/* Ícone de Acesso ao Prontuário: EXCLUSIVO Doutora */}
                                      {isDoutora && onOpenProntuario && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenProntuario(s.paciente_id, s.id)}
                                          title="Abrir Prontuário do Paciente"
                                          aria-label={`Abrir prontuário de ${s.paciente_nome || 'paciente'}`}
                                          className="p-1 rounded text-[#1F4687] bg-white/70 hover:bg-[#EEF3FA] border border-[#A9BDD8] transition-colors cursor-pointer"
                                        >
                                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Bloqueios da Coluna */}
                            {bloqueiosDoDiaSemana.map((b) => (
                              <div
                                key={b.id}
                                className="a11y-status-bloqueio rounded-[8px] p-2 text-[11px] flex flex-col space-y-1 border-[1.5px] border-l-[5px] border-[#FDBA74] border-l-[#EA580C] bg-[#FFF4E6] shadow-2xs"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <div className="flex items-center space-x-1 text-[#9A3412] font-semibold text-[11.5px] a11y-bloqueio-text">
                                    <Lock className="w-3 h-3 text-[#DC2626] shrink-0 a11y-bloqueio-text" aria-hidden="true" />
                                    <Clock className="w-3 h-3 text-[#EA580C] shrink-0 a11y-bloqueio-text" aria-hidden="true" />
                                    <span>
                                      {formatTimeHHMM(b.data_hora_inicio)} –{' '}
                                      {formatTimeHHMM(b.data_hora_fim)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBloqueio(b.id)}
                                    title="Remover bloqueio"
                                    aria-label={`Remover bloqueio de ${formatTimeHHMM(b.data_hora_inicio)} às ${formatTimeHHMM(b.data_hora_fim)}`}
                                    className="a11y-bloqueio-btn text-[#DC2626] hover:text-[#991B1B] font-bold text-[12px] leading-none px-1 py-0.5 rounded cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="a11y-bloqueio-pill px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FFEDD5] text-[#C2410C] border border-[#FDBA74] leading-tight">
                                    Bloqueado
                                  </span>
                                </div>
                                <p className="a11y-bloqueio-text text-[11px] font-medium text-[#7C2D12] break-words leading-tight">
                                  {b.motivo || 'Horário Bloqueado'}
                                </p>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 9. VISUALIZAÇÃO DIÁRIA — Proporção 2:1 (Agenda do Dia e Pacientes do Dia) Compacta */}
        {visao === 'dia' && (
          <div className={`grid grid-cols-1 ${isStackedScale ? '' : 'lg:grid-cols-12'} gap-5`}>
            {/* 10. Painel Agenda do Dia (aprox. 66% da largura) */}
            <div className={`${isStackedScale ? '' : 'lg:col-span-8'} bg-[#F7F9FC] border border-[#C5D3E6] rounded-[16px] overflow-hidden flex flex-col shadow-xs`}>
              {/* 10.1. Cabeçalho do Painel Agenda do Dia — Compacto */}
              <div className="min-h-[58px] bg-[#DDE8F6] px-5 py-2.5 border-b border-[#C5D3E6] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-col justify-center">
                  <h2 className="text-[17px] font-semibold text-[#1B2A41] leading-tight">
                    Agenda do Dia — {formatDataPorExtenso(dataReferencia)}
                  </h2>
                  <p className="text-[12px] text-[#465A78]">
                    Clique em remarcar para alterar o dia ou horário da sessão.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAgendarModal(dataReferencia)}
                  className="h-8 px-3.5 rounded-[6px] bg-[#2B5FAE] text-[#F7F9FC] text-[13px] font-semibold hover:bg-[#1F4687] transition-colors flex items-center space-x-1.5 shrink-0 self-start sm:self-auto shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nova Consulta</span>
                </button>
              </div>

              {/* 10.2. Área dos Cartões Diários — Compacta */}
              <div className="p-4 space-y-3 flex-1">
                {isLoading ? (
                  <div role="status" aria-live="polite" className="py-10 flex flex-col items-center justify-center text-[#465A78]">
                    <div className="w-7 h-7 border-2 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mb-2" aria-hidden="true"></div>
                    <p className="text-[13px]">Carregando atendimentos do dia…</p>
                  </div>
                ) : sessoesDoDia.length === 0 && bloqueiosDoDia.length === 0 ? (
                  /* Estado Vazio */
                  <div className="py-12 text-center flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#D6E4F7] text-[#1F4687] flex items-center justify-center mb-3">
                      <CalendarDays className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#1B2A41] mb-1">
                      Nenhum atendimento agendado para esta data
                    </h3>
                    <p className="text-[13px] text-[#465A78] max-w-md mb-4">
                      A agenda desta data está livre. Você pode agendar uma nova consulta avaliativa ou interventiva.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenAgendarModal(dataReferencia)}
                      className="min-h-[32px] py-1.5 px-4 rounded-[6px] bg-[#2B5FAE] text-[#F7F9FC] text-[13px] font-semibold hover:bg-[#1F4687] transition-colors flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Agendar</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* 11. Cartões de Atendimento Diário — Compactos */}
                    {sessoesDoDia.map((sessao) => {
                      const isCancelada = sessao.status === 'Cancelada';
                      const isRealizada = sessao.status === 'Realizada';
                      const statusStyle = STATUS_CARD_STYLES[sessao.status];

                      return (
                        <div
                          key={sessao.id}
                          className={`${statusStyle.a11yClass} rounded-[10px] p-3.5 sm:p-4 border-[1.5px] border-l-[5px] min-h-[96px] h-auto flex flex-col sm:flex-row justify-between gap-3 transition-all shadow-xs ${
                            statusStyle.bg
                          } ${statusStyle.border} ${statusStyle.borderLeft}`}
                        >
                          {/* Área Esquerda: Horário/Status, Tipo, Nome do Paciente */}
                          <div className="flex-1 flex flex-col justify-between">
                            {/* Linha 1: Grip + Horário + Etiqueta de Status + Tipo */}
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                              {!isRealizada && (
                                <GripVertical className="w-4 h-4 text-[#465A78] shrink-0" aria-hidden="true" />
                              )}
                              <span className="text-[14px] font-semibold text-[#1B2A41]">
                                {formatTimeHHMM(sessao.data_hora_inicio)} –{' '}
                                {formatTimeHHMM(sessao.data_hora_fim)}
                              </span>
                              <Badge
                                variant={
                                  sessao.status.toLowerCase() as
                                    | 'agendada'
                                    | 'realizada'
                                    | 'falta'
                                    | 'cancelada'
                                }
                              >
                                {sessao.status}
                              </Badge>
                              <span className="inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-medium bg-[#EEF3FA] text-[#465A78] border border-[#C5D3E6]">
                                {sessao.tipo_sessao || 'Interventiva'}
                              </span>
                            </div>

                            {/* Linha 2: Nome Completo do Paciente */}
                            <div className="mt-1.5">
                              <p
                                className={`text-[16px] font-semibold text-[#1B2A41] leading-snug break-words ${
                                  isCancelada ? 'text-[#7F1D1D]' : ''
                                }`}
                              >
                                {sessao.paciente_nome || 'Paciente sem nome'}
                              </p>
                              {sessao.doutora_nome && (
                                <p className="text-[12px] text-[#465A78] mt-0.5">
                                  Responsável: {sessao.doutora_nome}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Área Direita: Status dropdown e Botão Remarcar / Prontuário */}
                          <div className="flex flex-col items-start sm:items-end justify-between space-y-2 sm:space-y-0 shrink-0">
                            {/* Linha 1: Rótulo "Status:" + Select do Status */}
                            <div className="flex items-center space-x-1.5">
                              <label htmlFor={`agenda-dia-status-${sessao.id}`} className="text-[12px] font-semibold text-[#1B2A41]">Status:</label>
                              <select
                                id={`agenda-dia-status-${sessao.id}`}
                                value={sessao.status}
                                onChange={(e) =>
                                  handleStatusChange(sessao.id, e.target.value as StatusSessao)
                                }
                                className={`${statusStyle.a11yClass} min-h-[32px] py-1 px-2 text-[12px] font-bold rounded-[6px] border-[1.5px] ${statusStyle.border} ${statusStyle.text} bg-white shadow-2xs cursor-pointer`}
                              >
                                <option value="Agendada" className="text-[#1E3A8A] font-semibold bg-white">Agendada</option>
                                <option value="Realizada" className="text-[#064E3B] font-semibold bg-white">Realizada</option>
                                <option value="Falta" className="text-[#78350F] font-semibold bg-white">Falta</option>
                                <option value="Cancelada" className="text-[#7F1D1D] font-semibold bg-white">Cancelada</option>
                              </select>
                            </div>

                            {/* Linha 2: Botão Remarcar e Botão Prontuário */}
                            <div className="flex items-center flex-wrap gap-1.5 pt-1">
                              {!isRealizada && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRemarcar(sessao)}
                                  aria-label={`Remarcar sessão de ${sessao.paciente_nome || 'paciente'} às ${formatTimeHHMM(sessao.data_hora_inicio)}`}
                                  className="min-h-[32px] py-1 px-2.5 rounded-[6px] border border-[#A9BDD8] bg-[#F7F9FC] text-[#1F4687] text-[12px] font-medium hover:bg-[#EEF3FA] transition-colors flex items-center space-x-1 shadow-2xs cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>Remarcar</span>
                                </button>
                              )}

                              {/* Botão Prontuário: EXCLUSIVO Doutora */}
                              {isDoutora && onOpenProntuario && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenProntuario(sessao.paciente_id, sessao.id)
                                  }
                                  aria-label={`Abrir prontuário de ${sessao.paciente_nome || 'paciente'}`}
                                  className="min-h-[32px] py-1 px-3 rounded-[6px] bg-[#D6E4F7] text-[#1F4687] border border-[#A9BDD8] text-[12px] font-semibold hover:bg-[#C5D3E6] transition-colors flex items-center space-x-1 shadow-xs cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5 text-[#1F4687] shrink-0" aria-hidden="true" />
                                  <span>Prontuário</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Cartões de Horários Bloqueados no Dia em tom laranja suave — Compacto */}
                    {bloqueiosDoDia.map((bloqueio) => (
                      <div
                        key={bloqueio.id}
                        className="a11y-status-bloqueio rounded-[10px] p-3.5 border-[1.5px] border-l-[5px] border-[#FDBA74] border-l-[#EA580C] bg-[#FFF4E6] min-h-[72px] flex flex-wrap items-center justify-between gap-2 shadow-xs"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="a11y-bloqueio-icon w-8 h-8 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0 border border-[#FCA5A5]" aria-hidden="true">
                            <Lock className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2 flex-wrap">
                              <span className="a11y-bloqueio-text text-[14px] font-semibold text-[#9A3412]">
                                {formatTimeHHMM(bloqueio.data_hora_inicio)} –{' '}
                                {formatTimeHHMM(bloqueio.data_hora_fim)}
                              </span>
                              <span className="a11y-bloqueio-pill px-2 py-0.5 rounded text-[11px] font-bold bg-[#FFEDD5] text-[#C2410C] border border-[#FDBA74]">
                                Bloqueado
                              </span>
                            </div>
                            <p className="a11y-bloqueio-text text-[13px] font-medium text-[#7C2D12] mt-0.5">
                              {bloqueio.motivo || 'Horário Bloqueado'}
                            </p>
                            {bloqueio.doutora_nome && (
                              <p className="a11y-bloqueio-subtext text-[11px] text-[#9A3412]/80">
                                Profissional: {bloqueio.doutora_nome}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteBloqueio(bloqueio.id)}
                          aria-label={`Desbloquear horário das ${formatTimeHHMM(bloqueio.data_hora_inicio)} às ${formatTimeHHMM(bloqueio.data_hora_fim)}`}
                          className="a11y-bloqueio-btn min-h-[32px] py-1 px-3 rounded-[6px] border border-[#FCA5A5] bg-white text-[#DC2626] text-[12px] font-medium hover:bg-[#FEE2E2] transition-colors flex items-center space-x-1 shadow-2xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Desbloquear</span>
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* 12. Painel Pacientes do Dia (aprox. 34% da largura) — Aba Ultra Compacta */}
            <div className={`${isStackedScale ? '' : 'lg:col-span-4'} flex flex-col space-y-3`}>
              <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[12px] overflow-hidden flex flex-col shadow-xs">
                {/* 12.1. Cabeçalho do Painel Pacientes do Dia — Aba Slim Compacta */}
                <div className="min-h-[36px] bg-[#DDE8F6] px-3 py-1.5 border-b border-[#C5D3E6] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-5 h-5 rounded-full bg-[#D6E4F7] text-[#1F4687] flex items-center justify-center shrink-0 border border-[#A9BDD8]" aria-hidden="true">
                      <User className="w-3 h-3" />
                    </div>
                    <h2 className="text-[13px] font-semibold text-[#1B2A41]">
                      Pacientes do Dia
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5FB] text-[#1F4687] border border-[#A9BDD8]">
                    {pacientesDoDia.length} consulta{pacientesDoDia.length === 1 ? '' : 's'}
                  </span>
                </div>

                {/* 12.2. Cartões dos Pacientes — Compactos */}
                <div className="p-2.5 space-y-2 flex-1">
                  {pacientesDoDia.length === 0 ? (
                    <p className="text-[12px] text-[#465A78] py-4 text-center">
                      Nenhum paciente com atendimento para hoje.
                    </p>
                  ) : (
                    pacientesDoDia.map((s) => {
                      const isCancelada = s.status === 'Cancelada';
                      const pacienteStatusStyle = STATUS_CARD_STYLES[s.status];

                      return (
                        <div
                          key={s.id}
                          className={`${pacienteStatusStyle.a11yClass} bg-[#F7F9FC] border-[1.5px] border-l-[5px] ${pacienteStatusStyle.border} ${pacienteStatusStyle.borderLeft} rounded-[8px] p-2.5 min-h-[82px] flex flex-col justify-between space-y-1.5 shadow-xs`}
                        >
                          {/* Linha 1: Nome Completo à esquerda | Etiqueta de status à direita */}
                          <div className="flex flex-wrap items-start justify-between gap-1.5">
                            <p
                              className={`text-[15px] font-semibold text-[#1B2A41] leading-snug break-words ${
                                isCancelada ? 'text-[#7F1D1D]' : ''
                              }`}
                            >
                              {s.paciente_nome || 'Paciente'}
                            </p>

                            <Badge
                              variant={
                                s.status.toLowerCase() as
                                  | 'agendada'
                                  | 'realizada'
                                  | 'falta'
                                  | 'cancelada'
                              }
                            >
                              {s.status}
                            </Badge>
                          </div>

                          {/* Linha 2: Relógio, Horário e Tipo */}
                          <div className="flex items-center space-x-1.5 text-[12px] text-[#465A78]">
                            <Clock className="w-3.5 h-3.5 text-[#465A78] shrink-0" aria-hidden="true" />
                            <span>
                              {formatTimeHHMM(s.data_hora_inicio)} –{' '}
                              {formatTimeHHMM(s.data_hora_fim)}
                            </span>
                            <span aria-hidden="true">•</span>
                            <span className="font-medium text-[#1B2A41]">
                              {s.tipo_sessao || 'Interventiva'}
                            </span>
                          </div>

                          {/* Linha 3: Divisória Horizontal + Ações */}
                          <div className="border-t border-[#D3DEEE] pt-2 flex flex-wrap items-center justify-between gap-1.5">
                            {/* Linha 4: Rótulo "Status:" + Select sincronizado */}
                            <div className="flex items-center space-x-1">
                              <label htmlFor={`pac-dia-status-${s.id}`} className="text-[12px] text-[#465A78] font-medium">Status:</label>
                              <select
                                id={`pac-dia-status-${s.id}`}
                                value={s.status}
                                onChange={(e) =>
                                  handleStatusChange(s.id, e.target.value as StatusSessao)
                                }
                                className={`${pacienteStatusStyle.a11yClass} min-h-[28px] py-0.5 px-1.5 text-[12px] font-bold rounded-[5px] border-[1.5px] ${pacienteStatusStyle.border} ${pacienteStatusStyle.text} bg-white cursor-pointer`}
                              >
                                <option value="Agendada" className="text-[#1E3A8A] font-semibold bg-white">Agendada</option>
                                <option value="Realizada" className="text-[#064E3B] font-semibold bg-white">Realizada</option>
                                <option value="Falta" className="text-[#78350F] font-semibold bg-white">Falta</option>
                                <option value="Cancelada" className="text-[#7F1D1D] font-semibold bg-white">Cancelada</option>
                              </select>
                            </div>

                            {/* Botão Prontuário: EXCLUSIVO Doutora */}
                            {isDoutora && onOpenProntuario && (
                              <button
                                type="button"
                                onClick={() => onOpenProntuario(s.paciente_id, s.id)}
                                aria-label={`Abrir prontuário de ${s.paciente_nome || 'paciente'}`}
                                className="min-h-[28px] py-1 px-2.5 rounded-[5px] bg-[#D6E4F7] text-[#1F4687] border border-[#A9BDD8] text-[12px] font-semibold hover:bg-[#C5D3E6] flex items-center space-x-1 shadow-2xs transition-colors cursor-pointer"
                              >
                                <FileText className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>Prontuário</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 13. Painel de Alertas (Exibido somente quando houver alertas ativos) */}
              {alertasDoDia.length > 0 && (
                <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[18px] p-5 space-y-3 shadow-xs">
                  <h3 className="text-[16px] font-semibold text-[#1B2A41] flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-[#1F4687]" aria-hidden="true" />
                    <span>Alertas da Agenda</span>
                  </h3>
                  <div className="space-y-2">
                    {alertasDoDia.map((alerta, idx) => (
                      <div
                        key={idx}
                        role="status"
                        className={`p-3 rounded-[8px] border text-[13px] flex items-start space-x-2 ${
                          alerta.tipo === 'warning'
                            ? 'a11y-alert-warning bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B]'
                            : 'a11y-alert-info bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687]'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{alerta.mensagem}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAIS DA AGENDA */}

        {/* Modal 1: Agendar Sessão / Nova Consulta */}
        <Modal
          isOpen={isModalSessaoOpen}
          onClose={() => setIsModalSessaoOpen(false)}
          title="Agendar Sessão Clínica"
        >
          <form onSubmit={handleSubmitNovaSessao} className="space-y-4">
            <p className="text-[12px] text-[#465A78]">
              Campos marcados com <span className="font-bold text-[#7A2E2E]">*</span> são obrigatórios.
            </p>

            {/* Paciente */}
            <Select
              label="Paciente"
              value={formSessaoPacienteId}
              onChange={(e) => setFormSessaoPacienteId(e.target.value)}
              required
            >
              <option value="">Selecione um paciente ativo…</option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome_completo}
                </option>
              ))}
            </Select>

            {/* Profissional Responsável */}
            <Select
              label="Profissional Responsável (Doutora)"
              value={formSessaoDoutoraId}
              onChange={(e) => setFormSessaoDoutoraId(e.target.value)}
              required
              disabled={isDoutora}
            >
              <option value="">Selecione a profissional…</option>
              {doutoras.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </Select>

            {/* Tipo de Sessão: Avaliativa ou Interventiva */}
            <div>
              <span id="agendar-tipo-label" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                Tipo de Sessão <span className="text-[#7A2E2E]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
              </span>
              <div role="group" aria-labelledby="agendar-tipo-label" className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                <button
                  type="button"
                  aria-pressed={formSessaoTipo === 'Interventiva'}
                  onClick={() => setFormSessaoTipo('Interventiva')}
                  className={`min-h-[40px] py-1.5 rounded-[8px] border text-[14px] font-medium transition-colors cursor-pointer ${
                    formSessaoTipo === 'Interventiva'
                      ? 'border-[#2B5FAE] bg-[#D6E4F7] text-[#1F4687] font-semibold'
                      : 'border-[#A9BDD8] bg-[#F1F5FB] text-[#465A78]'
                  }`}
                >
                  Interventiva
                </button>
                <button
                  type="button"
                  aria-pressed={formSessaoTipo === 'Avaliativa'}
                  onClick={() => setFormSessaoTipo('Avaliativa')}
                  className={`min-h-[40px] py-1.5 rounded-[8px] border text-[14px] font-medium transition-colors cursor-pointer ${
                    formSessaoTipo === 'Avaliativa'
                      ? 'border-[#2B5FAE] bg-[#D6E4F7] text-[#1F4687] font-semibold'
                      : 'border-[#A9BDD8] bg-[#F1F5FB] text-[#465A78]'
                  }`}
                >
                  Avaliativa
                </button>
              </div>
            </div>

            {/* Data da Sessão */}
            <Input
              label="Data do Atendimento"
              type="date"
              value={formSessaoData}
              onChange={(e) => setFormSessaoData(e.target.value)}
              required
            />

            {/* Horários Início e Término (Modal Sessão) */}
            <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
              <Input
                label="Horário de Início"
                type="time"
                value={formSessaoHoraInicio}
                onChange={(e) => setFormSessaoHoraInicio(e.target.value)}
                required
              />

              <Input
                label="Horário de Término"
                type="time"
                value={formSessaoHoraFim}
                onChange={(e) => setFormSessaoHoraFim(e.target.value)}
                required
              />
            </div>

            {/* Botões do Rodapé */}
            <div className="flex justify-end space-x-2 pt-4 border-t border-[#C5D3E6]">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setIsModalSessaoOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Salvando…' : 'Agendar Sessão'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal 2: Bloquear Horário */}
        <Modal
          isOpen={isModalBloqueioOpen}
          onClose={() => setIsModalBloqueioOpen(false)}
          title="Bloquear Horário na Agenda"
        >
          <form onSubmit={handleSubmitNovoBloqueio} className="space-y-4">
            <div className="a11y-status-bloqueio flex items-center space-x-2.5 p-3 rounded-[8px] bg-[#FFF4E6] border border-[#FDBA74] text-[#9A3412] text-[13px]">
              <Lock className="a11y-bloqueio-text w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
              <span className="a11y-bloqueio-text">Defina um intervalo que ficará indisponível na agenda da profissional.</span>
            </div>
            {/* Profissional Responsável */}
            <Select
              label="Profissional (Doutora)"
              value={formBloqueioDoutoraId}
              onChange={(e) => setFormBloqueioDoutoraId(e.target.value)}
              required
              disabled={isDoutora}
            >
              <option value="">Selecione a profissional…</option>
              {doutoras.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </Select>

            {/* Data do Bloqueio */}
            <Input
              label="Data do Bloqueio"
              type="date"
              value={formBloqueioData}
              onChange={(e) => setFormBloqueioData(e.target.value)}
              required
            />

            {/* Horários Início e Término */}
            <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
              <Input
                label="Horário de Início"
                type="time"
                value={formBloqueioHoraInicio}
                onChange={(e) => setFormBloqueioHoraInicio(e.target.value)}
                required
              />

              <Input
                label="Horário de Término"
                type="time"
                value={formBloqueioHoraFim}
                onChange={(e) => setFormBloqueioHoraFim(e.target.value)}
                required
              />
            </div>

            {/* Motivo do Bloqueio */}
            <div>
              <Input
                label="Motivo / Justificativa"
                type="text"
                placeholder="Ex: Almoço / Intervalo, Reunião de Equipe, Capacitação"
                value={formBloqueioMotivo}
                onChange={(e) => setFormBloqueioMotivo(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'Almoço / Intervalo',
                  'Reunião de Equipe',
                  'Capacitação Externa',
                  'Compromisso Pessoal',
                ].map((sugestao) => (
                  <button
                    key={sugestao}
                    type="button"
                    onClick={() => setFormBloqueioMotivo(sugestao)}
                    className="px-2 py-0.5 rounded text-[11px] bg-[#EEF3FA] text-[#1F4687] border border-[#C5D3E6] hover:bg-[#D6E4F7] cursor-pointer"
                  >
                    {sugestao}
                  </button>
                ))}
              </div>
            </div>

            {/* Botões do Rodapé */}
            <div className="flex justify-end space-x-2 pt-4 border-t border-[#C5D3E6]">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setIsModalBloqueioOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Salvando…' : 'Confirmar Bloqueio'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal 3: Remarcar Sessão */}
        <Modal
          isOpen={isModalRemarcarOpen}
          onClose={() => {
            setIsModalRemarcarOpen(false);
            setSessaoParaRemarcar(null);
          }}
          title="Remarcar Sessão Clínica"
        >
          <form onSubmit={handleSubmitRemarcar} className="space-y-4">
            {sessaoParaRemarcar && (
              <div className="p-3.5 rounded-[8px] bg-[#EEF3FA] border border-[#C5D3E6] text-[14px]">
                <p className="font-semibold text-[#1B2A41]">
                  Paciente: {sessaoParaRemarcar.paciente_nome}
                </p>
                <p className="text-[13px] text-[#465A78] mt-0.5">
                  Horário atual:{' '}
                  {formatDateBR(new Date(sessaoParaRemarcar.data_hora_inicio))} às{' '}
                  {formatTimeHHMM(sessaoParaRemarcar.data_hora_inicio)} –{' '}
                  {formatTimeHHMM(sessaoParaRemarcar.data_hora_fim)}
                </p>
              </div>
            )}

            {/* Nova Data */}
            <Input
              label="Nova Data"
              type="date"
              value={formRemarcarData}
              onChange={(e) => setFormRemarcarData(e.target.value)}
              required
            />

            {/* Novos Horários Início e Término */}
            <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
              <Input
                label="Novo Início"
                type="time"
                value={formRemarcarHoraInicio}
                onChange={(e) => setFormRemarcarHoraInicio(e.target.value)}
                required
              />

              <Input
                label="Novo Término"
                type="time"
                value={formRemarcarHoraFim}
                onChange={(e) => setFormRemarcarHoraFim(e.target.value)}
                required
              />
            </div>

            {/* Botões do Rodapé */}
            <div className="flex justify-end space-x-2 pt-4 border-t border-[#C5D3E6]">
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setIsModalRemarcarOpen(false);
                  setSessaoParaRemarcar(null);
                }}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Salvando…' : 'Confirmar Remarcação'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};
