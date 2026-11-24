import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Panel } from '../components/ui/Panel';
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
  Ban,
  Clock,
  AlertCircle,
  Lock,
  FileText,
  CheckCircle2,
  Trash2,
  XCircle,
} from 'lucide-react';

type VisaoAgenda = 'dia' | 'semana' | 'mes';

export interface AgendaProps {
  initialPatientId?: string;
  onClearInitialPatient?: () => void;
  onNavigate?: (section: string) => void;
  onOpenProntuario?: (pacienteId: string, sessaoId?: string) => void;
}

export const Agenda: React.FC<AgendaProps> = ({
  initialPatientId,
  onClearInitialPatient,
  onNavigate,
  onOpenProntuario,
}) => {
  const { user } = useAuth();
  const isDoutora = user?.role === 'Doutora';

  // Estados de data e navegação
  const [dataReferencia, setDataReferencia] = useState<Date>(new Date());
  const [visao, setVisao] = useState<VisaoAgenda>('semana');
  const [diaSelecionado, setDiaSelecionado] = useState<Date>(new Date());

  // Dados da API
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [bloqueios, setBloqueios] = useState<Bloqueio[]>([]);
  const [doutoras, setDoutoras] = useState<Doutora[]>([]);
  const [pacientes, setPacientes] = useState<PacienteItem[]>([]);
  const [doutoraFiltro, setDoutoraFiltro] = useState<string>('');

  // Estados de carregamento e feedback
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modais
  const [isModalSessaoOpen, setIsModalSessaoOpen] = useState<boolean>(false);
  const [isModalBloqueioOpen, setIsModalBloqueioOpen] = useState<boolean>(false);
  const [sessaoDetalhe, setSessaoDetalhe] = useState<Sessao | null>(null);
  const [bloqueioDetalhe, setBloqueioDetalhe] = useState<Bloqueio | null>(null);

  // Formulário Nova Sessão
  const [formSessaoPacienteId, setFormSessaoPacienteId] = useState('');
  const [formSessaoDoutoraId, setFormSessaoDoutoraId] = useState('');
  const [formSessaoData, setFormSessaoData] = useState('');
  const [formSessaoHoraInicio, setFormSessaoHoraInicio] = useState('09:00');
  const [formSessaoHoraFim, setFormSessaoHoraFim] = useState('10:00');

  // Formulário Novo Bloqueio
  const [formBloqueioDoutoraId, setFormBloqueioDoutoraId] = useState('');
  const [formBloqueioData, setFormBloqueioData] = useState('');
  const [formBloqueioHoraInicio, setFormBloqueioHoraInicio] = useState('12:00');
  const [formBloqueioHoraFim, setFormBloqueioHoraFim] = useState('13:00');
  const [formBloqueioMotivo, setFormBloqueioMotivo] = useState('Almoço / Intervalo');

  // Carrega lista de doutoras e pacientes
  useEffect(() => {
    async function loadAuxData() {
      try {
        const [docs, pacs] = await Promise.all([fetchDoutoras(), fetchPacientes()]);
        setDoutoras(docs);
        setPacientes(pacs);
        if (docs.length > 0) {
          // Se for doutora logada, seleciona a si mesma por padrão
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

  // Se receber um paciente inicial para agendamento direto (fluxo de cadastro de pacientes)
  useEffect(() => {
    if (initialPatientId) {
      setFormSessaoPacienteId(initialPatientId);
      setIsModalSessaoOpen(true);
      if (onClearInitialPatient) {
        onClearInitialPatient();
      }
    }
  }, [initialPatientId, onClearInitialPatient]);

  // Calcula início e fim do período para a requisição de acordo com a visão
  const { periodoInicio, periodoFim, diasSemana } = useMemo(() => {
    const ref = new Date(dataReferencia);
    let inicio = new Date(ref);
    let fim = new Date(ref);

    if (visao === 'dia') {
      inicio.setHours(0, 0, 0, 0);
      fim.setHours(23, 59, 59, 999);
      return { periodoInicio: inicio, periodoFim: fim, diasSemana: [inicio] };
    }

    if (visao === 'semana') {
      const diaDaSemana = ref.getDay(); // 0 é domingo
      const diffSegunda = diaDaSemana === 0 ? -6 : 1 - diaDaSemana;
      inicio.setDate(ref.getDate() + diffSegunda);
      inicio.setHours(0, 0, 0, 0);

      // Segunda a Sexta (5 dias úteis)
      const dias: Date[] = [];
      for (let i = 0; i < 5; i++) {
        const d = new Date(inicio);
        d.setDate(inicio.getDate() + i);
        dias.push(d);
      }

      fim = new Date(dias[4]);
      fim.setHours(23, 59, 59, 999);
      return { periodoInicio: inicio, periodoFim: fim, diasSemana: dias };
    }

    // Visão mês
    inicio = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0);
    fim = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59);
    return { periodoInicio: inicio, periodoFim: fim, diasSemana: [] };
  }, [dataReferencia, visao]);

  // Carrega agendamentos e bloqueios do período
  const loadAgenda = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchAgenda(
        periodoInicio.toISOString(),
        periodoFim.toISOString(),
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
  };

  useEffect(() => {
    loadAgenda();
  }, [periodoInicio, periodoFim, doutoraFiltro]);

  // Controles de data
  const handleHoje = () => {
    const hoje = new Date();
    setDataReferencia(hoje);
    setDiaSelecionado(hoje);
  };

  const handleNavegar = (direcao: number) => {
    const nova = new Date(dataReferencia);
    if (visao === 'dia') {
      nova.setDate(nova.getDate() + direcao);
    } else if (visao === 'semana') {
      nova.setDate(nova.getDate() + direcao * 7);
    } else {
      nova.setMonth(nova.getMonth() + direcao);
    }
    setDataReferencia(nova);
    setDiaSelecionado(nova);
  };

  // Horários de grade: 08:00 às 17:00
  const horasGrade = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  // Filtra itens do dia selecionado para o painel de contexto lateral
  const itensDoDiaSelecionado = useMemo(() => {
    const diaStr = diaSelecionado.toISOString().slice(0, 10);

    const sessoesDia = sessoes.filter(
      (s) => s.data_hora_inicio.slice(0, 10) === diaStr
    );
    const bloqueiosDia = bloqueios.filter(
      (b) => b.data_hora_inicio.slice(0, 10) === diaStr
    );

    return { sessoesDia, bloqueiosDia };
  }, [sessoes, bloqueios, diaSelecionado]);

  // Submissão do agendamento de sessão
  const handleSalvarSessao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSessaoPacienteId || !formSessaoDoutoraId || !formSessaoData) {
      setErrorMessage('Preencha todos os campos obrigatórios para marcar a sessão.');
      return;
    }

    const inicioIso = `${formSessaoData}T${formSessaoHoraInicio}:00`;
    const fimIso = `${formSessaoData}T${formSessaoHoraFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await createSessao({
        paciente_id: formSessaoPacienteId,
        usuario_id: formSessaoDoutoraId,
        data_hora_inicio: inicioIso,
        data_hora_fim: fimIso,
      });
      setSuccessMessage('Sessão agendada com sucesso!');
      setIsModalSessaoOpen(false);
      await loadAgenda();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível agendar a sessão.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submissão do bloqueio de horário
  const handleSalvarBloqueio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBloqueioDoutoraId || !formBloqueioData) {
      setErrorMessage('Selecione a profissional e a data para o bloqueio.');
      return;
    }

    const inicioIso = `${formBloqueioData}T${formBloqueioHoraInicio}:00`;
    const fimIso = `${formBloqueioData}T${formBloqueioHoraFim}:00`;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await createBloqueio({
        usuario_id: formBloqueioDoutoraId,
        data_hora_inicio: inicioIso,
        data_hora_fim: fimIso,
        motivo: formBloqueioMotivo.trim() || undefined,
      });
      setSuccessMessage('Bloqueio de horário registrado com sucesso!');
      setIsModalBloqueioOpen(false);
      await loadAgenda();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível registrar o bloqueio.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Atualização de status da sessão
  const handleAlterarStatusSessao = async (novoStatus: StatusSessao) => {
    if (!sessaoDetalhe) return;
    setIsSubmitting(true);
    try {
      const atualizada = await updateSessaoStatus(sessaoDetalhe.id, novoStatus);
      setSessaoDetalhe(atualizada);
      await loadAgenda();
      setSuccessMessage(`Status da sessão atualizado para "${novoStatus}".`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Falha ao atualizar status da sessão.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancelamento de bloqueio
  const handleCancelarBloqueio = async (bloqueioId: string) => {
    if (!confirm('Deseja realmente cancelar este bloqueio e liberar o horário?')) return;
    setIsSubmitting(true);
    try {
      await deleteBloqueio(bloqueioId);
      setBloqueioDetalhe(null);
      await loadAgenda();
      setSuccessMessage('Bloqueio removido e horário liberado com sucesso.');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Falha ao cancelar bloqueio.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Formatação de cabeçalho do período
  const tituloPeriodo = useMemo(() => {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    if (visao === 'dia') {
      return dataReferencia.toLocaleDateString('pt-BR', options);
    }
    if (visao === 'semana' && diasSemana.length === 5) {
      const dIni = diasSemana[0].toLocaleDateString('pt-BR', { day: 'numeric' });
      const dFim = diasSemana[4].toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
      return `Semana de ${dIni} a ${dFim}`;
    }
    return dataReferencia.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }, [dataReferencia, visao, diasSemana]);

  // Breadcrumbs e Ações da barra superior unificada (conforme seção 6.1 do design-e-layout.md)
  const topbarActions = (
    <div className="flex items-center space-x-3">
      {/* Seletor de Doutora */}
      {doutoras.length > 1 && (
        <select
          value={doutoraFiltro}
          onChange={(e) => setDoutoraFiltro(e.target.value)}
          className="h-10 px-3 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[13px] font-medium text-[#1B2A41] focus:outline-none focus:border-[#2B5FAE]"
        >
          <option value="">Todas as Doutoras</option>
          {doutoras.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nome}
            </option>
          ))}
        </select>
      )}

      {/* Navegação Hoje / Setas */}
      <div className="inline-flex rounded-lg border border-[#C5D3E6] bg-[#F7F9FC] p-0.5 overflow-hidden">
        <button
          onClick={() => handleNavegar(-1)}
          className="px-2.5 py-1.5 text-[#1F4687] hover:bg-[#D6E4F7] text-[13px] font-semibold transition-colors flex items-center"
          title="Período anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={handleHoje}
          className="px-3 py-1.5 text-[#1F4687] hover:bg-[#D6E4F7] text-[13px] font-semibold border-x border-[#C5D3E6] transition-colors"
        >
          Hoje
        </button>
        <button
          onClick={() => handleNavegar(1)}
          className="px-2.5 py-1.5 text-[#1F4687] hover:bg-[#D6E4F7] text-[13px] font-semibold transition-colors flex items-center"
          title="Próximo período"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Alternância de Visão [ Dia | Semana | Mês ] */}
      <div className="inline-flex rounded-lg border border-[#C5D3E6] bg-[#F7F9FC] p-0.5 overflow-hidden">
        <button
          onClick={() => setVisao('dia')}
          className={`px-3 py-1.5 text-[13px] font-medium transition-colors ${
            visao === 'dia'
              ? 'bg-[#D6E4F7] text-[#1F4687] font-semibold'
              : 'text-[#465A78] hover:text-[#1B2A41]'
          }`}
        >
          Dia
        </button>
        <button
          onClick={() => setVisao('semana')}
          className={`px-3 py-1.5 text-[13px] font-medium border-x border-[#C5D3E6] transition-colors ${
            visao === 'semana'
              ? 'bg-[#D6E4F7] text-[#1F4687] font-semibold'
              : 'text-[#465A78] hover:text-[#1B2A41]'
          }`}
        >
          Semana
        </button>
        <button
          onClick={() => setVisao('mes')}
          className={`px-3 py-1.5 text-[13px] font-medium transition-colors ${
            visao === 'mes'
              ? 'bg-[#D6E4F7] text-[#1F4687] font-semibold'
              : 'text-[#465A78] hover:text-[#1B2A41]'
          }`}
        >
          Mês
        </button>
      </div>

      {/* Botões de Ação Agrupados */}
      <div className="inline-flex rounded-lg shadow-sm">
        <Button
          variant="primary"
          onClick={() => {
            setFormSessaoData(diaSelecionado.toISOString().slice(0, 10));
            setIsModalSessaoOpen(true);
          }}
          className="rounded-r-none border-r border-[#1F4687]/30"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Marcar sessão
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setFormBloqueioData(diaSelecionado.toISOString().slice(0, 10));
            setIsModalBloqueioOpen(true);
          }}
          className="rounded-l-none"
        >
          <Ban className="w-4 h-4 mr-1.5 text-[#7A2E2E]" />
          Bloquear horário
        </Button>
      </div>
    </div>
  );

  return (
    <AppLayout
      breadcrumbs={['Agenda', tituloPeriodo]}
      title="Agenda de Atendimentos"
      topbarActions={topbarActions}
      activeSection="agenda"
      onNavigate={onNavigate}
    >
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Coluna Principal: Grade da Agenda */}
        <div className="flex-1 min-w-0">
          {/* Mensagens de Sucesso ou Erro */}
          {errorMessage && (
            <div className="mb-4 p-3.5 bg-[#EBDCDC] border border-[#CDA5A5] rounded-lg flex items-center justify-between text-[#7A2E2E] animate-fadeIn">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-[13px] font-medium">{errorMessage}</span>
              </div>
              <button onClick={() => setErrorMessage(null)} className="text-[#7A2E2E] hover:text-black">
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3.5 bg-[#D5EBE3] border border-[#9CCBB9] rounded-lg flex items-center justify-between text-[#1F5E4B] animate-fadeIn">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span className="text-[13px] font-medium">{successMessage}</span>
              </div>
              <button onClick={() => setSuccessMessage(null)} className="text-[#1F5E4B] hover:text-black">
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Painel da Grade */}
          <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] shadow-sm overflow-hidden">
            {/* Faixa de título da grade */}
            <div className="bg-[#DDE8F6] px-6 py-3 border-b border-[#C5D3E6] flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#1F4687] uppercase tracking-[0.06em]">
                {tituloPeriodo}
              </span>
              <div className="flex items-center space-x-4 text-[12px] text-[#465A78]">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D6E4F7] border border-[#A9BDD8]"></span>
                  <span>Agendada</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D5EBE3] border border-[#9CCBB9]"></span>
                  <span>Realizada</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F6E6C8] border border-[#DDBE82]"></span>
                  <span>Falta</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EBDCDC] border border-[#CDA5A5]"></span>
                  <span>Cancelada</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded border border-[#C5D3E6] bg-stripes"></span>
                  <span>Bloqueado</span>
                </span>
              </div>
            </div>

            {/* Renderização da Grade */}
            {isLoading ? (
              <div className="p-16 text-center text-[#465A78]">
                <div className="w-8 h-8 border-3 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-[14px] font-medium">Carregando grade de agendamentos…</p>
              </div>
            ) : visao === 'semana' ? (
              <div className="overflow-x-auto">
                <div className="min-w-[700px]">
                  {/* Cabeçalho das Colunas: Dias da Semana */}
                  <div className="grid grid-cols-6 border-b border-[#C5D3E6] bg-[#F1F5FB] text-center">
                    <div className="p-2.5 border-r border-[#C5D3E6] text-[12px] font-semibold text-[#465A78] uppercase">
                      Horário
                    </div>
                    {diasSemana.map((dia) => {
                      const isHoje = dia.toDateString() === new Date().toDateString();
                      const isSel = dia.toDateString() === diaSelecionado.toDateString();
                      return (
                        <button
                          key={dia.toISOString()}
                          onClick={() => setDiaSelecionado(dia)}
                          className={`p-2.5 border-r border-[#C5D3E6] transition-colors text-left flex flex-col items-center cursor-pointer ${
                            isSel
                              ? 'bg-[#2B5FAE] text-white'
                              : isHoje
                              ? 'bg-[#D6E4F7] text-[#1F4687]'
                              : 'hover:bg-[#DDE8F6] text-[#1B2A41]'
                          }`}
                        >
                          <span className={`text-[11px] font-semibold uppercase tracking-wider ${isSel ? 'text-white' : 'text-[#465A78]'}`}>
                            {dia.toLocaleDateString('pt-BR', { weekday: 'short' })}
                          </span>
                          <span className={`text-[16px] font-bold ${isSel ? 'text-white' : ''}`}>
                            {dia.getDate()}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Linhas da Grade de Horários (08:00 a 17:00) */}
                  <div className="divide-y divide-[#D3DEEE]">
                    {horasGrade.map((hora) => (
                      <div key={hora} className="grid grid-cols-6 min-h-[70px]">
                        {/* Coluna de Horário */}
                        <div className="p-2 border-r border-[#C5D3E6] bg-[#F7F9FC] text-[12px] font-semibold text-[#465A78] flex items-start justify-center">
                          {String(hora).padStart(2, '0')}:00
                        </div>

                        {/* Colunas de cada dia */}
                        {diasSemana.map((dia) => {
                          const diaStr = dia.toISOString().slice(0, 10);
                          const horaInicioSlot = new Date(dia);
                          horaInicioSlot.setHours(hora, 0, 0, 0);
                          const horaFimSlot = new Date(dia);
                          horaFimSlot.setHours(hora + 1, 0, 0, 0);

                          // Encontra sessão que intercepta este slot
                          const sessaoSlot = sessoes.find((s) => {
                            const sIni = new Date(s.data_hora_inicio);
                            const sFim = new Date(s.data_hora_fim);
                            return sIni < horaFimSlot && sFim > horaInicioSlot;
                          });

                          // Encontra bloqueio que intercepta este slot
                          const bloqueioSlot = bloqueios.find((b) => {
                            const bIni = new Date(b.data_hora_inicio);
                            const bFim = new Date(b.data_hora_fim);
                            return bIni < horaFimSlot && bFim > horaInicioSlot;
                          });

                          return (
                            <div
                              key={`${diaStr}-${hora}`}
                              className="p-1 border-r border-[#D3DEEE] relative bg-[#F7F9FC] hover:bg-[#F1F5FB] transition-colors"
                            >
                              {bloqueioSlot ? (
                                <button
                                  onClick={() => setBloqueioDetalhe(bloqueioSlot)}
                                  className="w-full h-full p-2 rounded-md border border-[#C5D3E6] text-left flex flex-col justify-center cursor-pointer transition-transform hover:scale-[0.98] shadow-xs"
                                  style={{
                                    backgroundImage:
                                      'repeating-linear-gradient(45deg, #E8EEF6, #E8EEF6 10px, #DDE8F6 10px, #DDE8F6 20px)',
                                  }}
                                  title={`Bloqueio: ${bloqueioSlot.motivo || 'Indisponível'}`}
                                >
                                  <div className="flex items-center space-x-1 text-[11px] font-bold text-[#465A78]">
                                    <Ban className="w-3.5 h-3.5 text-[#7A2E2E]" />
                                    <span>Bloqueado</span>
                                  </div>
                                  <span className="text-[11px] text-[#465A78] truncate mt-0.5">
                                    {bloqueioSlot.motivo || 'Indisponível'}
                                  </span>
                                </button>
                              ) : sessaoSlot ? (
                                <button
                                  onClick={() => setSessaoDetalhe(sessaoSlot)}
                                  className={`w-full h-full p-2 rounded-md border text-left flex flex-col justify-between cursor-pointer transition-transform hover:scale-[0.98] shadow-xs ${
                                    sessaoSlot.status === 'Agendada'
                                      ? 'bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687]'
                                      : sessaoSlot.status === 'Realizada'
                                      ? 'bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]'
                                      : sessaoSlot.status === 'Falta'
                                      ? 'bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B]'
                                      : 'bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between w-full">
                                    <span
                                      className={`text-[12px] font-bold truncate ${
                                        sessaoSlot.status === 'Cancelada' ? 'line-through' : ''
                                      }`}
                                    >
                                      {sessaoSlot.paciente_nome || 'Paciente'}
                                    </span>
                                    <span className="text-[10px] font-semibold">
                                      {sessaoSlot.data_hora_inicio.slice(11, 16)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-[11px] mt-1">
                                    <span className="text-[10px] opacity-85 truncate">
                                      {sessaoSlot.doutora_nome || 'Doutora'}
                                    </span>
                                    <Badge
                                      variant={
                                        sessaoSlot.status === 'Agendada'
                                          ? 'agendada'
                                          : sessaoSlot.status === 'Realizada'
                                          ? 'realizada'
                                          : sessaoSlot.status === 'Falta'
                                          ? 'falta'
                                          : 'cancelada'
                                      }
                                    >
                                      {sessaoSlot.status}
                                    </Badge>
                                  </div>
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setFormSessaoData(diaStr);
                                    setFormSessaoHoraInicio(`${String(hora).padStart(2, '0')}:00`);
                                    setFormSessaoHoraFim(`${String(hora + 1).padStart(2, '0')}:00`);
                                    setIsModalSessaoOpen(true);
                                  }}
                                  className="w-full h-full opacity-0 hover:opacity-100 flex items-center justify-center text-[#2B5FAE] text-[12px] font-medium transition-opacity"
                                  title="Clique para agendar"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Visão Diária e Mensal Simplificada */
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[16px] font-semibold text-[#1F4687]">
                    Atendimentos para {diaSelecionado.toLocaleDateString('pt-BR', { dateStyle: 'full' })}
                  </h3>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setFormSessaoData(diaSelecionado.toISOString().slice(0, 10));
                      setIsModalSessaoOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Novo agendamento neste dia
                  </Button>
                </div>

                {itensDoDiaSelecionado.sessoesDia.length === 0 && itensDoDiaSelecionado.bloqueiosDia.length === 0 ? (
                  <div className="p-8 text-center bg-[#F1F5FB] rounded-lg border border-[#C5D3E6]/60 text-[#465A78]">
                    <CalendarIcon className="w-8 h-8 text-[#A9BDD8] mx-auto mb-2" />
                    <p className="text-[14px] font-medium">Nenhum atendimento ou bloqueio registrado para este dia.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {itensDoDiaSelecionado.sessoesDia.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setSessaoDetalhe(s)}
                        className="p-4 bg-white border border-[#C5D3E6] rounded-lg flex items-center justify-between hover:border-[#2B5FAE] cursor-pointer shadow-xs transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-[#D6E4F7] flex items-center justify-center text-[#1F4687] font-bold">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-[14px] font-semibold text-[#1B2A41]">
                              {s.paciente_nome || 'Paciente'}
                            </h4>
                            <p className="text-[12px] text-[#465A78]">
                              {s.data_hora_inicio.slice(11, 16)} às {s.data_hora_fim.slice(11, 16)} · Doutora: {s.doutora_nome}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={
                            s.status === 'Agendada'
                              ? 'agendada'
                              : s.status === 'Realizada'
                              ? 'realizada'
                              : s.status === 'Falta'
                              ? 'falta'
                              : 'cancelada'
                          }
                        >
                          {s.status}
                        </Badge>
                      </div>
                    ))}
                    {itensDoDiaSelecionado.bloqueiosDia.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => setBloqueioDetalhe(b)}
                        className="p-4 bg-[#F1F5FB] border border-[#CDA5A5] rounded-lg flex items-center justify-between cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <Ban className="w-5 h-5 text-[#7A2E2E]" />
                          <div>
                            <span className="text-[13px] font-bold text-[#7A2E2E]">Horário Bloqueado</span>
                            <p className="text-[12px] text-[#465A78]">
                              {b.data_hora_inicio.slice(11, 16)} às {b.data_hora_fim.slice(11, 16)} · {b.motivo || 'Indisponível'}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#7A2E2E]">Indisponível</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Coluna Lateral de Contexto (300px) conforme seção 4 e 6.1 do design-e-layout.md */}
        <div className="w-full lg:w-[300px] flex flex-col space-y-6">
          {/* Painel: Resumo do Dia Selecionado */}
          <Panel title={`Dia ${diaSelecionado.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#C5D3E6]/60 pb-2.5">
                <span className="text-[13px] text-[#465A78]">Total de sessões:</span>
                <span className="text-[14px] font-bold text-[#1F4687]">
                  {itensDoDiaSelecionado.sessoesDia.length}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#C5D3E6]/60 pb-2.5">
                <span className="text-[13px] text-[#465A78]">Horários bloqueados:</span>
                <span className="text-[14px] font-bold text-[#7A2E2E]">
                  {itensDoDiaSelecionado.bloqueiosDia.length}
                </span>
              </div>

              {/* Lista dos atendimentos do dia */}
              <div className="space-y-2 mt-3">
                <span className="text-[11px] font-semibold uppercase text-[#465A78] tracking-wider block">
                  Linha do tempo
                </span>
                {itensDoDiaSelecionado.sessoesDia.length === 0 ? (
                  <p className="text-[12px] text-[#465A78] italic">Nenhuma sessão marcada para esta data.</p>
                ) : (
                  itensDoDiaSelecionado.sessoesDia.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => setSessaoDetalhe(s)}
                      className="p-2.5 bg-white border border-[#C5D3E6] rounded-md text-left cursor-pointer hover:border-[#2B5FAE] transition-colors"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[12px] font-bold text-[#1B2A41] truncate max-w-[170px]">
                          {s.paciente_nome}
                        </span>
                        <span className="text-[11px] font-semibold text-[#1F4687]">
                          {s.data_hora_inicio.slice(11, 16)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[11px] text-[#465A78]">
                        <span className="truncate">{s.doutora_nome}</span>
                        <span className="font-medium">{s.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Panel>

          {/* Painel: Proteção de Dados Clínicos / Avisos da Clínica */}
          <Panel title="Avisos e Segurança">
            {user?.role === 'Doutora' ? (
              <div className="p-3 bg-[#D5EBE3]/60 border border-[#9CCBB9] rounded-lg text-left space-y-2">
                <div className="flex items-center space-x-2 text-[#1F5E4B]">
                  <FileText className="w-4 h-4 flex-shrink-0" />
                  <span className="text-[12px] font-bold uppercase tracking-wider">Acesso Clínico Total</span>
                </div>
                <p className="text-[12px] text-[#1F5E4B] leading-relaxed">
                  Como <strong>Doutora</strong>, você pode marcar sessões de continuidade direto na agenda e acessar o prontuário completo de cada criança.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-[#D6E4F7]/60 border border-[#A9BDD8] rounded-lg text-left space-y-2">
                <div className="flex items-center space-x-2 text-[#1F4687]">
                  <Lock className="w-4 h-4 flex-shrink-0" />
                  <span className="text-[12px] font-bold uppercase tracking-wider">Acesso de Recepção</span>
                </div>
                <p className="text-[12px] text-[#1B2A41] leading-relaxed">
                  Você está com perfil de <strong>Secretária</strong>. O sistema permite marcar, cancelar e registrar a presença dos pacientes. Dados clínicos, prontuários e anotações são restritos à Doutora (RF08).
                </p>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* Modal 1: Marcar Sessão */}
      <Modal
        isOpen={isModalSessaoOpen}
        onClose={() => setIsModalSessaoOpen(false)}
        title="Marcar Nova Sessão"
      >
        <form onSubmit={handleSalvarSessao} className="space-y-4">
          <Select
            label="Paciente *"
            value={formSessaoPacienteId}
            onChange={(e) => setFormSessaoPacienteId(e.target.value)}
            required
          >
            <option value="">Selecione o paciente...</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome_completo}
              </option>
            ))}
          </Select>

          <Select
            label="Profissional Responsável (Doutora) *"
            value={formSessaoDoutoraId}
            onChange={(e) => setFormSessaoDoutoraId(e.target.value)}
            required
          >
            <option value="">Selecione a doutora...</option>
            {doutoras.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </Select>

          <Input
            label="Data do Atendimento *"
            type="date"
            value={formSessaoData}
            onChange={(e) => setFormSessaoData(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Horário de Início *"
              type="time"
              value={formSessaoHoraInicio}
              onChange={(e) => setFormSessaoHoraInicio(e.target.value)}
              required
            />
            <Input
              label="Horário de Término *"
              type="time"
              value={formSessaoHoraFim}
              onChange={(e) => setFormSessaoHoraFim(e.target.value)}
              required
            />
          </div>

          <div className="pt-3 border-t border-[#C5D3E6] flex justify-end space-x-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalSessaoOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Agendando…"
            >
              Confirmar agendamento
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Bloquear Horário */}
      <Modal
        isOpen={isModalBloqueioOpen}
        onClose={() => setIsModalBloqueioOpen(false)}
        title="Bloquear Intervalo de Horário"
      >
        <form onSubmit={handleSalvarBloqueio} className="space-y-4">
          <Select
            label="Profissional a bloquear *"
            value={formBloqueioDoutoraId}
            onChange={(e) => setFormBloqueioDoutoraId(e.target.value)}
            required
          >
            <option value="">Selecione a doutora...</option>
            {doutoras.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </Select>

          <Input
            label="Data do Bloqueio *"
            type="date"
            value={formBloqueioData}
            onChange={(e) => setFormBloqueioData(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Início da Indisponibilidade *"
              type="time"
              value={formBloqueioHoraInicio}
              onChange={(e) => setFormBloqueioHoraInicio(e.target.value)}
              required
            />
            <Input
              label="Término da Indisponibilidade *"
              type="time"
              value={formBloqueioHoraFim}
              onChange={(e) => setFormBloqueioHoraFim(e.target.value)}
              required
            />
          </div>

          <Input
            label="Motivo / Descrição"
            type="text"
            placeholder="ex: Reunião clínica, Almoço, Supervisão"
            value={formBloqueioMotivo}
            onChange={(e) => setFormBloqueioMotivo(e.target.value)}
          />

          <div className="pt-3 border-t border-[#C5D3E6] flex justify-end space-x-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalBloqueioOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Bloqueando…"
            >
              Registrar bloqueio
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Detalhes e Ações da Sessão */}
      {sessaoDetalhe && (
        <Modal
          isOpen={!!sessaoDetalhe}
          onClose={() => setSessaoDetalhe(null)}
          title={`Atendimento: ${sessaoDetalhe.paciente_nome || 'Paciente'}`}
        >
          <div className="space-y-4">
            <div className="bg-[#F1F5FB] p-3.5 rounded-lg space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#465A78]">Paciente:</span>
                <span className="font-semibold text-[#1B2A41]">{sessaoDetalhe.paciente_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#465A78]">Profissional:</span>
                <span className="font-semibold text-[#1B2A41]">{sessaoDetalhe.doutora_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#465A78]">Horário:</span>
                <span className="font-semibold text-[#1B2A41]">
                  {sessaoDetalhe.data_hora_inicio.slice(11, 16)} às {sessaoDetalhe.data_hora_fim.slice(11, 16)} ({new Date(sessaoDetalhe.data_hora_inicio).toLocaleDateString('pt-BR')})
                </span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-[#465A78]">Status Atual:</span>
                <Badge
                  variant={
                    sessaoDetalhe.status === 'Agendada'
                      ? 'agendada'
                      : sessaoDetalhe.status === 'Realizada'
                      ? 'realizada'
                      : sessaoDetalhe.status === 'Falta'
                      ? 'falta'
                      : 'cancelada'
                  }
                >
                  {sessaoDetalhe.status}
                </Badge>
              </div>
            </div>

            {/* Ações de alteração de status */}
            <div className="space-y-2">
              <span className="text-[12px] font-semibold text-[#1F4687] uppercase tracking-wider block">
                Atualizar Situação do Atendimento:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleAlterarStatusSessao('Realizada')}
                  disabled={isSubmitting || sessaoDetalhe.status === 'Realizada'}
                  className="bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B] hover:bg-[#D5EBE3]/80"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1 text-[#1F5E4B]" />
                  Marcar Realizada
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleAlterarStatusSessao('Falta')}
                  disabled={isSubmitting || sessaoDetalhe.status === 'Falta'}
                  className="bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B] hover:bg-[#F6E6C8]/80"
                >
                  <AlertCircle className="w-4 h-4 mr-1 text-[#7A4F0B]" />
                  Registrar Falta
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleAlterarStatusSessao('Agendada')}
                  disabled={isSubmitting || sessaoDetalhe.status === 'Agendada'}
                  className="bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687] hover:bg-[#D6E4F7]/80"
                >
                  Reabrir Agendada
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleAlterarStatusSessao('Cancelada')}
                  disabled={isSubmitting || sessaoDetalhe.status === 'Cancelada'}
                  className="bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E] hover:bg-[#EBDCDC]/80"
                >
                  Cancelar Sessão
                </Button>
              </div>
            </div>

            {/* Doutora: Botão para abrir Prontuário Clínico (RF04, RF09) */}
            {isDoutora && (
              <div className="pt-2 border-t border-[#C5D3E6]">
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    if (onOpenProntuario && sessaoDetalhe.paciente_id) {
                      onOpenProntuario(sessaoDetalhe.paciente_id, sessaoDetalhe.id);
                    } else if (onNavigate) {
                      onNavigate('prontuario');
                    }
                  }}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Abrir Prontuário Clínico
                </Button>
              </div>
            )}

            {!isDoutora && (
              <div className="p-2.5 bg-[#F1F5FB] rounded text-[11px] text-[#465A78] flex items-center space-x-2">
                <Lock className="w-4 h-4 text-[#A9BDD8] flex-shrink-0" />
                <span>Dados de anamnese e evolução clínica são acessíveis exclusivamente pela Doutora.</span>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal 4: Detalhes do Bloqueio de Horário */}
      {bloqueioDetalhe && (
        <Modal
          isOpen={!!bloqueioDetalhe}
          onClose={() => setBloqueioDetalhe(null)}
          title="Intervalo Bloqueado na Agenda"
        >
          <div className="space-y-4">
            <div className="p-4 bg-[#F1F5FB] rounded-lg border border-[#CDA5A5] space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#465A78]">Profissional:</span>
                <span className="font-semibold text-[#1B2A41]">{bloqueioDetalhe.doutora_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#465A78]">Período:</span>
                <span className="font-semibold text-[#1B2A41]">
                  {bloqueioDetalhe.data_hora_inicio.slice(11, 16)} às {bloqueioDetalhe.data_hora_fim.slice(11, 16)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#465A78]">Data:</span>
                <span className="font-semibold text-[#1B2A41]">
                  {new Date(bloqueioDetalhe.data_hora_inicio).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#465A78]">Motivo:</span>
                <span className="font-semibold text-[#7A2E2E]">{bloqueioDetalhe.motivo || 'Indisponível'}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <Button
                variant="secondary"
                onClick={() => setBloqueioDetalhe(null)}
              >
                Fechar
              </Button>
              <Button
                variant="secondary"
                onClick={() => handleCancelarBloqueio(bloqueioDetalhe.id)}
                className="bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E] hover:bg-[#EBDCDC]/80"
                isLoading={isSubmitting}
              >
                <Trash2 className="w-4 h-4 mr-1.5" />
                Liberar este horário
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </AppLayout>
  );
};
