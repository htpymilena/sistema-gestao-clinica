import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Search,
  PlusCircle,
  Save,
  Activity,
  Sparkles,
  ClipboardList,
  History,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Panel } from '../components/ui/Panel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import {
  getProntuario,
  saveAnamnese,
  createEvolucaoSessao,
  type ProntuarioPaciente,
  type AnamneseData,
  type SessaoProntuario,
  type TipoEvolucao,
} from '../api/clinico';
import { fetchPacientesList, type PacienteListItem } from '../api/pacientes';
import { useAccessibility } from '../hooks/useAccessibility';
import { useIsCompactViewport } from '../hooks/useIsCompactViewport';
import { formatDateBR, formatDateTimeBR, calculateAge } from '../utils/masks';

export interface ProntuarioProps {
  initialPatientId?: string | null;
  initialSessionId?: string | null;
  onNavigate?: (section: string) => void;
  onOpenParecer?: (patientId: string) => void;
}

export const Prontuario: React.FC<ProntuarioProps> = ({
  initialPatientId = null,
  initialSessionId = null,
  onNavigate,
  onOpenParecer,
}) => {
  const { preferences } = useAccessibility();
  const isCompactViewport = useIsCompactViewport(1023);
  const isStackedScale = preferences.fontScale >= 150 || isCompactViewport;
  const isSingleColForm = preferences.fontScale >= 200 || isCompactViewport;
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(initialPatientId);
  const [activeTab, setActiveTab] = useState<'anamnese' | 'sessoes'>(
    initialSessionId ? 'sessoes' : 'anamnese'
  );

  // Estados de dados do prontuário
  const [prontuario, setProntuario] = useState<ProntuarioPaciente | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Estados da seleção de paciente (quando nenhum paciente está ativo)
  const [pacientesList, setPacientesList] = useState<PacienteListItem[]>([]);
  const [buscaPaciente, setBuscaPaciente] = useState<string>('');
  const [loadingPacientes, setLoadingPacientes] = useState<boolean>(false);

  // Formulário da Anamnese
  const [anamneseForm, setAnamneseForm] = useState<AnamneseData>({
    escolaridade: '',
    tipo_parto: '',
    intercorrencias: '',
    seletividade_alimentar: '',
    dificuldade_rotina: '',
    sensibilidade_etiquetas: '',
    historico_familiar: '',
    adesao_regras: '',
    idade_gestacional: null,
    peso_nascer: null,
    apgar_1min: null,
    apgar_5min: null,
    rede_apoio_familiar: '',
    acesso_servicos_saude: '',
    ubs_referencia: '',
    observacao: '',
  });
  const [isSavingAnamnese, setIsSavingAnamnese] = useState<boolean>(false);

  // Modal / Formulário de Evolução Clínica
  const [evolucaoModalOpen, setEvolucaoModalOpen] = useState<boolean>(false);
  const [sessaoAlvo, setSessaoAlvo] = useState<SessaoProntuario | null>(null);
  const [tipoEvolucao, setTipoEvolucao] = useState<TipoEvolucao>('Avaliativa');
  const [textoEvolucao, setTextoEvolucao] = useState<string>('');
  const [isSavingEvolucao, setIsSavingEvolucao] = useState<boolean>(false);
  const [evolucaoError, setEvolucaoError] = useState<string | null>(null);

  // Carrega lista de pacientes para seletor
  const carregarListaPacientes = useCallback(async () => {
    try {
      setLoadingPacientes(true);
      const data = await fetchPacientesList('ativos', buscaPaciente);
      setPacientesList(data);
    } catch {
      // Ignora erro suave
    } finally {
      setLoadingPacientes(false);
    }
  }, [buscaPaciente]);

  useEffect(() => {
    if (!selectedPatientId) {
      carregarListaPacientes();
    }
  }, [selectedPatientId, carregarListaPacientes]);

  // Carrega os dados do prontuário do paciente selecionado
  const carregarProntuario = useCallback(async (pacienteId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getProntuario(pacienteId);
      setProntuario(data);

      if (data.anamnese) {
        setAnamneseForm({
          escolaridade: data.anamnese.escolaridade || '',
          tipo_parto: data.anamnese.tipo_parto || '',
          intercorrencias: data.anamnese.intercorrencias || '',
          seletividade_alimentar: data.anamnese.seletividade_alimentar || '',
          dificuldade_rotina: data.anamnese.dificuldade_rotina || '',
          sensibilidade_etiquetas: data.anamnese.sensibilidade_etiquetas || '',
          historico_familiar: data.anamnese.historico_familiar || '',
          adesao_regras: data.anamnese.adesao_regras || '',
          idade_gestacional: data.anamnese.idade_gestacional ?? null,
          peso_nascer: data.anamnese.peso_nascer ?? null,
          apgar_1min: data.anamnese.apgar_1min ?? null,
          apgar_5min: data.anamnese.apgar_5min ?? null,
          rede_apoio_familiar: data.anamnese.rede_apoio_familiar || '',
          acesso_servicos_saude: data.anamnese.acesso_servicos_saude || '',
          ubs_referencia: data.anamnese.ubs_referencia || '',
          observacao: data.anamnese.observacao || '',
        });
      } else {
        setAnamneseForm({
          escolaridade: '',
          tipo_parto: '',
          intercorrencias: '',
          seletividade_alimentar: '',
          dificuldade_rotina: '',
          sensibilidade_etiquetas: '',
          historico_familiar: '',
          adesao_regras: '',
          idade_gestacional: null,
          peso_nascer: null,
          apgar_1min: null,
          apgar_5min: null,
          rede_apoio_familiar: '',
          acesso_servicos_saude: '',
          ubs_referencia: '',
          observacao: '',
        });
      }

      // Se havia uma sessão inicial passada pela agenda, abre o modal ou posiciona
      if (initialSessionId) {
        const sessao = data.sessoes.find((s) => s.id === initialSessionId);
        if (sessao && sessao.status === 'Realizada' && !sessao.evolucao) {
          setSessaoAlvo(sessao);
          setEvolucaoModalOpen(true);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Falha ao carregar o prontuário do paciente.');
    } finally {
      setIsLoading(false);
    }
  }, [initialSessionId]);

  useEffect(() => {
    if (selectedPatientId) {
      carregarProntuario(selectedPatientId);
    }
  }, [selectedPatientId, carregarProntuario]);

  // Salvar Anamnese
  const handleSaveAnamnese = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;

    try {
      setIsSavingAnamnese(true);
      setError(null);
      setSuccessMsg(null);
      const payload: Partial<AnamneseData> = {
        ...anamneseForm,
        ubs_referencia: anamneseForm.ubs_referencia?.trim() || null,
        rede_apoio_familiar: anamneseForm.rede_apoio_familiar?.trim() || null,
        acesso_servicos_saude: anamneseForm.acesso_servicos_saude?.trim() || null,
      };
      const updated = await saveAnamnese(selectedPatientId, payload);
      setSuccessMsg('Anamnese clínica salva com sucesso!');
      if (prontuario) {
        setProntuario({
          ...prontuario,
          anamnese: updated,
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Erro ao salvar anamnese.');
    } finally {
      setIsSavingAnamnese(false);
    }
  };

  // Abrir modal de evolução para uma sessão
  const handleOpenEvolucaoModal = (sessao: SessaoProntuario) => {
    setSessaoAlvo(sessao);
    setTipoEvolucao('Avaliativa');
    setTextoEvolucao('');
    setEvolucaoError(null);
    setEvolucaoModalOpen(true);
  };

  // Salvar Evolução da Sessão
  const handleSaveEvolucao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !sessaoAlvo) return;

    if (!textoEvolucao.trim()) {
      setEvolucaoError('Por favor, informe o texto descritivo da evolução.');
      return;
    }

    try {
      setIsSavingEvolucao(true);
      setEvolucaoError(null);
      await createEvolucaoSessao(selectedPatientId, sessaoAlvo.id, {
        tipo: tipoEvolucao,
        texto_livre: textoEvolucao.trim(),
      });
      setSuccessMsg('Evolução clínica registrada com sucesso!');
      setEvolucaoModalOpen(false);
      setSessaoAlvo(null);
      // Recarrega prontuário para atualizar a lista
      await carregarProntuario(selectedPatientId);
    } catch (err: any) {
      setEvolucaoError(err?.message || 'Erro ao registrar evolução clínica.');
    } finally {
      setIsSavingEvolucao(false);
    }
  };

  // Render: Seletor de Paciente (quando nenhum está selecionado)
  if (!selectedPatientId) {
    return (
      <AppLayout
        breadcrumbs={['Início', 'Prontuário']}
        title="Prontuário Clínico"
        activeSection="prontuario"
        onNavigate={onNavigate}
      >
        <div className="max-w-4xl mx-auto space-y-6">
          <Panel title="Seleção de Paciente para Atendimento">
            <div className="space-y-4">
              <p className="text-[14px] text-[#465A78]">
                Selecione o paciente abaixo para acessar o prontuário eletrônico completo, anamnese e histórico de evoluções clínicas.
              </p>

              {/* Barra de Busca */}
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

              {/* Lista de Pacientes */}
              {loadingPacientes ? (
                <div role="status" aria-live="polite" className="py-12 text-center text-[#465A78]">
                  <div className="w-8 h-8 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-3" aria-hidden="true"></div>
                  <p className="text-[14px]">Carregando pacientes…</p>
                </div>
              ) : pacientesList.length === 0 ? (
                <div className="py-10 text-center bg-white rounded-lg border border-[#C5D3E6]/60 p-6 space-y-2">
                  <User className="w-10 h-10 text-[#465A78] mx-auto" aria-hidden="true" />
                  <p className="text-[15px] font-semibold text-[#1B2A41]">Nenhum paciente encontrado</p>
                  <p className="text-[13px] text-[#465A78]">Verifique o termo pesquisado ou cadastre um novo paciente.</p>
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
                          onClick={() => setSelectedPatientId(p.id)}
                          aria-label={`Abrir prontuário de ${p.nome_completo}`}
                          className="shrink-0"
                        >
                          <ClipboardList className="w-4 h-4 mr-1.5" aria-hidden="true" />
                          Abrir Prontuário
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Panel>
        </div>
      </AppLayout>
    );
  }

  if (isLoading) {
    return (
      <AppLayout
        breadcrumbs={['Início', 'Prontuário']}
        title="Prontuário Clínico Eletrônico"
        activeSection="prontuario"
        onNavigate={onNavigate}
      >
        <div role="status" aria-live="polite" className="py-24 text-center text-[#465A78]">
          <div className="w-10 h-10 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-4" aria-hidden="true"></div>
          <p className="text-[15px] font-medium">Carregando prontuário clínico…</p>
        </div>
      </AppLayout>
    );
  }

  // Render: Tela Principal do Prontuário
  return (
    <AppLayout
      breadcrumbs={['Início', 'Prontuário', prontuario?.nome || 'Paciente']}
      title="Prontuário Clínico Eletrônico"
      activeSection="prontuario"
      onNavigate={onNavigate}
    >
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Cabeçalho do Paciente */}
        <div className="a11y-dark-surface bg-[#1E3A66] text-white p-5 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-full bg-[#2B5FAE] flex items-center justify-center text-white font-bold text-[18px] shadow-inner shrink-0" aria-hidden="true">
              {prontuario?.nome ? prontuario.nome.slice(0, 2).toUpperCase() : <User className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[20px] font-bold text-white tracking-wide">
                  {prontuario?.nome || 'Carregando…'}
                </h2>
                <Badge variant={prontuario?.status ? 'ativo' : 'inativo'}>
                  {prontuario?.status ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>
              <p className="text-[13px] text-[#D6E4F7] mt-0.5">
                Data de Nascimento: <strong>{formatDateBR(prontuario?.data_nascimento)}</strong>
                {prontuario?.data_nascimento && ` (${calculateAge(prontuario.data_nascimento)})`}
                {prontuario?.sexo && ` · Sexo: ${prontuario.sexo}`}
                {prontuario?.cpf && ` · CPF: ${prontuario.cpf}`}
                {prontuario?.cns && ` · CNS: ${prontuario.cns}`}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 self-start md:self-auto">
            {onOpenParecer && selectedPatientId && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpenParecer(selectedPatientId)}
                className="bg-[#D6E4F7] text-[#1F4687] hover:bg-white"
              >
                <FileText className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Pareceres
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedPatientId(null);
                setProntuario(null);
              }}
              className="bg-[#D6E4F7] text-[#1F4687] hover:bg-white"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Trocar Paciente
            </Button>
          </div>
        </div>

        {/* Notificações e Feedback */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            className="a11y-alert-error p-4 bg-[#FBEAE8] border border-[#F5C2BC] rounded-lg text-[#C93B2B] text-[14px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center space-x-2 min-w-0">
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Fechar mensagem de erro"
              className="p-1 rounded hover:opacity-75 shrink-0 cursor-pointer"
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
              className="p-1 rounded hover:opacity-75 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Alerta de Sessão Ativa vinda da Agenda */}
        {initialSessionId && (
          <div role="status" className="a11y-alert-info p-3.5 bg-[#D6E4F7]/80 border border-[#2B5FAE] rounded-lg flex items-center justify-between text-[#1F4687] text-[13px]">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-[#2B5FAE] shrink-0" aria-hidden="true" />
              <span>
                Você abriu este prontuário a partir de uma sessão na Agenda. Verifique as abas abaixo para atualizar a Anamnese ou registrar a Evolução Clínica.
              </span>
            </div>
          </div>
        )}

        {/* Navegação por Abas */}
        <div role="tablist" aria-label="Seções do prontuário" className="flex flex-wrap border-b border-[#C5D3E6] gap-2">
          <button
            type="button"
            id="tab-anamnese"
            role="tab"
            aria-selected={activeTab === 'anamnese'}
            aria-controls="panel-anamnese"
            onClick={() => setActiveTab('anamnese')}
            className={`px-5 py-3 font-semibold text-[14px] border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'anamnese'
                ? 'border-[#2B5FAE] text-[#1F4687] bg-[#DDE8F6]/40'
                : 'border-transparent text-[#465A78] hover:text-[#1F4687]'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Anamnese Clínica</span>
          </button>

          <button
            type="button"
            id="tab-sessoes"
            role="tab"
            aria-selected={activeTab === 'sessoes'}
            aria-controls="panel-sessoes"
            onClick={() => setActiveTab('sessoes')}
            className={`px-5 py-3 font-semibold text-[14px] border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'sessoes'
                ? 'border-[#2B5FAE] text-[#1F4687] bg-[#DDE8F6]/40'
                : 'border-transparent text-[#465A78] hover:text-[#1F4687]'
            }`}
          >
            <History className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sessões & Evoluções ({prontuario?.sessoes?.length || 0})</span>
          </button>
        </div>

        {/* Conteúdo: ABA 1 - ANAMNESE */}
        {activeTab === 'anamnese' && (
          <div id="panel-anamnese" role="tabpanel" aria-labelledby="tab-anamnese">
          <Panel
            title="Registro de Anamnese Clínica (RF07)"
            headerActions={
              prontuario?.anamnese?.data_ultima_atualizacao && (
                <span className="text-[12px] text-[#465A78] font-normal">
                  Última atualização: {formatDateTimeBR(prontuario.anamnese.data_ultima_atualizacao)}
                </span>
              )
            }
          >
            <form onSubmit={handleSaveAnamnese} className="space-y-5">
              {!prontuario?.anamnese && (
                <div className="a11y-alert-info p-3.5 bg-[#F1F5FB] border border-[#C5D3E6] rounded-lg text-[13px] text-[#465A78] flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-[#2B5FAE] shrink-0" aria-hidden="true" />
                  <span>
                    Nenhuma anamnese registrada para esta criança. Preencha os campos abaixo e salve para criar o registro clínico inicial.
                  </span>
                </div>
              )}

              <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4`}>
                {/* 1. Escolaridade */}
                <div>
                  <label htmlFor="anam-escolaridade" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    1. Escolaridade e Instituição
                  </label>
                  <textarea
                    id="anam-escolaridade"
                    rows={2}
                    value={anamneseForm.escolaridade || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, escolaridade: e.target.value })}
                    placeholder="Ex: Educação Infantil II, período matutino..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 2. Tipo de Parto */}
                <div>
                  <label htmlFor="anam-tipo-parto" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    2. Tipo de Parto e Gestação
                  </label>
                  <textarea
                    id="anam-tipo-parto"
                    rows={2}
                    value={anamneseForm.tipo_parto || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, tipo_parto: e.target.value })}
                    placeholder="Ex: Parto cesárea com 38 semanas..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 3. Intercorrências */}
                <div>
                  <label htmlFor="anam-intercorrencias" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    3. Intercorrências Médicas e Perinatais
                  </label>
                  <textarea
                    id="anam-intercorrencias"
                    rows={2}
                    value={anamneseForm.intercorrencias || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, intercorrencias: e.target.value })}
                    placeholder="Ex: Episódios de otite de repetição aos 2 anos, refluxo..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 4. Seletividade Alimentar */}
                <div>
                  <label htmlFor="anam-seletividade" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    4. Seletividade Alimentar e Mastigação
                  </label>
                  <textarea
                    id="anam-seletividade"
                    rows={2}
                    value={anamneseForm.seletividade_alimentar || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, seletividade_alimentar: e.target.value })}
                    placeholder="Ex: Rejeição a texturas pastosas..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 5. Dificuldade com Rotina */}
                <div>
                  <label htmlFor="anam-rotina" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    5. Adaptação à Rotina e Transições
                  </label>
                  <textarea
                    id="anam-rotina"
                    rows={2}
                    value={anamneseForm.dificuldade_rotina || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, dificuldade_rotina: e.target.value })}
                    placeholder="Ex: Desorganização em mudanças de ambiente..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 6. Sensibilidade a Etiquetas */}
                <div>
                  <label htmlFor="anam-sensibilidade" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    6. Sensibilidade Tátil / Etiquetas / Sons
                  </label>
                  <textarea
                    id="anam-sensibilidade"
                    rows={2}
                    value={anamneseForm.sensibilidade_etiquetas || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, sensibilidade_etiquetas: e.target.value })}
                    placeholder="Ex: Intolerância a etiquetas de roupas..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 7. Histórico Familiar */}
                <div>
                  <label htmlFor="anam-historico" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    7. Histórico Familiar de Fala e Linguagem
                  </label>
                  <textarea
                    id="anam-historico"
                    rows={2}
                    value={anamneseForm.historico_familiar || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, historico_familiar: e.target.value })}
                    placeholder="Ex: Familiar iniciou fala tardia após 3 anos..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>

                {/* 8. Adesão a Regras */}
                <div>
                  <label htmlFor="anam-regras" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                    8. Compreensão e Adesão a Regras
                  </label>
                  <textarea
                    id="anam-regras"
                    rows={2}
                    value={anamneseForm.adesao_regras || ''}
                    onChange={(e) => setAnamneseForm({ ...anamneseForm, adesao_regras: e.target.value })}
                    placeholder="Ex: Compreende comandos simples..."
                    className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                  />
                </div>
              </div>

              {/* Dados Perinatais (Referência SINASC - Opcional) */}
              <div className="p-4 bg-[#EEF3FA]/70 border border-[#C5D3E6] rounded-lg space-y-3">
                <div className="text-[13px] font-semibold text-[#1F4687] uppercase tracking-wide">
                  Dados Perinatais — Referência SINASC (Opcional)
                </div>
                <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'} gap-4`}>
                  <div>
                    <label htmlFor="anam-idade-gestacional" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Idade Gestacional (semanas)
                    </label>
                    <input
                      id="anam-idade-gestacional"
                      type="number"
                      min={20}
                      max={45}
                      placeholder="Ex: 39"
                      value={anamneseForm.idade_gestacional ?? ''}
                      onChange={(e) =>
                        setAnamneseForm({
                          ...anamneseForm,
                          idade_gestacional: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[44px] py-2 px-3 bg-[#F1F5FB] border border-[#6B84A6] rounded-lg text-[15px] text-[#1B2A41]"
                    />
                    <p className="text-[12px] text-[#465A78] mt-1">Valor esperado: 20 a 45 semanas.</p>
                  </div>

                  <div>
                    <label htmlFor="anam-peso-nascer" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Peso ao Nascer (gramas)
                    </label>
                    <input
                      id="anam-peso-nascer"
                      type="number"
                      min={200}
                      max={8000}
                      placeholder="Ex: 3250"
                      value={anamneseForm.peso_nascer ?? ''}
                      onChange={(e) =>
                        setAnamneseForm({
                          ...anamneseForm,
                          peso_nascer: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[44px] py-2 px-3 bg-[#F1F5FB] border border-[#6B84A6] rounded-lg text-[15px] text-[#1B2A41]"
                    />
                    <p className="text-[12px] text-[#465A78] mt-1">Informe em gramas (200 a 8000 g).</p>
                  </div>

                  <div>
                    <label htmlFor="anam-apgar-1" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Apgar 1º minuto (0 a 10)
                    </label>
                    <input
                      id="anam-apgar-1"
                      type="number"
                      min={0}
                      max={10}
                      placeholder="Ex: 8"
                      value={anamneseForm.apgar_1min ?? ''}
                      onChange={(e) =>
                        setAnamneseForm({
                          ...anamneseForm,
                          apgar_1min: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[44px] py-2 px-3 bg-[#F1F5FB] border border-[#6B84A6] rounded-lg text-[15px] text-[#1B2A41]"
                    />
                  </div>

                  <div>
                    <label htmlFor="anam-apgar-5" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Apgar 5º minuto (0 a 10)
                    </label>
                    <input
                      id="anam-apgar-5"
                      type="number"
                      min={0}
                      max={10}
                      placeholder="Ex: 9"
                      value={anamneseForm.apgar_5min ?? ''}
                      onChange={(e) =>
                        setAnamneseForm({
                          ...anamneseForm,
                          apgar_5min: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[44px] py-2 px-3 bg-[#F1F5FB] border border-[#6B84A6] rounded-lg text-[15px] text-[#1B2A41]"
                    />
                  </div>
                </div>
              </div>

              {/* Contexto Social e Rede de Cuidado (Determinantes Sociais da Saúde - Opcional) */}
              <div className="p-4 bg-[#EEF3FA]/70 border border-[#C5D3E6] rounded-lg space-y-3">
                <div className="text-[13px] font-semibold text-[#1F4687] uppercase tracking-wide">
                  Contexto Social e Rede de Cuidado — Determinantes Sociais da Saúde (Opcional)
                </div>
                <div className={`grid ${isSingleColForm ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4`}>
                  <div className={isSingleColForm ? '' : 'md:col-span-2'}>
                    <label htmlFor="anam-ubs" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      UBS / Unidade de APS de Referência
                    </label>
                    <input
                      id="anam-ubs"
                      type="text"
                      value={anamneseForm.ubs_referencia || ''}
                      onChange={(e) => setAnamneseForm({ ...anamneseForm, ubs_referencia: e.target.value })}
                      placeholder="Ex: UBS Jardim São Paulo"
                      className="w-full min-h-[44px] py-2 px-3 bg-[#F1F5FB] border border-[#6B84A6] rounded-lg text-[15px] text-[#1B2A41]"
                    />
                  </div>

                  <div>
                    <label htmlFor="anam-rede-apoio" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Rede de Apoio Familiar
                    </label>
                    <textarea
                      id="anam-rede-apoio"
                      rows={2}
                      value={anamneseForm.rede_apoio_familiar || ''}
                      onChange={(e) => setAnamneseForm({ ...anamneseForm, rede_apoio_familiar: e.target.value })}
                      placeholder="Ex: Cuidado compartilhado entre mãe, pai e avó materna..."
                      className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                    />
                  </div>

                  <div>
                    <label htmlFor="anam-acesso-servicos" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                      Acesso aos Serviços de Saúde
                    </label>
                    <textarea
                      id="anam-acesso-servicos"
                      rows={2}
                      value={anamneseForm.acesso_servicos_saude || ''}
                      onChange={(e) => setAnamneseForm({ ...anamneseForm, acesso_servicos_saude: e.target.value })}
                      placeholder="Ex: Acompanhamento pediátrico regular na UBS..."
                      className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                    />
                  </div>
                </div>
              </div>

              {/* Observações Complementares */}
              <div>
                <label htmlFor="anam-observacao" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                  Observações Clínicas Adicionais (Texto Livre)
                </label>
                <textarea
                  id="anam-observacao"
                  rows={3}
                  value={anamneseForm.observacao || ''}
                  onChange={(e) => setAnamneseForm({ ...anamneseForm, observacao: e.target.value })}
                  placeholder="Anotações gerais, expectativas dos pais, encaminhamentos..."
                  className="w-full p-2.5 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C5D3E6]/60">
                <span className="text-[12px] text-[#465A78]">
                  {prontuario?.anamnese?.data_registro
                    ? `Registrada inicialmente em ${formatDateTimeBR(prontuario.anamnese.data_registro)}`
                    : 'A anamnese será vinculada exclusivamente a este paciente.'}
                </span>

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSavingAnamnese}
                  loadingText="Salvando…"
                >
                  <Save className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Salvar Anamnese
                </Button>
              </div>
            </form>
          </Panel>
          </div>
        )}

        {/* Conteúdo: ABA 2 - SESSÕES & EVOLUÇÕES */}
        {activeTab === 'sessoes' && (
          <div id="panel-sessoes" role="tabpanel" aria-labelledby="tab-sessoes" className="space-y-6">
            <Panel
              title="Histórico de Sessões e Evoluções Clínicas"
              headerActions={
                <span className="text-[12px] text-[#1F4687] font-semibold">
                  Ordem Cronológica (Mais Recente Primeiro)
                </span>
              }
            >
              {prontuario?.sessoes.length === 0 ? (
                <div className="py-12 text-center text-[#465A78] space-y-2">
                  <Calendar className="w-10 h-10 text-[#A9BDD8] mx-auto" />
                  <p className="text-[15px] font-semibold text-[#1B2A41]">
                    Nenhuma sessão agendada para este paciente
                  </p>
                  <p className="text-[13px]">
                    Agende atendimentos na Agenda clínica para registrar evoluções após as consultas.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {prontuario?.sessoes.map((sessao) => {
                    const hasEvolucao = !!sessao.evolucao;
                    const isRealizada = sessao.status === 'Realizada';

                    return (
                      <div
                        key={sessao.id}
                        className={`p-4 rounded-lg border transition-all ${
                          hasEvolucao
                            ? 'bg-white border-[#C5D3E6] shadow-sm'
                            : isRealizada
                            ? 'bg-[#FDF9F2] border-[#E8D7B8]'
                            : 'bg-[#F7F9FC] border-[#C5D3E6]/60'
                        }`}
                      >
                        {/* Linha Superior: Cabeçalho da Sessão */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#C5D3E6]/50">
                          <div className="flex items-center space-x-3">
                            <Clock className="w-4 h-4 text-[#1F4687]" />
                            <span className="font-semibold text-[14px] text-[#1F4687]">
                              {formatDateTimeBR(sessao.data_hora_inicio)}
                            </span>
                            <Badge
                              variant={
                                sessao.status === 'Realizada'
                                  ? 'realizada'
                                  : sessao.status === 'Agendada'
                                  ? 'agendada'
                                  : sessao.status === 'Falta'
                                  ? 'falta'
                                  : 'cancelada'
                              }
                            >
                              {sessao.status}
                            </Badge>
                          </div>

                          <div className="text-[12px] text-[#465A78]">
                            Profissional: <strong>{sessao.doutora_nome || 'Doutora'}</strong>
                          </div>
                        </div>

                        {/* Corpo: Evolução ou Ação */}
                        <div className="pt-3">
                          {hasEvolucao ? (
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                {/* Badge de Tipo */}
                                {sessao.evolucao?.tipo === 'Avaliativa' ? (
                                  <span className="a11y-status-agendada px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D6E4F7] text-[#1F4687] border border-[#A9BDD8]">
                                    Avaliativa
                                  </span>
                                ) : sessao.evolucao?.tipo === 'Interventiva' ? (
                                  <span className="a11y-status-cancelada px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EBDCDC] text-[#7A2E2E] border border-[#CDA5A5]">
                                    Interventiva
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700 border border-gray-300">
                                    Não informado
                                  </span>
                                )}

                                <span className="text-[11px] text-[#465A78]">
                                  Registrado em {formatDateTimeBR(sessao.evolucao?.data_registro)}
                                </span>
                              </div>

                              <div className="p-3 bg-[#F7F9FC] border border-[#C5D3E6]/60 rounded-md text-[13px] text-[#1B2A41] whitespace-pre-wrap leading-relaxed">
                                {sessao.evolucao?.texto_livre}
                              </div>
                            </div>
                          ) : isRealizada ? (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center space-x-2 text-[13px] text-[#854D0E]">
                                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Sessão realizada sem evolução clínica registrada.</span>
                              </div>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleOpenEvolucaoModal(sessao)}
                                className={isSingleColForm ? 'w-full justify-center' : ''}
                              >
                                <PlusCircle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
                                <span>Registrar Evolução</span>
                              </Button>
                            </div>
                          ) : (
                            <p className="text-[12px] text-[#465A78] italic">
                              Sessão com status '{sessao.status}'. Evoluções clínicas só podem ser registradas após a realização da sessão.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        )}

        {/* Modal: Registrar Evolução Clínica */}
        <Modal
          isOpen={evolucaoModalOpen}
          onClose={() => {
            if (!isSavingEvolucao) {
              setEvolucaoModalOpen(false);
              setSessaoAlvo(null);
            }
          }}
          title="Registrar Evolução Clínica da Sessão"
        >
          <form onSubmit={handleSaveEvolucao} className="space-y-4">
            {sessaoAlvo && (
              <div className="p-3 bg-[#D6E4F7]/60 border border-[#A9BDD8] rounded-md text-[13px] text-[#1F4687] space-y-1">
                <div>
                  Sessão: <strong>{formatDateTimeBR(sessaoAlvo.data_hora_inicio)}</strong>
                </div>
                <div>
                  Paciente: <strong>{prontuario?.nome}</strong>
                </div>
                <div>
                  Data e Horário do Registro: <strong>Hoje, {formatDateTimeBR(new Date().toISOString())}</strong>
                </div>
              </div>
            )}

            {evolucaoError && (
              <div
                role="alert"
                aria-live="assertive"
                className="a11y-alert-error p-3 bg-[#FBEAE8] border border-[#F5C2BC] rounded-md text-[#C93B2B] text-[13px]"
              >
                {evolucaoError}
              </div>
            )}

            <p className="text-[12px] text-[#465A78]">
              Campos marcados com <span className="font-bold text-[#7A2E2E]">*</span> são obrigatórios.
            </p>

            {/* Seleção do Tipo de Evolução */}
            <fieldset>
              <legend className="block text-[13px] font-semibold text-[#1B2A41] mb-2">
                Tipo da Evolução Clínica <span className="text-[#7A2E2E]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
              </legend>
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2 text-[14px] text-[#1B2A41] cursor-pointer">
                  <input
                    type="radio"
                    name="tipoEvolucao"
                    value="Avaliativa"
                    checked={tipoEvolucao === 'Avaliativa'}
                    onChange={() => setTipoEvolucao('Avaliativa')}
                    className="text-[#2B5FAE]"
                  />
                  <span className="font-medium">Avaliativa</span>
                </label>

                <label className="flex items-center space-x-2 text-[14px] text-[#1B2A41] cursor-pointer">
                  <input
                    type="radio"
                    name="tipoEvolucao"
                    value="Interventiva"
                    checked={tipoEvolucao === 'Interventiva'}
                    onChange={() => setTipoEvolucao('Interventiva')}
                    className="text-[#2B5FAE]"
                  />
                  <span className="font-medium">Interventiva</span>
                </label>
              </div>
            </fieldset>

            {/* Texto Livre da Evolução */}
            <div>
              <label htmlFor="pront-evolucao-texto" className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                Descrição da Evolução Clínica <span className="text-[#7A2E2E]" aria-hidden="true">*</span><span className="sr-only"> (obrigatório)</span>
              </label>
              <textarea
                id="pront-evolucao-texto"
                rows={5}
                required
                aria-required="true"
                value={textoEvolucao}
                onChange={(e) => setTextoEvolucao(e.target.value)}
                placeholder="Descreva o atendimento, condutas, engajamento..."
                className="w-full p-3 bg-white border border-[#6B84A6] rounded-md text-[13px] text-[#1B2A41]"
              />
              <p className="text-[12px] text-[#465A78] mt-1">
                Registre condutas aplicadas, engajamento, estímulos e respostas observadas na sessão.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#C5D3E6]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingEvolucao}
                onClick={() => setEvolucaoModalOpen(false)}
                className={isSingleColForm ? 'w-full justify-center' : ''}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSavingEvolucao}
                loadingText="Salvando…"
                className={isSingleColForm ? 'w-full justify-center' : ''}
              >
                <Save className="w-3.5 h-3.5 mr-1" />
                Salvar Evolução
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};
