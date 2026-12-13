import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileText,
  Search,
  User,
  Plus,
  ArrowLeft,
  Download,
  Edit3,
  Eye,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Save,
  Send,
  Clock,
  Calendar,
  FileCode2,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Panel } from '../components/ui/Panel';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonGroup } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { CityCombobox } from '../components/ui/CityCombobox';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../hooks/useAccessibility';
import { useIsCompactViewport } from '../hooks/useIsCompactViewport';
import {
  fetchPareceres,
  createParecer,
  getParecerDetail,
  updateParecer,
  emitirParecer,
  downloadParecerPdf,
  exportParecerFhir,
  type ParecerListItem,
  type ParecerDetail,
  type ParecerInputPayload,
  type ParecerEmitirPayload,
} from '../api/pareceres';
import {
  fetchPacientesList,
  getPacienteDetail,
  type PacienteListItem,
  type PacienteDetail,
} from '../api/pacientes';
import { formatDateBR, formatDateTimeBR, calculateAge } from '../utils/masks';

const FINALIDADE_PARECER_OPCOES = [
  'Avaliação / Acompanhamento Escolar',
  'Encaminhamento Especializado',
  'Encaminhamento para UBS / APS',
  'Contrarreferência para UBS / APS',
  'Outro',
];

export interface PareceresPageProps {
  initialPatientId?: string | null;
  onNavigate?: (section: string) => void;
}

