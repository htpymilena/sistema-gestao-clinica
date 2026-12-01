import React, { useState, useEffect } from 'react';
import {
  Clock,
  Users,
  Plus,
  Trash2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import type {
  PacienteDetail,
  PacienteCreatePayload,
  PacienteUpdatePayload,
  EnderecoData,
  ResponsavelData,
} from '../../api/pacientes';
import {
  createPaciente,
  updatePaciente,
  getPacienteDetail,
} from '../../api/pacientes';
import { Panel } from '../../components/ui/Panel';
import { Button, ButtonGroup } from '../../components/ui/Button';
import { CityCombobox } from '../../components/ui/CityCombobox';
import { maskCPF, maskCNS, maskCEP, maskPhone } from '../../utils/masks';

export const ESTADOS_BRASIL = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
];

interface PatientFormProps {
  patientId?: string | null;
  readOnly?: boolean;
  onCancel: () => void;
  onSaved: (paciente: PacienteDetail) => void;
  onSaveAndSchedule: (paciente: PacienteDetail) => void;
}

export const PatientForm: React.FC<PatientFormProps> = ({
  patientId,
  readOnly = false,
  onCancel,
  onSaved,
  onSaveAndSchedule,
}) => {
  // Estado básico do paciente
  const [nomeCompleto, setNomeCompleto] = useState<string>('');
  const [dataNascimento, setDataNascimento] = useState<string>('');
  const [sexo, setSexo] = useState<string>('Masculino');
  const [cpfPaciente, setCpfPaciente] = useState<string>('');
  const [cnsPaciente, setCnsPaciente] = useState<string>('');

  // Estado do endereço
  const [tituloLocal, setTituloLocal] = useState<string>('Residência');
  const [cep, setCep] = useState<string>('');
  const [logradouro, setLogradouro] = useState<string>('');
  const [numero, setNumero] = useState<string>('');
  const [bairro, setBairro] = useState<string>('');
  const [cidade, setCidade] = useState<string>('');
  const [estado, setEstado] = useState<string>('');

  // Estado dos responsáveis legais (suporta múltiplos, com no mínimo 1)
  const [responsaveis, setResponsaveis] = useState<ResponsavelData[]>([
    {
      nome_completo: '',
      cpf: '',
      contato: '',
      parentesco: 'Mãe',
    },
  ]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFetching, setIsFetching] = useState<boolean>(Boolean(patientId));
  const [formError, setFormError] = useState<string | null>(null);

  // Carrega dados se for edição ou visualização
  useEffect(() => {
    if (!patientId) return;

    let isMounted = true;
    setIsFetching(true);

    getPacienteDetail(patientId)
      .then((data) => {
        if (!isMounted) return;
        setNomeCompleto(data.nome_completo);
        setDataNascimento(data.data_nascimento);
        setSexo(data.sexo);
        setCpfPaciente(data.cpf ? maskCPF(data.cpf) : '');
        setCnsPaciente(data.cns ? maskCNS(data.cns) : '');

        if (data.enderecos && data.enderecos.length > 0) {
          const end = data.enderecos[0];
          setTituloLocal(end.titulo_local || 'Residência');
          setCep(maskCEP(end.cep));
          setLogradouro(end.logradouro);
          setNumero(end.numero);
          setBairro(end.bairro);
          setCidade(end.cidade);
          setEstado(end.estado);
        }

        if (data.responsaveis && data.responsaveis.length > 0) {
          setResponsaveis(
            data.responsaveis.map((r) => ({
              id: r.id,
              nome_completo: r.nome_completo,
              cpf: maskCPF(r.cpf),
              contato: maskPhone(r.contato),
              parentesco: r.parentesco,
            }))
          );
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setFormError(err?.message || 'Erro ao carregar dados do paciente.');
      })
      .finally(() => {
        if (isMounted) setIsFetching(false);
      });

    return () => {
      isMounted = false;
    };
  }, [patientId]);

  // Manipulação de responsáveis
  const handleAddResponsavel = () => {
    if (readOnly) return;
    setResponsaveis([
      ...responsaveis,
      {
        nome_completo: '',
        cpf: '',
        contato: '',
        parentesco: 'Pai',
      },
    ]);
  };

  const handleRemoveResponsavel = (index: number) => {
    if (readOnly) return;
    if (responsaveis.length <= 1) {
      alert('É obrigatório manter ao menos um responsável legal.');
      return;
    }
    setResponsaveis(responsaveis.filter((_, i) => i !== index));
  };

  const handleResponsavelChange = (
    index: number,
    field: 'nome_completo' | 'cpf' | 'contato' | 'parentesco',
    value: string
  ) => {
    if (readOnly) return;
    const novos = [...responsaveis];
    if (field === 'cpf') {
      novos[index] = { ...novos[index], cpf: maskCPF(value) };
    } else if (field === 'contato') {
      novos[index] = { ...novos[index], contato: maskPhone(value) };
    } else if (field === 'nome_completo') {
      novos[index] = { ...novos[index], nome_completo: value };
    } else if (field === 'parentesco') {
      novos[index] = { ...novos[index], parentesco: value };
    }
    setResponsaveis(novos);
  };

  // Submissão do formulário
  const handleSubmit = async (shouldScheduleNext: boolean) => {
    if (readOnly) return;
    setFormError(null);

    if (!nomeCompleto.trim()) {
      setFormError('Por favor, informe o nome completo do paciente.');
      return;
    }
    if (!dataNascimento) {
      setFormError('Por favor, informe a data de nascimento do paciente.');
      return;
    }
    if (!logradouro.trim() || !numero.trim()) {
      setFormError('Por favor, informe o logradouro e o número no endereço.');
      return;
    }
    if (!cidade.trim() || !estado.trim()) {
      setFormError('Por favor, informe a cidade e o estado no endereço.');
      return;
    }
    const respPrincipal = responsaveis[0];
    if (!respPrincipal?.nome_completo?.trim()) {
      setFormError('Por favor, informe o nome do responsável legal.');
      return;
    }
    if (!respPrincipal?.contato?.trim()) {
      setFormError('Por favor, informe o contato do responsável legal com DDD.');
      return;
    }

    try {
      setIsLoading(true);

      const enderecoPayload: EnderecoData = {
        titulo_local: tituloLocal.trim() || 'Residência',
        cep: cep.trim() || '01001-000',
        logradouro: logradouro.trim(),
        numero: numero.trim(),
        bairro: bairro.trim() || 'Centro',
        cidade: cidade.trim(),
        estado: estado.trim(),
      };

      const responsaveisPayload: ResponsavelData[] = responsaveis.map((r) => ({
        id: r.id,
        nome_completo: r.nome_completo.trim(),
        cpf: r.cpf.trim() || '000.000.000-00',
        contato: r.contato.trim(),
        parentesco: r.parentesco.trim() || 'Mãe',
      }));

      let pacienteSalvo: PacienteDetail;

      if (patientId) {
        // Atualização
        const updatePayload: PacienteUpdatePayload = {
          nome_completo: nomeCompleto.trim(),
          data_nascimento: dataNascimento,
          sexo,
          cpf: cpfPaciente.trim() || null,
          cns: cnsPaciente.trim() || null,
          enderecos: [enderecoPayload],
          responsaveis: responsaveisPayload,
        };
        pacienteSalvo = await updatePaciente(patientId, updatePayload);
      } else {
        // Criação
        const createPayload: PacienteCreatePayload = {
          nome_completo: nomeCompleto.trim(),
          data_nascimento: dataNascimento,
          sexo,
          cpf: cpfPaciente.trim() || null,
          cns: cnsPaciente.trim() || null,
          endereco: enderecoPayload,
          responsaveis: responsaveisPayload,
        };
        pacienteSalvo = await createPaciente(createPayload);
      }

      if (shouldScheduleNext) {
        onSaveAndSchedule(pacienteSalvo);
      } else {
        onSaved(pacienteSalvo);
      }
    } catch (err: any) {
      setFormError(err?.message || 'Falha ao salvar dados do paciente.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] p-12 text-center text-[#465A78]">
        <div className="w-8 h-8 border-3 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-[15px] font-medium">Carregando dados cadastrais…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Stepper Visual no Topo ("1 Cadastro → 2 Agendar primeira sessão") */}
      {!patientId && (
        <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-6">
            {/* Passo 1 - Atual */}
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-[#2B5FAE] text-white flex items-center justify-center font-bold text-[14px]">
                1
              </div>
              <div className="text-[14px] font-semibold text-[#1F4687]">
                Cadastro do Paciente e Responsável
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-[#A9BDD8]" />

            {/* Passo 2 - Próximo */}
            <div className="flex items-center space-x-2.5 opacity-60">
              <div className="w-8 h-8 rounded-full bg-[#D6E4F7] text-[#1F4687] flex items-center justify-center font-semibold text-[14px] border border-[#A9BDD8]">
                2
              </div>
              <div className="text-[14px] font-medium text-[#465A78]">
                Agendar primeira sessão
              </div>
            </div>
          </div>

          <div className="text-[12px] font-medium text-[#465A78] bg-[#EEF3FA] px-3 py-1 rounded-md border border-[#C5D3E6]">
            Passo 1 de 2
          </div>
        </div>
      )}

      {/* Erro Geral do Formulário */}
      {formError && (
        <div className="bg-[#EBDCDC] border border-[#CDA5A5] rounded-[10px] p-4 text-[#7A2E2E] text-[14px] flex items-center shadow-sm">
          <AlertCircle className="w-4 h-4 mr-2.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Grid: Área de Trabalho (Esquerda) e Painel de Contexto Lateral (Direita - 300px) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Coluna Principal: Painéis de Formulário */}
        <div className="space-y-6">
          {/* Painel 1: Dados Pessoais do Paciente */}
          <Panel title="Dados Pessoais do Paciente">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Nome Completo <span className="text-[#7A2E2E]">*</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Ex: Bernardo Pereira da Silva"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Data de Nascimento <span className="text-[#7A2E2E]">*</span>
                </label>
                <input
                  type="date"
                  disabled={readOnly}
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Sexo <span className="text-[#7A2E2E]">*</span>
                </label>
                <select
                  disabled={readOnly}
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  <option value="Masculino">Masculino</option>
                  <option value="Feminino">Feminino</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  CPF do Paciente <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="000.000.000-00"
                  maxLength={14}
                  value={cpfPaciente}
                  onChange={(e) => setCpfPaciente(maskCPF(e.target.value))}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  CNS — Cartão Nacional de Saúde <span className="text-[#465A78] text-[12px] font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="000 0000 0000 0000"
                  maxLength={18}
                  value={cnsPaciente}
                  onChange={(e) => setCnsPaciente(maskCNS(e.target.value))}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </Panel>

          {/* Painel 2: Endereço do Paciente */}
          <Panel title="Endereço e Local de Residência">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Identificação do Local
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Ex: Residência, Casa dos Avós"
                  value={tituloLocal}
                  onChange={(e) => setTituloLocal(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  CEP <span className="text-[#7A2E2E]">*</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="00000-000"
                  value={cep}
                  maxLength={9}
                  onChange={(e) => setCep(maskCEP(e.target.value))}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Número <span className="text-[#7A2E2E]">*</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Ex: 120"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Logradouro <span className="text-[#7A2E2E]">*</span>
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Ex: Rua das Flores"
                  value={logradouro}
                  onChange={(e) => setLogradouro(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Bairro
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Ex: Jardim Paulista"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>

              <div className="md:col-span-2">
                <CityCombobox
                  label="Cidade"
                  required
                  disabled={readOnly}
                  value={cidade}
                  mode="cidade"
                  placeholder="Pesquise ou digite a cidade..."
                  onChange={(novaCidade, item) => {
                    setCidade(novaCidade);
                    if (item?.uf && !estado) {
                      setEstado(item.uf);
                    }
                  }}
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
                  Estado (UF) <span className="text-[#7A2E2E]">*</span>
                </label>
                <select
                  disabled={readOnly}
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                  className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  <option value="">Selecione o estado...</option>
                  {ESTADOS_BRASIL.map((uf) => (
                    <option key={uf.sigla} value={uf.sigla}>
                      {uf.sigla} — {uf.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Panel>

          {/* Painel 3: Responsáveis Legais */}
          <Panel
            title="Responsáveis Legais pelo Paciente"
            headerActions={
              !readOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddResponsavel}
                  className="text-[12px] h-[32px] px-2.5 bg-white text-[#1F4687]"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Adicionar outro responsável
                </Button>
              )
            }
          >
            <div className="space-y-6">
              {responsaveis.map((resp, index) => (
                <div
                  key={index}
                  className="p-4 bg-[#EEF3FA]/70 border border-[#C5D3E6] rounded-lg relative space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#D3DEEE] pb-2">
                    <span className="text-[13px] font-semibold text-[#1F4687] flex items-center">
                      <Users className="w-4 h-4 mr-1.5 text-[#2B5FAE]" />
                      {index === 0 ? 'Responsável Principal' : `Responsável Adicional #${index + 1}`}
                    </span>
                    {!readOnly && responsaveis.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveResponsavel(index)}
                        className="text-[#7A2E2E] text-[12px] font-medium hover:underline flex items-center"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Remover
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                        Nome Completo <span className="text-[#7A2E2E]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={readOnly}
                        placeholder="Ex: Cláudia Regina da Silva"
                        value={resp.nome_completo}
                        onChange={(e) => handleResponsavelChange(index, 'nome_completo', e.target.value)}
                        className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                        Parentesco <span className="text-[#7A2E2E]">*</span>
                      </label>
                      <select
                        disabled={readOnly}
                        value={resp.parentesco}
                        onChange={(e) => handleResponsavelChange(index, 'parentesco', e.target.value)}
                        className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                      >
                        <option value="Mãe">Mãe</option>
                        <option value="Pai">Pai</option>
                        <option value="Avó">Avó</option>
                        <option value="Avô">Avô</option>
                        <option value="Tia">Tia</option>
                        <option value="Tio">Tio</option>
                        <option value="Tutor Legal">Tutor Legal</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                        CPF <span className="text-[#7A2E2E]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={readOnly}
                        placeholder="000.000.000-00"
                        maxLength={14}
                        value={resp.cpf}
                        onChange={(e) => handleResponsavelChange(index, 'cpf', e.target.value)}
                        className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1B2A41] mb-1">
                        Contato com DDD <span className="text-[#7A2E2E]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={readOnly}
                        placeholder="(11) 90000-0000"
                        maxLength={15}
                        value={resp.contato}
                        onChange={(e) => handleResponsavelChange(index, 'contato', e.target.value)}
                        className="w-full h-[44px] px-3.5 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] disabled:opacity-75 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          {/* Barra de Ações Agrupadas Coladas (Conforme Seção 5 / 6.3 do Guia Visual) */}
          <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <Button variant="outline" onClick={onCancel} disabled={isLoading} className="h-[44px]">
              {readOnly ? 'Voltar para a lista' : 'Cancelar'}
            </Button>

            {!readOnly && (
              <ButtonGroup>
                {!patientId && (
                  <Button
                    variant="primary"
                    isLoading={isLoading}
                    loadingText="Salvando…"
                    onClick={() => handleSubmit(true)}
                    className="h-[44px] px-5"
                    title="Salva o paciente e redireciona diretamente para o agendamento da primeira sessão"
                  >
                    Salvar e agendar primeira sessão
                  </Button>
                )}
                <Button
                  variant={patientId ? 'primary' : 'secondary'}
                  isLoading={isLoading}
                  loadingText="Salvando…"
                  onClick={() => handleSubmit(false)}
                  className="h-[44px] px-5"
                >
                  {patientId ? 'Salvar alterações' : 'Salvar'}
                </Button>
              </ButtonGroup>
            )}
          </div>
        </div>

        {/* Coluna Direita: Painel de Contexto Lateral (300px) */}
        <div className="space-y-6">
          {/* Card: Próximo Passo */}
          <div className="bg-[#D6E4F7] border border-[#A9BDD8] rounded-[10px] p-4 text-[#1F4687] shadow-sm space-y-2.5">
            <div className="text-[12px] font-bold uppercase tracking-wider text-[#1F4687] flex items-center">
              <Clock className="w-4 h-4 mr-1.5 text-[#2B5FAE]" />
              Próximo Passo
            </div>
            <p className="text-[13px] leading-relaxed text-[#1B2A41]">
              {!patientId
                ? 'Após preencher os dados, use "Salvar e agendar primeira sessão" para abrir diretamente a grade de horários da doutora com este paciente selecionado.'
                : 'Revise os dados de endereço e responsáveis. Ao salvar, as alterações serão refletidas em todos os agendamentos existentes.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