export const PareceresPage: React.FC<PareceresPageProps> = ({
  initialPatientId = null,
  onNavigate,
}) => {
  const { user } = useAuth();
  const { preferences } = useAccessibility();
  const isCompactViewport = useIsCompactViewport(1023);
  const isStackedScale = preferences.fontScale >= 150 || isCompactViewport;
  const isSingleColForm = preferences.fontScale >= 200 || isCompactViewport;

  // Estados de navegação interna
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(initialPatientId);
  const [patientDetail, setPatientDetail] = useState<PacienteDetail | null>(null);
  const [activeView, setActiveView] = useState<'list' | 'editor'>('list');
  const [currentParecerId, setCurrentParecerId] = useState<string | null>(null);

  // Estados de carregamento e feedback
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isExportingFhir, setIsExportingFhir] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const successTimerRef = useRef<number | null>(null);

  const showSuccess = useCallback((msg: string) => {
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current);
    }
    setSuccessMsg(msg);
    successTimerRef.current = window.setTimeout(() => {
      setSuccessMsg(null);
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

  // Lista de pacientes para seleção
  const [pacientesList, setPacientesList] = useState<PacienteListItem[]>([]);
  const [buscaPaciente, setBuscaPaciente] = useState<string>('');
  const [loadingPacientes, setLoadingPacientes] = useState<boolean>(false);

  // Lista de pareceres do paciente selecionado e controle das abas do histórico
  const [pareceres, setPareceres] = useState<ParecerListItem[]>([]);
  const [filtroHistorico, setFiltroHistorico] = useState<'todos' | 'emitidos' | 'rascunhos'>('todos');
  const [buscaHistorico, setBuscaHistorico] = useState<string>('');

  // Formulário do Editor (as 6 partes)
  const [form, setForm] = useState<ParecerInputPayload & {
    nome_profissional: string;
    registro_profissional: string;
    crm?: string;
    rqe?: string;
    local_emissao: string;
    hasCid: boolean;
    hasCrmRqe: boolean;
    corpo_texto?: string | null;
    estado?: string;
    data_emissao?: string | null;
  }>({
    escola: '',
    serie: '',
    tipo_finalidade: '',
    unidade_saude_referencia: '',
    finalidade: '',
    historico_desenvolvimento: '',
    exame_estado_mental: '',
    hipotese_diagnostica: '',
    conduta_recomendacoes: '',
    hasCid: false,
    cid_classificacao: 'CID-10',
    cid_codigo: '',
    autorizacao_responsavel_id: '',
    autorizacao_responsavel_nome: '',
    autorizacao_data: '',
    autorizacao_forma: '',
    hasCrmRqe: false,
    nome_profissional: user?.nome || 'Dra. Fonoaudióloga',
    registro_profissional: '',
    crm: '',
    rqe: '',
    local_emissao: '',
  });

  // Modal de Emissão
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);

  // Carrega lista de pacientes para seletor
  const carregarPacientes = useCallback(async () => {
    try {
      setLoadingPacientes(true);
      const data = await fetchPacientesList('ativos', buscaPaciente);
      setPacientesList(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao carregar lista de pacientes.');
    } finally {
      setLoadingPacientes(false);
    }
  }, [buscaPaciente]);

  // Carrega dados completos do paciente selecionado
  const carregarDadosPaciente = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const p = await getPacienteDetail(id);
      setPatientDetail(p);
      const docs = await fetchPareceres(id);
      setPareceres(docs);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao carregar dados do paciente.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      carregarDadosPaciente(selectedPatientId);
    } else {
      carregarPacientes();
    }
  }, [selectedPatientId, carregarDadosPaciente, carregarPacientes]);

  // Abrir tela para criação de novo parecer
  const handleNovoParecer = () => {
    setForm({
      escola: '',
      serie: '',
      tipo_finalidade: '',
      unidade_saude_referencia: '',
      finalidade: '',
      historico_desenvolvimento: '',
      exame_estado_mental: '',
      hipotese_diagnostica: '',
      conduta_recomendacoes: '',
      hasCid: false,
      cid_classificacao: 'CID-10',
      cid_codigo: '',
      autorizacao_responsavel_id: patientDetail?.responsaveis?.[0]?.id || '',
      autorizacao_responsavel_nome: patientDetail?.responsaveis?.[0]?.nome_completo || '',
      autorizacao_data: '',
      autorizacao_forma: '',
      hasCrmRqe: false,
      nome_profissional: user?.nome || 'Dra. Fonoaudióloga',
      registro_profissional: '',
      crm: '',
      rqe: '',
      local_emissao: '',
      estado: 'Rascunho',
      corpo_texto: null,
      data_emissao: null,
    });
    setCurrentParecerId(null);
    setActiveView('editor');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  // Abrir parecer existente (rascunho ou emitido)
  const handleAbrirParecer = async (parecerId: string) => {
    if (!selectedPatientId) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const detail = await getParecerDetail(selectedPatientId, parecerId);
      setCurrentParecerId(detail.id);

      const hasCidValue = !!detail.cid_codigo;
      const fotoAuth = detail.fotografia_emissao?.autenticacao;

      setForm({
        escola: detail.escola || '',
        serie: detail.serie || '',
        tipo_finalidade: detail.tipo_finalidade || '',
        unidade_saude_referencia: detail.unidade_saude_referencia || '',
        finalidade: detail.finalidade || '',
        historico_desenvolvimento: detail.historico_desenvolvimento || '',
        exame_estado_mental: detail.exame_estado_mental || '',
        hipotese_diagnostica: detail.hipotese_diagnostica || '',
        conduta_recomendacoes: detail.conduta_recomendacoes || '',
        hasCid: hasCidValue,
        cid_classificacao: detail.cid_classificacao || 'CID-10',
        cid_codigo: detail.cid_codigo || '',
        autorizacao_responsavel_id: detail.autorizacao_responsavel_id || '',
        autorizacao_responsavel_nome: detail.autorizacao_responsavel_nome || '',
        autorizacao_data: detail.autorizacao_data ? detail.autorizacao_data.substring(0, 10) : '',
        autorizacao_forma: detail.autorizacao_forma || '',
        hasCrmRqe: !!(fotoAuth?.crm || fotoAuth?.rqe),
        nome_profissional: fotoAuth?.nome_profissional || user?.nome || 'Dra. Fonoaudióloga',
        registro_profissional: fotoAuth?.registro_profissional || '',
        crm: fotoAuth?.crm || '',
        rqe: fotoAuth?.rqe || '',
        local_emissao: fotoAuth?.local_emissao || '',
        estado: detail.estado,
        corpo_texto: detail.corpo_texto,
        data_emissao: detail.data_emissao,
      });

      setActiveView('editor');
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao carregar detalhes do parecer.');
    } finally {
      setIsLoading(false);
    }
  };

  // Salvar rascunho
  const handleSalvarRascunho = async () => {
    if (!selectedPatientId) return;

    // Se hasCid for false, zera os dados de CID
    const cidPayload = form.hasCid
      ? {
          cid_classificacao: form.cid_classificacao,
          cid_codigo: form.cid_codigo || null,
          autorizacao_responsavel_id: form.autorizacao_responsavel_id || null,
          autorizacao_responsavel_nome: form.autorizacao_responsavel_nome || null,
          autorizacao_data: form.autorizacao_data || null,
          autorizacao_forma: form.autorizacao_forma || null,
        }
      : {
          cid_classificacao: null,
          cid_codigo: null,
          autorizacao_responsavel_id: null,
          autorizacao_responsavel_nome: null,
          autorizacao_data: null,
          autorizacao_forma: null,
        };

    const payload: ParecerInputPayload = {
      escola: form.escola || null,
      serie: form.serie || null,
      tipo_finalidade: form.tipo_finalidade || null,
      unidade_saude_referencia: form.unidade_saude_referencia || null,
      finalidade: form.finalidade || null,
      historico_desenvolvimento: form.historico_desenvolvimento || null,
      exame_estado_mental: form.exame_estado_mental || null,
      hipotese_diagnostica: form.hipotese_diagnostica || null,
      conduta_recomendacoes: form.conduta_recomendacoes || null,
      ...cidPayload,
    };

    try {
      setIsSaving(true);
      setErrorMsg(null);
      let updated: ParecerDetail;
      if (currentParecerId) {
        updated = await updateParecer(selectedPatientId, currentParecerId, payload);
      } else {
        updated = await createParecer(selectedPatientId, payload);
        setCurrentParecerId(updated.id);
      }
      showSuccess('Rascunho salvo com sucesso!');
      const docs = await fetchPareceres(selectedPatientId);
      setPareceres(docs);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao salvar rascunho.');
    } finally {
      setIsSaving(false);
    }
  };

  // Confirmar e Emitir parecer
  const handleConfirmarEmissao = async () => {
    if (!selectedPatientId || !currentParecerId) return;

    if (!form.local_emissao?.trim()) {
      setErrorMsg('Por favor, informe ou selecione o local da emissão.');
      return;
    }

    const payload: ParecerEmitirPayload = {
      nome_profissional: form.nome_profissional,
      registro_profissional: form.registro_profissional,
      crm: form.hasCrmRqe ? form.crm || null : null,
      rqe: form.hasCrmRqe ? form.rqe || null : null,
      local_emissao: form.local_emissao.trim(),
      escola: form.escola || null,
      serie: form.serie || null,
      tipo_finalidade: form.tipo_finalidade || null,
      unidade_saude_referencia: form.unidade_saude_referencia || null,
      finalidade: form.finalidade || null,
      historico_desenvolvimento: form.historico_desenvolvimento || null,
      exame_estado_mental: form.exame_estado_mental || null,
      hipotese_diagnostica: form.hipotese_diagnostica || null,
      conduta_recomendacoes: form.conduta_recomendacoes || null,
      cid_classificacao: form.hasCid ? form.cid_classificacao : null,
      cid_codigo: form.hasCid ? form.cid_codigo || null : null,
      autorizacao_responsavel_id: form.hasCid ? form.autorizacao_responsavel_id || null : null,
      autorizacao_responsavel_nome: form.hasCid ? form.autorizacao_responsavel_nome || null : null,
      autorizacao_data: form.hasCid ? form.autorizacao_data || null : null,
      autorizacao_forma: form.hasCid ? form.autorizacao_forma || null : null,
    };

    try {
      setIsSaving(true);
      setErrorMsg(null);
      const emitido = await emitirParecer(selectedPatientId, currentParecerId, payload);
      setConfirmModalOpen(false);
      setSuccessMsg('Parecer conclusivo emitido com sucesso! O documento tornou-se imutável e o PDF está disponível.');
      setForm((prev) => ({
        ...prev,
        estado: 'Emitido',
        data_emissao: emitido.data_emissao,
      }));
      const docs = await fetchPareceres(selectedPatientId);
      setPareceres(docs);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao emitir parecer.');
    } finally {
      setIsSaving(false);
    }
  };

  const buildExportFileName = (extension: string) => {
    const partes = patientDetail?.nome_completo?.trim().split(/\s+/) || [];
    const primeiroNome = partes[0] || 'paciente';
    const ultimoSobrenome = partes.length > 1 ? partes[partes.length - 1] : '';
    const nomeSobrenome = ultimoSobrenome ? `${primeiroNome}_${ultimoSobrenome}` : primeiroNome;
    return `${nomeSobrenome.toLowerCase().replace(/[^a-z0-9_]/g, '')}.${extension}`;
  };

  // Download do PDF com nome e sobrenome do paciente
  const handleDownloadPdf = async (parecerId: string) => {
    if (!selectedPatientId) return;
    try {
      setIsDownloading(true);
      setErrorMsg(null);
      await downloadParecerPdf(selectedPatientId, parecerId, buildExportFileName('pdf'));
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao baixar o arquivo PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Exportação HL7 FHIR R4 do parecer emitido
  const handleExportFhir = async (parecerId: string) => {
    if (!selectedPatientId) return;
    try {
      setIsExportingFhir(true);
      setErrorMsg(null);
      await exportParecerFhir(selectedPatientId, parecerId, buildExportFileName('fhir.json'));
      showSuccess('Documento HL7 FHIR R4 exportado com sucesso.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao exportar documento HL7 FHIR R4.');
    } finally {
      setIsExportingFhir(false);
    }
  };

  const isEmitido = form.estado === 'Emitido';

  return (
    <AppLayout
      breadcrumbs={['Início', 'Pareceres']}
      title="Pareceres Conclusivos"
      activeSection="pareceres"
      onNavigate={onNavigate}
    >
      <div className="space-y-6">
        {/* Notificações e Alertas */}
        {errorMsg && (
          <div
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            className="a11y-alert-error p-4 bg-[#FBEAE8] border border-[#F5C2BC] rounded-lg text-[#C93B2B] text-[14px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center space-x-2 min-w-0">
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Fechar mensagem de erro"
              className="text-[#C93B2B] font-bold text-sm p-1 rounded shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="a11y-alert-success p-4 bg-[#D5EBE3] border border-[#9CCBB9] rounded-lg text-[#1F5E4B] text-[14px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center space-x-2 min-w-0">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              aria-label="Fechar mensagem de confirmação"
              className="text-[#1F5E4B] font-bold text-sm p-1 rounded shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 1. SELETOR DE PACIENTE (quando nenhum paciente está ativo) */}
        {!selectedPatientId ? (
          <div className="max-w-4xl mx-auto space-y-4">
            <Panel title="Seleção de Criança para Redação de Parecer">
              <div className="space-y-4">
                <p className="text-[14px] text-[#465A78]">
                  Selecione uma criança para consultar os laudos existentes ou redigir um novo parecer conclusivo.
                </p>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#465A78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Buscar paciente por nome"
                    placeholder="Buscar paciente por nome..."
                    value={buscaPaciente}
                    onChange={(e) => setBuscaPaciente(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#C5D3E6] rounded-lg text-[14px] text-[#1B2A41]"
                  />
                </div>

                {loadingPacientes ? (
                  <div role="status" aria-live="polite" className="py-12 text-center text-[#465A78]">
                    <div className="w-8 h-8 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-3" aria-hidden="true"></div>
                    <p className="text-[14px]">Carregando lista de pacientes…</p>
                  </div>
                ) : pacientesList.length === 0 ? (
                  <div className="py-10 text-center bg-white rounded-lg border border-[#C5D3E6]/60 p-6 space-y-2">
                    <User className="w-10 h-10 text-[#465A78] mx-auto" aria-hidden="true" />
                    <p className="text-[15px] font-semibold text-[#1B2A41]">Nenhum paciente encontrado</p>
                  </div>
                ) : (
                  <div className={`grid grid-cols-1 ${isStackedScale ? '' : 'md:grid-cols-2'} gap-3 max-h-[420px] overflow-y-auto pr-1`}>
                    {pacientesList.map((p) => {
                      const idade = calculateAge(p.data_nascimento);
                      return (
                        <div
                          key={p.id}
                          className="bg-white p-4 rounded-lg border border-[#C5D3E6] hover:border-[#2B5FAE] transition-all flex flex-wrap items-center justify-between gap-3 shadow-sm"
                        >
                          <div className="space-y-1 min-w-0">
                            <h3 className="font-semibold text-[15px] text-[#1F4687] break-words">{p.nome_completo}</h3>
                            <p className="text-[12px] text-[#465A78]">
                              Nascimento: {formatDateBR(p.data_nascimento)} {idade ? `(${idade})` : ''} · {p.sexo}
                            </p>
                          </div>
                          <Button
                            variant="primary"
                            size="sm"
                            aria-label={`Abrir pareceres de ${p.nome_completo}`}
                            onClick={() => setSelectedPatientId(p.id)}
                            className="shrink-0"
                          >
                            <FileText className="w-4 h-4 mr-1.5" aria-hidden="true" />
                            Pareceres
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Panel>
          </div>
        ) : (
          /* 2. ÁREA DE PARECERES COM PACIENTE SELECIONADO */
          <div className="space-y-6">
            {/* Topo do Paciente */}
            <div className="a11y-dark-surface bg-[#1F4687] text-white p-5 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-full bg-[#2B5FAE] flex items-center justify-center text-white text-[18px] font-bold shrink-0" aria-hidden="true">
                  {patientDetail?.nome_completo?.charAt(0) || 'P'}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[19px] font-bold tracking-wide">
                      {patientDetail?.nome_completo || 'Carregando…'}
                    </h2>
                    <Badge variant={patientDetail?.status ? 'ativo' : 'inativo'}>
                      {patientDetail?.status ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-[#D6E4F7] mt-0.5">
                    Nascimento: <strong>{formatDateBR(patientDetail?.data_nascimento)}</strong>
                    {patientDetail?.data_nascimento && ` (${calculateAge(patientDetail.data_nascimento)})`}
                    {patientDetail?.sexo && ` · Sexo: ${patientDetail.sexo}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelectedPatientId(null);
                    setPatientDetail(null);
                    setActiveView('list');
                  }}
                  className="bg-[#D6E4F7] text-[#1F4687] hover:bg-white"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Trocar Paciente
                </Button>
              </div>
            </div>

            {/* MODO A: LISTA DE PARECERES */}
            {activeView === 'list' && (() => {
              const emitidosCount = pareceres.filter((p) => p.estado === 'Emitido').length;
              const rascunhosCount = pareceres.filter((p) => p.estado !== 'Emitido').length;
              const pareceresFiltrados = pareceres.filter((p) => {
                if (filtroHistorico === 'emitidos' && p.estado !== 'Emitido') return false;
                if (filtroHistorico === 'rascunhos' && p.estado === 'Emitido') return false;
                if (buscaHistorico.trim()) {
                  const q = buscaHistorico.toLowerCase();
                  const finalidade = (p.finalidade || '').toLowerCase();
                  const doutora = (p.doutora_nome || '').toLowerCase();
                  return finalidade.includes(q) || doutora.includes(q);
                }
                return true;
              });

              return (
                <Panel
                  title="Histórico de Pareceres e Laudos Clínicos"
                  headerActions={
                    <Button variant="primary" size="sm" onClick={handleNovoParecer}>
                      <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
                      Novo Parecer
                    </Button>
                  }
                >
                  {/* Abas Superiores de Filtro do Histórico */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C5D3E6] pb-3.5 mb-4">
                    <div role="group" aria-label="Filtrar pareceres por situação" className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={filtroHistorico === 'todos'}
                        onClick={() => setFiltroHistorico('todos')}
                        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                          filtroHistorico === 'todos'
                            ? 'bg-[#2B5FAE] text-white shadow-xs'
                            : 'text-[#465A78] hover:bg-[#DDE8F6] hover:text-[#1B2A41]'
                        }`}
                      >
                        <span>Todos os Pareceres</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                          filtroHistorico === 'todos' ? 'bg-white/20 text-white' : 'bg-[#E2E8F0] text-[#475569]'
                        }`}>
                          {pareceres.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={filtroHistorico === 'emitidos'}
                        onClick={() => setFiltroHistorico('emitidos')}
                        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                          filtroHistorico === 'emitidos'
                            ? 'bg-[#1E8E3E] text-white shadow-xs'
                            : 'text-[#465A78] hover:bg-[#DDE8F6] hover:text-[#1B2A41]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Laudos Emitidos</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                          filtroHistorico === 'emitidos' ? 'bg-white/20 text-white' : 'bg-[#CEEAD6] text-[#137333]'
                        }`}>
                          {emitidosCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={filtroHistorico === 'rascunhos'}
                        onClick={() => setFiltroHistorico('rascunhos')}
                        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                          filtroHistorico === 'rascunhos'
                            ? 'bg-[#854D0E] text-white shadow-xs'
                            : 'text-[#465A78] hover:bg-[#DDE8F6] hover:text-[#1B2A41]'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Rascunhos</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                          filtroHistorico === 'rascunhos' ? 'bg-white/20 text-white' : 'bg-[#FEEFC3] text-[#854D0E]'
                        }`}>
                          {rascunhosCount}
                        </span>
                      </button>
                    </div>

                    {/* Busca Rápida no Histórico */}
                    <div className="relative sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[#465A78] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        aria-label="Filtrar histórico por finalidade ou profissional"
                        placeholder="Filtrar por finalidade..."
                        value={buscaHistorico}
                        onChange={(e) => setBuscaHistorico(e.target.value)}
                        className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-[#F1F5FB] border border-[#C5D3E6] rounded-lg text-[13px] text-[#1B2A41] placeholder:text-[#465A78]"
                      />
                    </div>
                  </div>

                  {isLoading ? (
                    <div role="status" aria-live="polite" className="py-12 text-center text-[#465A78]">
                      <div className="w-8 h-8 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-3" aria-hidden="true"></div>
                      <p className="text-[14px]">Carregando pareceres do paciente…</p>
                    </div>
                  ) : pareceres.length === 0 ? (
                    <div className="py-12 text-center space-y-3 bg-white rounded-lg border border-dashed border-[#C5D3E6] p-8">
                      <FileText className="w-12 h-12 text-[#465A78] mx-auto" aria-hidden="true" />
                      <h3 className="text-[16px] font-semibold text-[#1B2A41]">
                        Nenhum parecer cadastrado para este paciente
                      </h3>
                      <p className="text-[14px] text-[#465A78] max-w-md mx-auto">
                        Inicie a elaboração do documento clínico clicando no botão "Novo Parecer".
                      </p>
                      <Button variant="primary" onClick={handleNovoParecer}>
                        <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
                        Iniciar Primeiro Parecer
                      </Button>
                    </div>
                  ) : pareceresFiltrados.length === 0 ? (
                    <div className="py-8 text-center text-[#465A78] bg-white rounded-lg border border-[#C5D3E6]/60 p-6">
                      <p className="text-[14px]">Nenhum parecer encontrado nesta aba com os filtros atuais.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pareceresFiltrados.map((p) => {
                        const emitido = p.estado === 'Emitido';
                        return (
                          <div
                            key={p.id}
                            className={`bg-white p-4.5 rounded-xl border transition-all flex flex-col ${
                              isStackedScale ? '' : 'md:flex-row md:items-center'
                            } justify-between gap-4 shadow-xs hover:shadow-md ${
                              emitido
                                ? 'border-[#C5D3E6] border-l-4 border-l-[#1E8E3E] hover:border-[#2B5FAE]'
                                : 'border-[#C5D3E6] border-l-4 border-l-[#F9AB00] hover:border-[#2B5FAE]'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-bold text-[15px] text-[#1F4687]">
                                  {p.finalidade || 'Parecer Conclusivo Clínico'}
                                </span>

                                {/* Indicador de Status com Ícone Oficial */}
                                {emitido ? (
                                  <span className="a11y-status-emitido inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-[#E6F4EA] text-[#137333] border border-[#CEEAD6] shadow-xs">
                                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34A853] opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1E8E3E]"></span>
                                    </span>
                                    <ShieldCheck className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                                    <span>Emitido Oficial</span>
                                  </span>
                                ) : (
                                  <span className="a11y-status-rascunho inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-[#FEF7E0] text-[#854D0E] border border-[#FEEFC3] shadow-xs">
                                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F9AB00]"></span>
                                    </span>
                                    <Edit3 className="w-3.5 h-3.5 text-[#854D0E]" aria-hidden="true" />
                                    <span>Rascunho</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#465A78]">
                                <span className="flex items-center">
                                  <Calendar className="w-3.5 h-3.5 mr-1 text-[#8FA5C4]" />
                                  Criado em: <strong>{formatDateTimeBR(p.data_criacao)}</strong>
                                </span>

                                {emitido && p.data_emissao && (
                                  <span className="flex items-center text-[#1E8E3E]">
                                    <Clock className="w-3.5 h-3.5 mr-1 text-[#1E8E3E]" />
                                    Emitido em: <strong>{formatDateTimeBR(p.data_emissao)}</strong>
                                  </span>
                                )}

                                {p.doutora_nome && (
                                  <span className="flex items-center">
                                    <User className="w-3.5 h-3.5 mr-1 text-[#465A78]" aria-hidden="true" />
                                    Profissional: {p.doutora_nome}
                                  </span>
                                )}

                                {p.unidade_saude_referencia && (
                                  <span className="text-[#1F4687]">
                                    Unidade: <strong>{p.unidade_saude_referencia}</strong>
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className={`flex flex-wrap items-center gap-2 ${isStackedScale ? 'w-full' : 'shrink-0'}`}>
                              {emitido ? (
                                isStackedScale ? (
                                  <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'} gap-2 w-full`}>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => handleAbrirParecer(p.id)}
                                      className="w-full justify-center whitespace-normal text-center"
                                    >
                                      <Eye className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                                      <span>Visualizar</span>
                                    </Button>
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      disabled={isDownloading}
                                      onClick={() => handleDownloadPdf(p.id)}
                                      className="w-full justify-center whitespace-normal text-center bg-[#1F5E4B] hover:bg-[#164336]"
                                    >
                                      <Download className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                                      <span>Baixar PDF</span>
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isExportingFhir}
                                      isLoading={isExportingFhir}
                                      loadingText="Exportando…"
                                      onClick={() => handleExportFhir(p.id)}
                                      className="w-full justify-center whitespace-normal text-center"
                                    >
                                      <FileCode2 className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                                      <span>Exportar FHIR</span>
                                    </Button>
                                  </div>
                                ) : (
                                  <ButtonGroup>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => handleAbrirParecer(p.id)}
                                    >
                                      <Eye className="w-4 h-4 mr-1.5" />
                                      Visualizar
                                    </Button>
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      disabled={isDownloading}
                                      onClick={() => handleDownloadPdf(p.id)}
                                      className="bg-[#1F5E4B] hover:bg-[#164336]"
                                    >
                                      <Download className="w-4 h-4 mr-1.5" />
                                      Baixar PDF
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isExportingFhir}
                                      isLoading={isExportingFhir}
                                      loadingText="Exportando…"
                                      onClick={() => handleExportFhir(p.id)}
                                    >
                                      <FileCode2 className="w-4 h-4 mr-1.5" />
                                      Exportar FHIR
                                    </Button>
                                  </ButtonGroup>
                                )
                              ) : (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleAbrirParecer(p.id)}
                                  className={isStackedScale ? 'w-full sm:w-auto justify-center whitespace-normal' : ''}
                                >
                                  <Edit3 className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                                  <span>Editar Rascunho</span>
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Panel>
              );
            })()}

            {/* MODO B: EDITOR DAS SEIS PARTES */}
            {activeView === 'editor' && (
              <div className="space-y-6">
                {/* Barra de controle do editor */}
                <div className={`flex flex-col ${isStackedScale ? '' : 'sm:flex-row sm:items-center'} justify-between gap-3 bg-white p-4 rounded-xl border border-[#C5D3E6] shadow-sm`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveView('list')}
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                      <span>Voltar à Lista</span>
                    </Button>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#1F4687]">
                        {isEmitido ? 'Visualização de Parecer Emitido' : 'Editor de Rascunho'}
                      </span>
                      {isEmitido ? (
                        <span className="a11y-status-emitido inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-[#E6F4EA] text-[#137333] border border-[#CEEAD6] shadow-xs">
                          <span className="relative flex h-2 w-2" aria-hidden="true">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34A853] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1E8E3E]"></span>
                          </span>
                          <ShieldCheck className="w-3.5 h-3.5 text-[#137333]" aria-hidden="true" />
                          <span>Emitido Oficial</span>
                        </span>
                      ) : (
                        <span className="a11y-status-rascunho inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-[#FEF7E0] text-[#854D0E] border border-[#FEEFC3] shadow-xs">
                          <span className="relative flex h-2 w-2" aria-hidden="true">
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F9AB00]"></span>
                          </span>
                          <Edit3 className="w-3.5 h-3.5 text-[#854D0E]" aria-hidden="true" />
                          <span>Rascunho</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={`flex flex-wrap items-center gap-2 ${isStackedScale ? 'w-full' : ''}`}>
                    {isEmitido ? (
                      currentParecerId && (
                        isStackedScale ? (
                          <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2 w-full`}>
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isDownloading}
                              onClick={() => handleDownloadPdf(currentParecerId)}
                              className="w-full justify-center whitespace-normal text-center bg-[#1F5E4B] hover:bg-[#164336]"
                            >
                              <Download className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                              <span>Baixar PDF Oficial</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isExportingFhir}
                              isLoading={isExportingFhir}
                              loadingText="Exportando…"
                              onClick={() => handleExportFhir(currentParecerId)}
                              className="w-full justify-center whitespace-normal text-center"
                            >
                              <FileCode2 className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                              <span>Exportar FHIR</span>
                            </Button>
                          </div>
                        ) : (
                          <ButtonGroup>
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isDownloading}
                              onClick={() => handleDownloadPdf(currentParecerId)}
                              className="bg-[#1F5E4B] hover:bg-[#164336]"
                            >
                              <Download className="w-4 h-4 mr-1.5" />
                              Baixar PDF Oficial
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isExportingFhir}
                              isLoading={isExportingFhir}
                              loadingText="Exportando…"
                              onClick={() => handleExportFhir(currentParecerId)}
                            >
                              <FileCode2 className="w-4 h-4 mr-1.5" />
                              Exportar FHIR
                            </Button>
                          </ButtonGroup>
                        )
                      )
                    ) : (
                      <div className={isStackedScale ? `grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2 w-full` : 'flex flex-wrap items-center gap-2'}>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isSaving}
                          onClick={handleSalvarRascunho}
                          className={isStackedScale ? 'w-full justify-center whitespace-normal text-center' : ''}
                        >
                          <Save className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                          <span>Salvar Rascunho</span>
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isSaving}
                          onClick={async () => {
                            // Salva o rascunho primeiro caso seja novo, depois abre modal
                            if (!currentParecerId) {
                              await handleSalvarRascunho();
                            }
                            setConfirmModalOpen(true);
                          }}
                          className={`${isStackedScale ? 'w-full justify-center whitespace-normal text-center ' : ''}bg-[#1F5E4B] hover:bg-[#164336]`}
                        >
                          <Send className="w-4 h-4 mr-1.5 shrink-0" aria-hidden="true" />
                          <span>Emitir Parecer...</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {isEmitido && (
                  <div className="p-4 bg-[#D5EBE3]/50 border border-[#9CCBB9] rounded-lg text-[#1F5E4B] text-[13px] flex items-center space-x-2">
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <span>
                      Este documento foi emitido oficialmente em{' '}
                      <strong>{formatDateTimeBR(form.data_emissao)}</strong> e encontra-se preservado e imutável.
                      Para retificar conclusões, redija um novo parecer para a criança.
                    </span>
                  </div>
                )}

                {/* Exibição especial para documento legado se houver */}
                {form.corpo_texto && (
                  <Panel title="Conteúdo Legado Preservado">
                    <div className="p-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[14px] text-[#334155] whitespace-pre-wrap leading-relaxed">
                      {form.corpo_texto}
                    </div>
                  </Panel>
                )}

                {/* AS SEIS PARTES ESTRUTURADAS */}
                <div className="space-y-5">
                  {!isEmitido && (
                    <p className="text-[12px] text-[#465A78]">
                      Campos marcados com <span className="font-bold text-[#7A2E2E]">*</span> são obrigatórios para emissão.
                    </p>
                  )}
                  {/* PARTE 1: IDENTIFICAÇÃO ESCOLAR E FINALIDADE */}
                  <Panel title="Parte 1: Identificação Escolar, Encaminhamento e Finalidade do Documento">
                    <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4`}>
                      <div>
                        <label htmlFor="par-escola" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Escola da Criança <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                        </label>
                        <input
                          id="par-escola"
                          type="text"
                          disabled={isEmitido}
                          placeholder="Ex: Escola Municipal de Educação Infantil..."
                          value={form.escola || ''}
                          onChange={(e) => setForm({ ...form, escola: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                        <p className="text-[12px] text-[#465A78] mt-1">Deixe em branco se não aplicável.</p>
                      </div>

                      <div>
                        <label htmlFor="par-serie" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Série / Ano Escolar <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                        </label>
                        <input
                          id="par-serie"
                          type="text"
                          disabled={isEmitido}
                          placeholder="Ex: 1º Ano, Maternal..."
                          value={form.serie || ''}
                          onChange={(e) => setForm({ ...form, serie: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                        <p className="text-[12px] text-[#465A78] mt-1">Deixe em branco se não aplicável.</p>
                      </div>

                      <div>
                        <label htmlFor="par-tipo-finalidade" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Tipo de Finalidade / Fluxo de Rede <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                        </label>
                        <select
                          id="par-tipo-finalidade"
                          disabled={isEmitido}
                          value={form.tipo_finalidade || ''}
                          onChange={(e) => setForm({ ...form, tipo_finalidade: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        >
                          <option value="">Selecione (opcional)…</option>
                          {FINALIDADE_PARECER_OPCOES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="par-unidade-saude" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Unidade de Saúde de Origem ou Destino (UBS/APS) <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                        </label>
                        <input
                          id="par-unidade-saude"
                          type="text"
                          disabled={isEmitido}
                          placeholder="Ex: UBS Vila Mariana — Equipe 02"
                          value={form.unidade_saude_referencia || ''}
                          onChange={(e) => setForm({ ...form, unidade_saude_referencia: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                      </div>

                      <div className={isSingleColForm ? '' : 'md:col-span-2'}>
                        <label htmlFor="par-finalidade" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Finalidade do Parecer <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                        </label>
                        <textarea
                          id="par-finalidade"
                          rows={2}
                          aria-required="true"
                          disabled={isEmitido}
                          placeholder="Ex: Contrarreferência à UBS/APS ou encaminhamento..."
                          value={form.finalidade || ''}
                          onChange={(e) => setForm({ ...form, finalidade: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                        <p className="text-[12px] text-[#465A78] mt-1">
                          Descreva objetivamente o destino e motivo do parecer (ex.: contrarreferência à UBS/APS ou adaptações pedagógicas).
                        </p>
                      </div>
                    </div>
                  </Panel>

                  {/* PARTE 2: HISTÓRIA CLÍNICA E DO DESENVOLVIMENTO */}
                  <Panel title="Parte 2: História Clínica e do Desenvolvimento (Opcional)">
                    <label htmlFor="par-historico" className="block text-[12px] text-[#465A78] font-normal mb-2">
                      Descreva a queixa e evolução fonoaudiológica, marcos de fala/linguagem, marcha, controle esfincteriano, história gestacional/perinatal, antecedentes familiares e tratamentos prévios. Deixe em branco se não aplicável.
                    </label>
                    <textarea
                      id="par-historico"
                      rows={5}
                      disabled={isEmitido}
                      placeholder="Redija os achados do desenvolvimento..."
                      value={form.historico_desenvolvimento || ''}
                      onChange={(e) => setForm({ ...form, historico_desenvolvimento: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                    />
                  </Panel>

                  {/* PARTE 3: EXAME DO ESTADO MENTAL INFANTIL */}
                  <Panel title="Parte 3: Exame do Estado Mental Infantil (Opcional)">
                    <label htmlFor="par-exame" className="block text-[12px] text-[#465A78] font-normal mb-2">
                      Observações de aparência, contato visual, interação social, linguagem receptiva/expressiva, humor, afeto, psicomotricidade, atenção, pensamento e brincar lúdico. Deixe em branco se não aplicável.
                    </label>
                    <textarea
                      id="par-exame"
                      rows={5}
                      disabled={isEmitido}
                      placeholder="Redija as observações comportamentais..."
                      value={form.exame_estado_mental || ''}
                      onChange={(e) => setForm({ ...form, exame_estado_mental: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                    />
                  </Panel>

                  {/* PARTE 4: HIPÓTESE DIAGNÓSTICA E CID */}
                  <Panel title="Parte 4: Hipótese Diagnóstica e Identificação CID">
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="par-hipotese" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Hipótese Clínica Descritiva <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                        </label>
                        <textarea
                          id="par-hipotese"
                          rows={3}
                          aria-required="true"
                          disabled={isEmitido}
                          placeholder="Ex: Transtorno fonológico com trocas articulatórias..."
                          value={form.hipotese_diagnostica || ''}
                          onChange={(e) => setForm({ ...form, hipotese_diagnostica: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                      </div>

                      {/* Controle Condicional de CID */}
                      <div className="p-4 bg-[#F8FAFC] border border-[#6B84A6] rounded-lg space-y-3">
                        <label className="flex items-center space-x-2 text-[14px] font-semibold text-[#1E293B] cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isEmitido}
                            checked={form.hasCid}
                            onChange={(e) => setForm({ ...form, hasCid: e.target.checked })}
                            className="w-4 h-4 text-[#2B5FAE] rounded"
                          />
                          <span>Incluir código CID (CID-10 ou CID-11) neste documento</span>
                        </label>

                        {form.hasCid && (
                          <div className={`${isSingleColForm ? 'pl-2' : 'pl-6'} space-y-4 pt-2 border-t border-[#E2E8F0]`}>
                            <div className="a11y-alert-warning p-3 bg-[#FFF3D6] border border-[#F5E0A9] rounded text-[13px] text-[#7A5B04]">
                              <strong>Exigência Legal (LGPD/Ética Médica):</strong> A inclusão de código CID requer expressamente o consentimento do responsável legal da criança.
                            </div>

                            <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'} gap-3`}>
                              <div>
                                <label htmlFor="par-cid-class" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                                  Classificação <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                                </label>
                                <select
                                  id="par-cid-class"
                                  aria-required="true"
                                  disabled={isEmitido}
                                  value={form.cid_classificacao || 'CID-10'}
                                  onChange={(e) => setForm({ ...form, cid_classificacao: e.target.value as any })}
                                  className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                                >
                                  <option value="CID-10">CID-10</option>
                                  <option value="CID-11">CID-11</option>
                                </select>
                              </div>

                              <div>
                                <label htmlFor="par-cid-codigo" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                                  Código CID <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                                </label>
                                <input
                                  id="par-cid-codigo"
                                  type="text"
                                  aria-required="true"
                                  disabled={isEmitido}
                                  placeholder="Ex: F80.0"
                                  value={form.cid_codigo || ''}
                                  onChange={(e) => setForm({ ...form, cid_codigo: e.target.value })}
                                  className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                                />
                                <p className="text-[12px] text-[#465A78] mt-1">Informe o código da classificação (ex.: F80.0, 6A01.0).</p>
                              </div>

                              <div>
                                <label htmlFor="par-auth-data" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                                  Data da Autorização <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                                </label>
                                <input
                                  id="par-auth-data"
                                  type="date"
                                  aria-required="true"
                                  disabled={isEmitido}
                                  value={form.autorizacao_data || ''}
                                  onChange={(e) => setForm({ ...form, autorizacao_data: e.target.value })}
                                  className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                                />
                              </div>
                            </div>

                            <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-3`}>
                              <div>
                                <label htmlFor="par-auth-resp" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                                  Responsável que Autorizou <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                                </label>
                                <select
                                  id="par-auth-resp"
                                  aria-required="true"
                                  disabled={isEmitido}
                                  value={form.autorizacao_responsavel_id || ''}
                                  onChange={(e) => {
                                    const respId = e.target.value;
                                    const resp = patientDetail?.responsaveis?.find((r) => r.id === respId);
                                    setForm({
                                      ...form,
                                      autorizacao_responsavel_id: respId,
                                      autorizacao_responsavel_nome: resp ? resp.nome_completo : '',
                                    });
                                  }}
                                  className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                                >
                                  <option value="">Selecione o responsável cadastrado...</option>
                                  {patientDetail?.responsaveis?.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.nome_completo} ({r.parentesco})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label htmlFor="par-auth-forma" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                                  Forma de Autorização <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                                </label>
                                <input
                                  id="par-auth-forma"
                                  type="text"
                                  aria-required="true"
                                  disabled={isEmitido}
                                  placeholder="Ex: Termo assinado presencialmente"
                                  value={form.autorizacao_forma || ''}
                                  onChange={(e) => setForm({ ...form, autorizacao_forma: e.target.value })}
                                  className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                                />
                                <p className="text-[12px] text-[#465A78] mt-1">Descreva o meio da autorização (ex.: termo presencial ou assinatura digital).</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Panel>

                  {/* PARTE 5: CONDUTA E RECOMENDAÇÕES */}
                  <Panel title="Parte 5: Conduta e Recomendações (Opcional)">
                    <label htmlFor="par-conduta" className="block text-[12px] text-[#465A78] font-normal mb-2">
                      Orientações aos pais, recomendações à escola (adaptações em sala de aula), proposta de intervenção fonoaudiológica e encaminhamentos a outros profissionais. Deixe em branco se não aplicável.
                    </label>
                    <textarea
                      id="par-conduta"
                      rows={5}
                      disabled={isEmitido}
                      placeholder="Redija as recomendações terapêuticas e educacionais..."
                      value={form.conduta_recomendacoes || ''}
                      onChange={(e) => setForm({ ...form, conduta_recomendacoes: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                    />
                  </Panel>

                  {/* PARTE 6: AUTENTICAÇÃO PROFISSIONAL */}
                  <Panel title="Parte 6: Autenticação Profissional para Emissão">
                    <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'} gap-4`}>
                      <div>
                        <label htmlFor="par-nome-prof" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Nome da Profissional <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                        </label>
                        <input
                          id="par-nome-prof"
                          type="text"
                          aria-required="true"
                          disabled={isEmitido}
                          value={form.nome_profissional || ''}
                          onChange={(e) => setForm({ ...form, nome_profissional: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                      </div>

                      <div>
                        <label htmlFor="par-reg-prof" className="block text-[13px] font-semibold text-[#1E293B] mb-1">
                          Conselho / Registro <span className="text-[#C93B2B]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
                        </label>
                        <input
                          id="par-reg-prof"
                          type="text"
                          aria-required="true"
                          disabled={isEmitido}
                          placeholder="Ex: CRFa 2-12345"
                          value={form.registro_profissional || ''}
                          onChange={(e) => setForm({ ...form, registro_profissional: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                        />
                        <p className="text-[12px] text-[#465A78] mt-1">Informe a sigla do conselho e número (ex.: CRFa 2-12345).</p>
                      </div>

                      <div>
                        <CityCombobox
                          label="Local da Emissão"
                          required
                          disabled={isEmitido}
                          value={form.local_emissao || ''}
                          mode="cidade_uf"
                          placeholder="Pesquise ou digite a cidade e UF..."
                          onChange={(val) => setForm({ ...form, local_emissao: val })}
                        />
                      </div>
                    </div>

                    {/* Checkbox para CRM/RQE médicos condicionais */}
                    <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
                      <label className="flex items-center space-x-2 text-[13px] font-medium text-[#475569] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isEmitido}
                          checked={form.hasCrmRqe}
                          onChange={(e) => setForm({ ...form, hasCrmRqe: e.target.checked })}
                          className="w-4 h-4 text-[#2B5FAE] rounded"
                        />
                        <span>Habilitação médica aplicável (informar CRM / RQE)</span>
                      </label>

                      {form.hasCrmRqe && (
                        <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4 mt-3 ${isSingleColForm ? 'pl-2' : 'pl-6'}`}>
                          <div>
                            <label htmlFor="par-crm" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                              Número do CRM
                            </label>
                            <input
                              id="par-crm"
                              type="text"
                              disabled={isEmitido}
                              placeholder="Ex: 123456/SP"
                              value={form.crm || ''}
                              onChange={(e) => setForm({ ...form, crm: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                            />
                            <p className="text-[12px] text-[#465A78] mt-1">Formato esperado: número/UF (ex.: 123456/SP).</p>
                          </div>

                          <div>
                            <label htmlFor="par-rqe" className="block text-[12px] font-semibold text-[#1E293B] mb-1">
                              Número do RQE
                            </label>
                            <input
                              id="par-rqe"
                              type="text"
                              disabled={isEmitido}
                              placeholder="Ex: 65432"
                              value={form.rqe || ''}
                              onChange={(e) => setForm({ ...form, rqe: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-[#6B84A6] rounded-lg text-[14px] text-[#1B2A41] disabled:bg-[#F1F5F9]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </Panel>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL DE CONFERÊNCIA E EMISSÃO DO PARECER */}
      <Modal
        isOpen={confirmModalOpen}
        title="Conferência de Identificação para Emissão"
        onClose={() => setConfirmModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="p-3 bg-[#E8EEF6] border border-[#C5D3E6] rounded-lg text-[13px] text-[#1F4687]">
            <strong>Atenção:</strong> Revise com cuidado os dados abaixo antes de emitir. Após a emissão, o documento
            torna-se imutável e a fotografia dos dados cadastrais é gravada de forma definitiva.
          </div>

          <div className="bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0] space-y-2 text-[13px]">
            <p><strong>Paciente:</strong> {patientDetail?.nome_completo}</p>
            <p>
              <strong>Data de Nascimento:</strong> {formatDateBR(patientDetail?.data_nascimento)}
              {patientDetail?.data_nascimento && ` (${calculateAge(patientDetail.data_nascimento)})`}
            </p>
            <p>
              <strong>Responsáveis:</strong>{' '}
              {patientDetail?.responsaveis?.map((r) => `${r.nome_completo} (${r.parentesco})`).join(', ') || 'Nenhum responsável registrado'}
            </p>
            <p><strong>Escola / Série:</strong> {form.escola || 'Não informado'} — {form.serie || 'Não informado'}</p>
            {form.tipo_finalidade && (
              <p><strong>Tipo de Finalidade:</strong> {form.tipo_finalidade}</p>
            )}
            {form.unidade_saude_referencia && (
              <p><strong>Unidade de Saúde (Origem/Destino):</strong> {form.unidade_saude_referencia}</p>
            )}
            <p><strong>Finalidade:</strong> {form.finalidade || 'Não informada'}</p>
            <p>
              <strong>Código Diagnóstico (CID):</strong>{' '}
              {form.hasCid && form.cid_codigo ? (
                <span className="text-[#1F5E4B] font-semibold">
                  {form.cid_classificacao} - {form.cid_codigo} (Autorizado por: {form.autorizacao_responsavel_nome})
                </span>
              ) : (
                <span className="text-[#465A78]">Nenhum código CID incluído</span>
              )}
            </p>
            <p>
              <strong>Profissional Emissora:</strong> {form.nome_profissional} ({form.registro_profissional || 'Não informado'})
            </p>
            <p>
              <strong>Data e Horário Oficial de Emissão:</strong> Hoje, {formatDateTimeBR(new Date().toISOString())}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <Button
              variant="secondary"
              onClick={() => setConfirmModalOpen(false)}
              disabled={isSaving}
              className={isSingleColForm ? 'w-full justify-center' : ''}
            >
              Cancelar e Revisar
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmarEmissao}
              disabled={isSaving}
              className={`${isSingleColForm ? 'w-full justify-center ' : ''}bg-[#1F5E4B] hover:bg-[#164336]`}
            >
              {isSaving ? 'Emitindo...' : 'Confirmar e Emitir Parecer Oficial'}
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
};
